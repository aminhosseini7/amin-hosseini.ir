"""Build the Global Research Radar from public journal metadata (Python 3.10+)."""

from collections import Counter
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from http.client import HTTPException
import json
import os
from pathlib import Path
import re
import tempfile
import time
import unicodedata
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
FEED = ROOT / "assets/radar.json"
USER_AGENT = "GlobalResearchRadar/1.0 (https://amin-hosseini.ir/)"
WINDOW = timedelta(days=365)
PER_TOPIC = 85
MAX_PAPERS = 360
DEADLINE = None
SOURCE_NAMES = ("OpenAlex", "Crossref", "Europe PMC")

# A title match in both topic and decision context keeps broad energy queries on topic.
NETWORK = r"supply[ -]?(?:chain|network)|logistic|facility (?:location|siting)|network design|feedstock (?:sourcing|supply)|distribution network|transport(ation)? network|capacity expansion|production planning|infrastructure planning"
TOPICS = {
    "aviation": r"sustainable aviation fuel|aviation biofuel|renewable jet fuel|biojet|synthetic jet fuel|e-kerosene|\bsaf supply chain",
    "efuels": r"\be[ -]fuels?\b|electrofuel|e[ -]methanol|renewable methanol|green methanol|power[ -]to[ -](?:fuel|liquid|methanol|gas)|synthetic fuels?|synthetic methane",
    "hydrogen": r"\bhydrogen\b|green ammonia|renewable ammonia|low-carbon ammonia",
    "bioenergy": r"biomass|bioenergy|biofuels?|bioethanol|biodiesel|biorefiner|biogas|biomethane|wood pellets",
    "renewables": r"renewable (?:energy|fuels?)|solar|photovoltaic|wind (?:power|energy|turbine)|offshore wind|energy (?:storage|transition)|sustainable energy",
}
TAGS = {
    "Supply chains": r"supply[ -]?(?:chain|network)",
    "Network design": r"network design",
    "Facility location": r"facility (?:location|siting)|site selection",
    "Feedstocks": r"feedstock",
    "Process design": r"process design|design of .*production|production system",
    "Logistics": r"logistic|routing|transportation",
    "Optimization": r"optimi[sz]|linear programming",
    "Multi-objective": r"multi[ -]?objective",
    "Uncertainty": r"uncertain|stochastic|robust|fuzzy",
    "Risk and resilience": r"risk|resilien|disruption",
    "Techno-economics": r"techno[ -]?economic|cost analysis",
    "Sustainability": r"sustainab",
    "Energy transition": r"energy transition",
}
EXCLUDE = (
    r"\b(?:withdrawn|retraction|retracted|corrigendum|erratum|editorial|obituary|addendum|"
    r"correction to|expression of concern|rebuttal|correspondence)\b|"
    r"(?:grey|gray|blue|fossil|coal-based) hydrogen|(?:natural gas|lng) supply chain"
)
SEARCH_CONTEXT = '("supply chain" OR "supply chains" OR "supply network" OR logistics OR "facility location")'
OPENALEX_TITLES = [
    f'(hydrogen OR "green ammonia") AND {SEARCH_CONTEXT}',
    f'(biofuel OR bioethanol OR biodiesel OR biomass OR biorefinery OR biomethane OR biogas OR bioenergy) AND {SEARCH_CONTEXT}',
    '("sustainable aviation fuel" OR "aviation biofuel" OR "renewable jet fuel") AND (supply OR logistics OR optimization OR feedstock OR assessment)',
    '("e-fuels" OR "e-fuel" OR electrofuels OR "power-to-liquid" OR "e-methanol" OR "synthetic fuels" OR "renewable methanol") AND (network OR supply OR logistics OR optimization OR production)',
    f'("renewable energy" OR "energy transition" OR "energy storage" OR "renewable fuel" OR solar OR wind OR photovoltaic) AND {SEARCH_CONTEXT}',
]
CROSSREF_TITLES = [
    '"hydrogen supply chain"', "biomass biofuel supply chain",
    "sustainable aviation fuel supply chain", "e-methanol e-fuels supply chain",
    "renewable energy supply chain network design",
]
OPENALEX_TITLES += [
    '("renewable methanol" OR "green methanol" OR "e-methanol" OR "power-to-liquid" OR "synthetic methane") AND (optimization OR planning OR logistics OR supply OR network OR techno-economic)',
    '("biomethane" OR "biogas" OR "biorefinery") AND (supply OR logistics OR network OR planning OR "facility location")',
]
CROSSREF_TITLES += [
    "renewable methanol optimization supply chain",
    "power to liquid synthetic fuel network planning",
    "biogas biomethane logistics facility location",
]
EUROPE_TITLES = [
    '(TITLE:biomass OR TITLE:biofuel OR TITLE:biogas OR TITLE:biomethane OR TITLE:biorefinery) AND (TITLE:"supply chain" OR TITLE:logistics OR TITLE:"network design" OR TITLE:planning)',
    '(TITLE:hydrogen OR TITLE:"sustainable aviation fuel" OR TITLE:"renewable methanol") AND (TITLE:"supply chain" OR TITLE:logistics OR TITLE:"network design")',
]
CROSSREF_FIELDS = "DOI,title,container-title,published,published-online,published-print,author,abstract,license,update-to,type"
STAGES = {
    "feedstock": r"feedstock|biomass sourcing|collection|harvest",
    "production": r"production|conversion|biorefin|electroly[sz]|capacity expansion",
    "logistics": r"logistic|transport|distribution|routing|storage|infrastructure",
    "network": r"network design|supply network|facility (?:location|siting)|site selection",
    "market": r"market|demand|offtake|economi|cost|policy",
}
METHODS = {
    "optimization": r"optimi[sz]|linear programming|mixed[ -]integer|mathematical programming",
    "uncertainty": r"uncertain|stochastic|robust|fuzzy|scenario",
    "assessment": r"life[ -]cycle|techno[ -]?economic|environmental assessment|cost analysis",
    "resilience": r"risk|resilien|disruption|reliability",
    "simulation": r"simulation|system dynamics|agent[ -]based",
}
RENEWABLE = r"renewable|green hydrogen|green ammonia|green methanol|biomass|biofuel|biogas|biomethane|bioethanol|biodiesel|biojet|sustainable aviation fuel|solar|wind|photovoltaic"

