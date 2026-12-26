#!/usr/bin/env python3
"""Renewable Fuel Pulse: source-attributed headline index, not article republishing.

No credentials or paid model. The public UI displays headlines and original
rule-based reading notes; feed descriptions and article bodies are never saved.
"""
from __future__ import annotations

import argparse
import concurrent.futures
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
import html
import json
from pathlib import Path
import re
import subprocess
import tempfile
import unicodedata
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
UTC = timezone.utc
MAX_BYTES = 4_000_000
MAX_AGE = timedelta(days=180)
MAX_ITEMS = 360
MAX_PER_SOURCE = 90
VERSION = 1

# Feed routes were tested with an actual XML response; allow only known article
# and final-feed hosts. A source's type informs attribution, not truth ranking.
SOURCES = {
    "eu-energy": dict(name="European Commission — DG Energy", kind="official", priority=0,
        feed="https://energy.ec.europa.eu/node/2/rss_en",
        homepage="https://energy.ec.europa.eu/news_en",
        hosts=("energy.ec.europa.eu","ec.europa.eu","climate.ec.europa.eu","cinea.ec.europa.eu","www.eib.org")),
    "eu-transport": dict(name="European Commission — DG MOVE", kind="official", priority=0,
        feed="https://transport.ec.europa.eu/node/2/rss_en",
        homepage="https://transport.ec.europa.eu/news-events/news_en",
        hosts=("transport.ec.europa.eu","ec.europa.eu","cinea.ec.europa.eu")),
    "us-doe-bio": dict(name="U.S. DOE — Bioenergy", kind="official", priority=0,
        feed="https://www.energy.gov/rss/cmei-fuels/909946",
        homepage="https://www.energy.gov/cmei/fuels/listings/bioenergy-news", hosts=("www.energy.gov","energy.gov")),
    "us-doe-h2": dict(name="U.S. DOE — Hydrogen", kind="official", priority=0,
        feed="https://www.energy.gov/rss/cmei-fuels/904691",
        homepage="https://www.energy.gov/cmei/fuels/listings/hydrogen-and-fuel-cell-news", hosts=("www.energy.gov","energy.gov")),
    "bioenergy-insight": dict(name="Bioenergy Insight", kind="trade", priority=2,
        feed="https://www.bioenergy-news.com/feed/?post_type=news",
        homepage="https://www.bioenergy-news.com/", hosts=("www.bioenergy-news.com","bioenergy-news.com")),
    "biofuels-intl": dict(name="Biofuels International", kind="trade", priority=2,
        feed="https://biofuels-news.com/feed/?post_type=news",
        homepage="https://biofuels-news.com/", hosts=("biofuels-news.com","www.biofuels-news.com")),
    "hydrogen-europe": dict(name="Hydrogen Europe", kind="association", priority=1,
        feed="https://hydrogeneurope.eu/feed/",
        homepage="https://hydrogeneurope.eu/", hosts=("hydrogeneurope.eu","www.hydrogeneurope.eu")),
    "fuelcellsworks": dict(name="Fuel Cells Works", kind="trade", priority=2,
        feed="https://fuelcellsworks.com/feed",
        homepage="https://fuelcellsworks.com/", hosts=("fuelcellsworks.com","www.fuelcellsworks.com")),
}
TOPICS = {
    "saf": r"\b(?:saf|refueleu aviation|sustainable aviation fuels?|aviation biofuels?|biojet|e[- ]?kerosene|synthetic aviation fuel)\b",
    "efuels": r"\b(?:e[- ]?fuels?|electrofuels?|e[- ]?methanol|e[- ]?methane|green methanol|renewable methanol|synthetic fuels?|power[- ]to[- ](?:liquid|x)|ptl)\b",
    "biogas": r"\b(?:biogas|biomethane|renewable natural gas|anaerobic digestion|digesters?|rng)\b",
    "biofuels": r"\b(?:biofuels?|bio[- ]ethanol|ethanol|biodiesel|renewable diesel|hvo|bioenergy|biomass|biorefinery|biorefineries|algal fuels?)\b",
    "hydrogen": r"\b(?:hydrogen|h2|h₂|electrolysers?|electrolyzers?|electrolysis|green ammonia|renewable ammonia|low[- ]carbon ammonia|fuel cells?|soec)\b",
}
STAGES = {
    "feedstock": r"\b(?:feedstocks?|biomass|waste|residues?|corn|sourcing|procurement|collection|used cooking oil|uco|oilseeds?)\b",
    "production": r"\b(?:plants?|facilit(?:y|ies)|production|capacity|refiner(?:y|ies)|conversion|electrolysers?|electrolyzers?|electrolysis|manufactur\w*|reactors?|biorefinery|biorefineries|digesters?)\b",
    "logistics": r"\b(?:supply chains?|logistics|store|transport(?:ation)?|shipping|vessels?|bunkering|distribution|storage|pipelines?|terminals?|ports?|rail|delivery|fueling|refuelling|refueling|infrastructure)\b",
    "markets": r"\b(?:offtake|off[- ]take|supply|contracts?|deals?|budget|costs?|permit|consultation|approval|sales|tax|credits?|rules?|support|ets|import|export|agreements?|prices?|pricing|markets?|mandates?|polic(?:y|ies)|regulat\w*|certification|funding|investment|finance|subsid\w*|tariffs?|trading|standards?|credits?|quotas?)\b",
    "sustainability": r"\b(?:emissions?|decarboni[sz]\w*|sustainab\w*|life[- ]cycle|carbon intensity|low[- ]carbon|renewable|green|circular)\b",
}
CATEGORY = {
    "research": r"\b(?:research(?:ers?| team)?|stud(?:y|ies)|scientists?|university|laborator(?:y|ies)|experiment\w*|peer[- ]review|publication)\b",
    "markets": r"\b(?:policy|refueleu|fueleu|eu ets|regulation\w*|rules?|budget|costs?|permits?|tax|approvals?|import|export|subsidy|sales|state aid|consultation|mandates?|certification|funding|investment|finance|subsid\w*|prices?|pricing|markets?|tariffs?|credits?|law|bill|state aid|legislation|consultation)\b",
    "supply": r"\b(?:supply chain|logistics|offtake|off[- ]take|supply agreement|fuel supply|(?:saf|hydrogen|biomethane|biofuels?) supply|suppl(?:y|ies|ying) (?:saf|hydrogen|biomethane|biofuel)|shipping|bunkering|distribution|storage|pipeline|terminal|procurement|delivery|sourcing)\b",
    "technology": r"\b(?:technology|technologies|innovation|process|catalyst|catalytic|efficiency|conversion|electroly[sz]er|electrolysis|fuel cell|coating|membrane|pilot|demonstration|soec|breakthrough|scale[- ]up)\b",
}
NOISE = re.compile(r"^(?:protected:|season.s greetings|(?:a )?happy christmas|merry christmas|hello world)\b|\b(?:register today|reminder to apply|celebrate national|appoints? .{0,70}(?:ceo|chief executive)|webinar registration|call for speakers|job vacancy|obituary|year[- ]end roundup)\b",re.I)
PATHWAY = re.compile(r"\b(?:green hydrogen|renewable hydrogen|renewable h2|green ammonia|renewable ammonia|low[- ]carbon hydrogen|clean hydrogen|blue hydrogen|green methanol|renewable methanol)\b",re.I)