LICENSES = {"https://creativecommons.org/licenses/by/4.0/", "https://creativecommons.org/publicdomain/zero/1.0/"}


def fetch(url, params):
    """One in-flight request, spaced for the public Crossref pool. Never log raw responses."""
    headers = {"User-Agent": USER_AGENT}
    if url.startswith("https://api.openalex.org/") and os.getenv("OPENALEX_API_KEY"):
        headers["Authorization"] = "Bearer " + os.environ["OPENALEX_API_KEY"]
    request = Request(url + "?" + urlencode(params), headers=headers)
    for attempt in range(2):
        if DEADLINE is not None and time.monotonic() + 15 > DEADLINE:
            raise TimeoutError("Refresh time budget exhausted")
        delay = 2 ** (attempt + 1)
        time.sleep(1.1)
        try:
            with urlopen(request, timeout=14) as response:
                return json.load(response)
        except HTTPError as error:
            if error.code not in (408, 429, 500, 502, 503, 504):
                raise
            retry = error.headers.get("Retry-After")
            if retry:
                if retry.isdecimal():
                    delay = max(delay, int(retry))
                else:
                    resume = parsedate_to_datetime(retry).timestamp()
                    delay = max(delay, resume - time.time())
            if attempt == 1 or delay > 20:
                raise
        except (OSError, HTTPException, ValueError):
            if attempt == 1:
                raise
        time.sleep(delay)


def text(value):
    clean = re.sub(r"</?(?:jats:)?(?:p|title|sec|br)\b[^>]*>", " ", value or "", flags=re.I)
    return " ".join(unescape(re.sub(r"<[^>]+>", "", clean)).split())


def doi_id(value):
    doi = re.sub(r"^https?://(?:dx\.)?doi\.org/", "", (value or "").lower().strip())
    if re.fullmatch(r"10\.\d{4,9}/[-._;()/:a-z0-9]+", doi) and not {"", ".", ".."}.intersection(doi.split("/")):
        return doi
    return None


def crossref_date(row):
    for field in ("published-online", "published", "published-print"):
        parts = row.get(field, {}).get("date-parts", [[]])[0]
        if len(parts) == 3:
            return date(*parts).isoformat()
    return None


def licensed_abstract(row, today):
    """Only reuse the version of record with a known, effective open licence."""
    for item in row.get("license", []):
        link = item.get("URL", "").replace("http://", "https://").rstrip("/") + "/"
        if item.get("content-version") != "vor" or link not in LICENSES:
            continue
        parts = item.get("start", {}).get("date-parts", [[]])[0]
        if len(parts) == 3 and date(*parts) <= today:
            abstract = text(row.get("abstract"))
            if abstract and len(abstract) <= 6000:
                return {"license": link, "abstract": abstract, "oa": True}
    return {}


def crossref(row, today):
    if row.get("update-to") or row.get("type", "journal-article") != "journal-article":
        return None
    authors = []
    for author in row.get("author", []):
        name = author.get("name") or " ".join(filter(None, [author.get("given"), author.get("family")]))
        if text(name):
            authors.append(text(name))
    return {
        "source": "Crossref",
        "doi_status": "registered-crossref",
        "doi": doi_id(row["DOI"]),
        "title": text(row["title"][0]),
        "authors": authors,
        "journal": text(row["container-title"][0]),
        "date": crossref_date(row),
        "date_basis": next((field for field in ("published-online", "published", "published-print") if len(row.get(field, {}).get("date-parts", [[]])[0]) == 3), "unknown"),
        "oa": None,
        **licensed_abstract(row, today),
    }


def openalex(row):
    location = row["primary_location"]
    journal = location["source"]
    if row.get("is_retracted") or journal.get("is_suspected_hijacked") or not location.get("is_published"):
        return None
    if not (journal.get("is_core") or journal.get("is_in_doaj")):
        return None
    name = text(location.get("raw_source_name"))
    if not any(letter.isalpha() for letter in name):
        name = text(journal["display_name"])
    names = [text(a.get("raw_author_name") or a["author"]["display_name"]) for a in row["authorships"]]
    return {
        "source": "OpenAlex",
        "doi": doi_id(row["doi"]),
        "title": text(row["title"]),
        "authors": [name for name in names if name],
        "journal": name,
        "date": row["publication_date"],
        "date_basis": "openalex-publication-date",
        "oa": (row.get("open_access") or {}).get("is_oa"),
    }


def europepmc(row):
    types = {v.casefold() for v in row.get("pubTypeList", {}).get("pubType", [])}
    if row.get("source") == "PPR" or not types.intersection({"journal article", "research-article", "review"}):
        return None
    if any(re.search(r"retract|correction|erratum|editorial|preprint", v) for v in types):
        return None
    info = row.get("journalInfo") or {}
    journal = (info.get("journal") or {}).get("title")
    pub = row.get("electronicPublicationDate") or row.get("firstPublicationDate")
    authors = [text(a.get("fullName")) for a in row.get("authorList", {}).get("author", []) if a.get("fullName")]
    if not authors:
        authors = [text(a) for a in (row.get("authorString") or "").split(",") if a.strip()]
    return {"source": "Europe PMC", "doi": doi_id(row.get("doi")), "title": text(row.get("title")),
            "authors": authors, "journal": text(journal), "date": pub,
            "date_basis": "europe-pmc-first-publication", "oa": True if row.get("isOpenAccess") == "Y" else None}