def stamp(dt):
    return dt.astimezone(UTC).isoformat(timespec="seconds").replace("+00:00","Z")


def parse_date(value):
    if not value:
        raise ValueError("missing publication date")
    try:
        dt = parsedate_to_datetime(value)
    except (ValueError, TypeError, OverflowError):
        dt = datetime.fromisoformat(value.replace("Z","+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def clean_title(value):
    # Feeds occasionally escape titles twice. Never render their HTML.
    value = html.unescape(html.unescape(value or ""))
    value = re.sub(r"<[^>]*>", " ", value)
    value = " ".join(unicodedata.normalize("NFKC", value).split())
    return value if 16 <= len(value) <= 320 else ""


def canonical_url(value, hosts):
    try:
        q = urlsplit((value or "").strip())
        if q.scheme not in ("https", "http") or q.hostname not in hosts or q.username or q.password or q.port not in (None,80,443):
            return ""
        # Reject non-article roots, malformed URLs and control characters.
        if not q.path or q.path == "/" or any(ord(c)<33 or ord(c)==127 for c in value) or "\\" in value:
            return ""
        params = [(k,v) for k,v in parse_qsl(q.query,keep_blank_values=True)
            if not k.lower().startswith("utm_") and k.lower() not in ("fbclid","gclid","mc_cid","mc_eid")]
        return urlunsplit(("https",q.hostname,q.path,urlencode(params,doseq=True),""))
    except (ValueError, TypeError):
        return ""


def classify(title):
    if NOISE.search(title):
        return None
    text = title.casefold()
    topics = [k for k,p in TOPICS.items() if re.search(p,text)]
    if not topics:
        return None
    # Reject SAF ticker/acronym collisions, generic hydrogen vehicles and
    # biomass used solely for materials or heat where fuel relevance is absent.
    if topics == ["biogas"] and re.search(r"\b(?:graphene|fertili[sz]er)\b",text) and not re.search(r"\b(?:biomethane|fuel|gas grid|gas supply)\b",text):
        return None
    if topics == ["biofuels"] and not re.search(r"\b(?:biofuels?|bioenergy|ethanol|biodiesel|renewable diesel|hvo|biorefinery|biorefineries|fuel|pellets?|gasification|fermentation)\b",text) and not re.search(r"biomass.{0,35}(?:plant|conversion|energy|feedstock|supply)|(?:plant|conversion|energy|feedstock|supply).{0,35}biomass",text):
        return None
    stages = [k for k,p in STAGES.items() if re.search(p,text)]
    if topics == ["hydrogen"] and not stages and not re.search(CATEGORY["research"]+"|"+CATEGORY["technology"],text):
        return None
    # Vehicle-only product publicity is outside the supply-network focus.
    if topics == ["hydrogen"] and re.search(r"\b(?:cars?|trains?|buses|trucks?|vehicles?)\b",text) and not any(k in stages for k in ("logistics","production","markets")):
        return None
    category = next((k for k,p in CATEGORY.items() if re.search(p,text)), "industry")
    scope = "network" if any(k in stages for k in ("feedstock","production","logistics","markets")) else "related"
    pathway = "unspecified" if "hydrogen" in topics and not PATHWAY.search(text) else "headline"
    return topics, stages, category, scope, pathway


def local(tag):
    return tag.rsplit("}",1)[-1]


def field(node,*names):
    for name in names:
        child = next((e for e in node if local(e.tag)==name),None)
        if child is not None:
            return "".join(child.itertext()).strip()
    return ""


def parse_feed(data, key, now):
    src = SOURCES[key]
    if not data or len(data)>MAX_BYTES or re.search(br"<!\s*(?:DOCTYPE|ENTITY)",data,re.I):
        raise ValueError("empty, oversized or unsafe XML")
    root = ET.fromstring(data)
    if local(root.tag).lower() not in ("rss","feed","rdf"):
        raise ValueError("not an RSS/Atom document")
    entries = [x for x in root.iter() if local(x.tag) in ("item","entry")]
    if not entries:
        raise ValueError("empty feed")
    result, valid_dates = [], 0
    for node in entries[:500]:
        title = clean_title(field(node,"title"))
        raw_url = field(node,"link")
        if not raw_url:
            raw_url = next((e.get("href","") for e in node if local(e.tag)=="link" and e.get("rel","alternate")=="alternate"),"")
        url = canonical_url(raw_url,src["hosts"])
        try:
            dt = parse_date(field(node,"pubDate","published","date","updated"))
        except (ValueError,TypeError,OverflowError):
            continue
        if dt > now + timedelta(minutes=5):
            continue
        valid_dates += 1
        if dt < now - MAX_AGE or not title or not url:
            continue
        labels = classify(title)
        if not labels:
            continue
        topics,stages,category,scope,pathway=labels
        result.append(dict(id=hashlib.sha256(url.encode()).hexdigest()[:20],title=title,url=url,
             published=stamp(dt),source=key,topics=topics,stages=stages,category=category,scope=scope,pathway=pathway))
    if not valid_dates:
        raise ValueError("no valid publication dates")
    return result,len(entries)


def fetch(key):
    src = SOURCES[key]
    # curl is preinstalled on GitHub's Ubuntu runners. Cap duration and transfer
    # size, restrict redirect protocol, and keep verification enabled.
    with tempfile.TemporaryDirectory() as directory:
        path=Path(directory)/"feed.xml"
        p=subprocess.run(["curl","--fail","--silent","--show-error","--location","--max-redirs","3",
            "--proto","=https","--proto-redir","=https","--connect-timeout","8","--max-time","30",
            "--max-filesize",str(MAX_BYTES),"--compressed","--user-agent","RenewableFuelPulse/1.0 (+https://amin-hosseini.ir/renewable-fuel-pulse/)",
            "--output",str(path),"--write-out","%{url_effective}",src["feed"]],
            capture_output=True,text=True,timeout=35)
        if p.returncode or urlsplit(p.stdout).hostname not in src["hosts"]:
            raise ValueError("feed request failed (HTTP, timeout or unexpected host)")
        if path.stat().st_size>MAX_BYTES:
            raise ValueError("feed exceeds size limit")
        return path.read_bytes()


STOP=set("a an the to and of in for on by with as at from over says its it is are will has have about new".split())
def tokens(title):
    return set(re.findall(r"[a-z0-9]+",unicodedata.normalize("NFKC",title).casefold()))-STOP


def duplicate(a,b):
    if a["url"]==b["url"]:return True
    if abs(parse_date(a["published"])-parse_date(b["published"]))>timedelta(days=10):return False
    x,y=tokens(a["title"]),tokens(b["title"])
    if not x or not y:return False
    if {t for t in x if t.isdigit()}!={t for t in y if t.isdigit()}:return False
    return x==y or (len(x&y)>=6 and len(x&y)/len(x|y)>=0.83)


def consolidate(old,new,now):
    # Preserve the earliest observed date for the same URL; prefer official/association
    # attribution only for close duplicates, not as verification of claims.
    candidates={}
    for item in old+new:
        try:
            if item["source"] not in SOURCES or item["published"]>stamp(now+timedelta(minutes=5)) or parse_date(item["published"])<now-MAX_AGE:
                continue
            if canonical_url(item["url"],SOURCES[item["source"]]["hosts"])!=item["url"] or not classify(item["title"]):
                continue
            labels=classify(item["title"])
            topics,stages,category,scope,pathway=labels
            record=dict(item,topics=topics,stages=stages,category=category,scope=scope,pathway=pathway)
            previous=candidates.get(item["url"])
            if previous:
                record["published"]=min(previous["published"],record["published"])
                if SOURCES[previous["source"]]["priority"]<SOURCES[record["source"]]["priority"]:
                    record=dict(previous,published=record["published"])
            candidates[item["url"]]=record
        except (KeyError,ValueError,TypeError):continue
    ordered=sorted(candidates.values(),key=lambda x:(SOURCES[x["source"]]["priority"],-parse_date(x["published"]).timestamp(),x["url"]))
    kept=[]
    for item in ordered:
        if not any(duplicate(item,other) for other in kept):
            kept.append(item)
    kept.sort(key=lambda x:(x["published"],x["id"]),reverse=True)
    counts={}
    archive=[]
    for item in kept:
        n=counts.get(item["source"],0)
        if n>=MAX_PER_SOURCE:continue
        counts[item["source"]]=n+1
        archive.append(item)
        if len(archive)==MAX_ITEMS:break
    return archive


def read_old(path):
    if not path.exists():return {"items":[],"sources":{}}
    data=json.loads(path.read_text(encoding="utf-8"))
    if data.get("version")!=VERSION or not isinstance(data.get("items"),list) or not isinstance(data.get("sources"),dict):
        raise ValueError("unsupported existing archive")
    return data


def build(old,fetcher,now):
    def attempt(key):
        try:
            rows,total=parse_feed(fetcher(key),key,now)
            return key,rows,total,None
        except Exception as exc:
            # No raw feed content or arbitrary server response in logs or JSON.
            return key,[],0,type(exc).__name__
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        runs=list(executor.map(attempt,SOURCES))
    health,new,ok={},[],0
    for key,rows,total,error in runs:
        prior=old["sources"].get(key,{})
        health[key]={k:SOURCES[key][k] for k in ("name","kind","homepage","hosts")}
        health[key].update(status="unavailable" if error else "ok",
            last_success=prior.get("last_success") if error else stamp(now),
            received=total,accepted=len(rows))
        if error:
            print(f"{key}: failed ({error}); retaining previously published items")
        else:
            ok+=1
            new.extend(rows)
            print(f"{key}: {total} received, {len(rows)} eligible")
    if ok==0:
        raise RuntimeError("All feeds failed; preserving previous edition")
    archive=consolidate(old["items"],new,now)
    if not archive:
        raise RuntimeError("No eligible items; preserving previous edition")
    feed=dict(version=VERSION,checked_at=stamp(now),partial=ok<len(SOURCES),sources=health,items=archive)
    # Select up to five current stories from different sources/fuel topics.
    selection,seen_sources,seen_topics=[],set(),set()
    for item in archive:
        if item["source"] in seen_sources or item["topics"][0] in seen_topics:continue
        selection.append(item);seen_sources.add(item["source"]);seen_topics.add(item["topics"][0])
        if len(selection)==5:break
    for item in archive:
        if len(selection)>=5:break
        if item not in selection:selection.append(item)
    preview=dict(version=VERSION,checked_at=feed["checked_at"],partial=feed["partial"],items=selection,
        sources={k:health[k] for k in sorted({x["source"] for x in selection})})
    return feed,preview


def write_atomic(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix(path.suffix+".tmp")
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    tmp.replace(path)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--fixtures",type=Path,help="offline test input: <source-id>.xml files")
    parser.add_argument("--output-dir",type=Path,default=ROOT/"assets")
    args=parser.parse_args()
    full=args.output_dir/"fuel-pulse.json"
    old=read_old(full)
    fetcher=(lambda key:(args.fixtures/(key+".xml")).read_bytes()) if args.fixtures else fetch
    feed,preview=build(old,fetcher,datetime.now(UTC))
    write_atomic(full,feed)
    write_atomic(args.output_dir/"fuel-pulse-preview.json",preview)
    print(f"Published local edition: {len(feed['items'])} items; {sum(x['status']=='ok' for x in feed['sources'].values())}/{len(SOURCES)} sources available.")

if __name__=="__main__":
    main()