def normalized_title(value):
    return re.sub(r"[\W_]", "", unicodedata.normalize("NFKC", value).casefold())


def classify(paper, today, owner_dois):
    if not paper or not doi_id(paper.get("doi")) or paper["doi"] in owner_dois:
        return None
    if not (paper.get("date") and paper.get("authors") and paper.get("journal") and paper.get("title") and paper.get("source") in SOURCE_NAMES):
        return None
    published = date.fromisoformat(paper["date"])
    if not today - WINDOW <= published <= today:
        return None
    title = unicodedata.normalize("NFKC", paper["title"]).casefold()
    title = re.sub(r"[‐‑–—]", "-", title)
    if re.search(EXCLUDE, title):
        return None
    topics = [name for name, pattern in TOPICS.items() if re.search(pattern, title)]
    topic = topics[0] if topics else None
    if not topic:
        return None
    if not re.search(NETWORK, title):
        # Include production planning for fuels with sparse logistics literature.
        if topic not in ("aviation", "efuels", "bioenergy", "hydrogen") or not re.search(
            r"optim|feedstock|network|supply|cost|techno[ -]?economic|planning|design", title
        ):
            return None
        if topic in ("bioenergy", "hydrogen") and not re.search(r"production planning|capacity|techno[ -]?economic|infrastructure|supply|network|facility|logistic|distribution|transport|feedstock", title):
            return None
    paper["topic"] = topic
    # Keep adjacent energy research discoverable, without treating it as core fuel-network design.
    paper["topics"] = topics
    paper["pathway"] = "explicit" if re.search(RENEWABLE, re.sub(r"non[ -]renewable", "", title)) else "unspecified"
    paper["relevance"] = "core" if topic != "renewables" and paper["pathway"] == "explicit" and re.search(NETWORK, title) else "related"
    paper["stages"] = [key for key, pattern in STAGES.items() if re.search(pattern, title)]
    paper["methods"] = [key for key, pattern in METHODS.items() if re.search(pattern, title)]
    paper["metadata_sources"] = sorted(set(paper.get("metadata_sources", [])) & set(SOURCE_NAMES) | {paper["source"]})
    paper["doi_status"] = paper.get("doi_status") or ("registered-crossref" if paper["source"] == "Crossref" else "unverified")
    if paper["doi_status"] == "registered-crossref":
        paper["metadata_sources"] = sorted(set(paper["metadata_sources"] + ["Crossref"]))
    paper["keywords"] = [label for label, pattern in TAGS.items() if re.search(pattern, title)]
    return paper


def records(source, query, today):
    start = today - WINDOW
    if source == "Crossref":
        params = {
            "query.title": query, "rows": 75, "select": CROSSREF_FIELDS,
            "filter": f"type:journal-article,from-pub-date:{start},until-pub-date:{today}",
        }
        return fetch("https://api.crossref.org/works", params)["message"]["items"]
    if source == "Europe PMC":
        params = {"query": f"({query}) AND FIRST_PDATE:[{start} TO {today}] AND HAS_DOI:Y AND NOT SRC:PPR",
                  "format": "json", "resultType": "core", "pageSize": 75}
        return fetch("https://www.ebi.ac.uk/europepmc/webservices/rest/search", params)["resultList"]["result"]
    params = {
        "filter": (
            f"from_publication_date:{start},to_publication_date:{today},type:article|review,"
            f"has_doi:true,is_retracted:false,publication_date_precision:day,"
            f"primary_location.source.type:journal,title.search:{query}"
        ),
        "sort": "publication_date:desc", "per_page": 60,
        "select": "title,authorships,publication_date,doi,primary_location,open_access,is_retracted",
    }
    return fetch("https://api.openalex.org/works", params)["results"]


def merge(papers, paper):
    previous = papers.get(paper["doi"])
    if previous:
        # Prefer publisher-deposited metadata, but do not lose provenance or known OA.
        preferred, other = (paper, previous) if paper["source"] == "Crossref" or previous["source"] != "Crossref" else (previous, paper)
        combined = dict(preferred)
        combined["metadata_sources"] = sorted(set(previous["metadata_sources"] + paper["metadata_sources"]))
        if combined.get("oa") is None:
            combined["oa"] = other.get("oa")
        if other.get("doi_status") == "registered-crossref":
            combined["doi_status"] = "registered-crossref"
        if other.get("abstract") and other.get("license") in LICENSES and not combined.get("abstract") and normalized_title(other["title"]) == normalized_title(combined["title"]):
            combined.update({k: other[k] for k in ("abstract", "license")})
        paper = combined
    papers[paper["doi"]] = paper


def read_sources(today, owner_dois):
    papers, report, excluded = {}, {}, set()
    for source, queries in [("OpenAlex", OPENALEX_TITLES), ("Crossref", CROSSREF_TITLES), ("Europe PMC", EUROPE_TITLES)]:
        hits, successes = 0, 0
        for query in queries:
            try:
                batch = records(source, query, today)
                if not isinstance(batch, list):
                    raise ValueError("Not a result list")
                successes += 1
            except (OSError, HTTPException, ValueError, KeyError, TypeError) as error:
                print(f"::warning::{source} query failed ({type(error).__name__}). Using available records.")
                continue
            for item in batch:
                try:
                    # Remove explicitly identified notices/retractions, never infer from an outage.
                    if source == "Crossref":
                        for update in item.get("update-to", []):
                            if "retract" in str(update.get("type", "")).lower():
                                target = doi_id(update.get("DOI"))
                                if target: excluded.add(target)
                    if source == "OpenAlex" and item.get("is_retracted"):
                        doi = doi_id(item.get("doi"))
                        if doi: excluded.add(doi)
                    candidate = openalex(item) if source == "OpenAlex" else crossref(item, today) if source == "Crossref" else europepmc(item)
                    paper = classify(candidate, today, owner_dois)
                except (IndexError, KeyError, AttributeError, TypeError, ValueError, OverflowError):
                    continue
                if paper:
                    hits += 1
                    merge(papers, paper)
        report[source] = {"queries_ok": successes, "queries_total": len(queries), "relevant_hits": hits}
        print(f"{source}: {successes}/{len(queries)} queries; {hits} relevant records before deduplication.")
    return papers, report, excluded


def ranking(paper):
    # The bonuses are days of recency. Strong relevance cannot hide newer work indefinitely.
    score = date.fromisoformat(paper["date"]).toordinal()
    if paper.get("relevance") == "core":
        score += 65
    if re.search(NETWORK, paper["title"], re.I):
        score += 25
    if {"Optimization", "Facility location", "Network design"}.intersection(paper["keywords"]):
        score += 12
    if paper.get("pathway") == "explicit":
        score += 15
    score += min(18, 6 * len(paper.get("methods", [])))
    return score, paper["date"], paper["doi"]


def select(papers):
    totals, titles, result = Counter(), set(), []
    for paper in sorted(papers.values(), key=ranking, reverse=True):
        title_id = normalized_title(paper["title"])
        topic = paper["topic"]
        if title_id in titles or totals[topic] >= PER_TOPIC:
            continue
        if len(result) >= MAX_PAPERS:
            break
        totals[topic] += 1
        titles.add(title_id)
        result.append(paper)
    return result


def enrich(papers, today):
    """Crossref registration evidence; absence or outages do not prove an invalid DOI."""
    candidates = {p["doi"]: p for p in papers if p.get("doi_status") != "registered-crossref"}
    ids = list(candidates)
    unavailable = set()
    complete = True
    for offset in range(0, len(ids), 20):
        batch = ids[offset:offset+20]
        params = {"filter": ",".join("doi:" + doi for doi in batch),
                  "rows": len(batch), "select": CROSSREF_FIELDS}
        try:
            rows = fetch("https://api.crossref.org/works", params)["message"]["items"]
            for row in rows:
                doi = doi_id(row["DOI"])
                if doi not in batch:
                    continue
                if row.get("update-to") or row.get("type", "journal-article") != "journal-article":
                    unavailable.add(doi)
                    continue
                candidate = candidates[doi]
                candidate["doi_status"] = "registered-crossref"
                candidate["metadata_sources"] = sorted(set(candidate["metadata_sources"] + ["Crossref"]))
                # Abstract attribution requires the same title and an explicit licence.
                if normalized_title(candidate["title"]) == normalized_title(text(row.get("title", [""])[0])):
                    candidate.update(licensed_abstract(row, today))
        except (OSError, HTTPException, ValueError, TypeError, KeyError, AttributeError, IndexError):
            print("::warning::Supplementary Crossref metadata unavailable; keeping unverified records.")
            complete = False
    papers[:] = [paper for paper in papers if paper["doi"] not in unavailable]
    return complete


def validate_snapshot(result, today, owner_dois):
    papers = result["papers"]
    if not 0 < len(papers) <= MAX_PAPERS:
        raise ValueError("Invalid archive size")
    if len({p["doi"] for p in papers}) != len(papers) or len({normalized_title(p["title"]) for p in papers}) != len(papers):
        raise ValueError("Duplicate records")
    if max(Counter(p["topic"] for p in papers).values()) > PER_TOPIC:
        raise ValueError("Topic limit exceeded")
    for paper in papers:
        rebuilt = classify(dict(paper), today, owner_dois)
        if rebuilt is None or not all(rebuilt.get(k) == paper.get(k) for k in ("topic","topics","pathway","relevance","stages","methods")):
            raise ValueError("Invalid classified record")
        if paper["doi_status"] not in ("registered-crossref", "resolved", "unverified"):
            raise ValueError("Invalid DOI status")
        if not set(paper["metadata_sources"]) <= set(SOURCE_NAMES):
            raise ValueError("Invalid metadata source")


def main():
    global DEADLINE
    DEADLINE = time.monotonic() + 480
    today = datetime.now(timezone.utc).date()
    profile = json.loads((ROOT / "research-index.json").read_text(encoding="utf-8"))
    owner_dois = {doi_id(p.get("doi")) for p in profile["publication_records"]}
    papers, report, excluded = read_sources(today, owner_dois)
    if not papers:
        raise SystemExit("No validated new metadata received. The last good snapshot was retained.")
    if FEED.exists():
        previous = json.loads(FEED.read_text(encoding="utf-8"))
        for cached in previous["papers"]:
            try:
                cached = classify(cached, today, owner_dois)
                if cached and cached["doi"] not in excluded:
                    if cached["doi"] not in papers:
                        papers[cached["doi"]] = cached
                    else:
                        fresh = papers.pop(cached["doi"])
                        papers[cached["doi"]] = cached
                        merge(papers, fresh)
            except (TypeError, ValueError, KeyError, AttributeError):
                continue
    for doi in excluded:
        papers.pop(doi, None)
    chosen = select(papers)
    incomplete = not enrich(chosen, today) or any(v["queries_ok"] < v["queries_total"] for v in report.values())
    if not chosen:
        raise SystemExit("No usable records after validation. Keeping the last good snapshot.")
    result = {
        "version": 2, "updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "sources": [k for k, v in report.items() if v["queries_ok"]],
        "source_status": report, "partial": incomplete, "window_days": WINDOW.days,
        "papers": chosen,
    }
    validate_snapshot(result, today, owner_dois)
    with tempfile.NamedTemporaryFile("w", dir=FEED.parent, delete=False, encoding="utf-8") as file:
        json.dump(result, file, ensure_ascii=False, separators=(",", ":"))
        file.write("\n")
    snapshot = Path(file.name)
    snapshot.chmod(0o644)
    snapshot.replace(FEED)
    print(f"Wrote {len(chosen)} journal articles.")


if __name__ == "__main__":
    main()
