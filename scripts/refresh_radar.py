"""Build the Global Research Radar from public journal metadata (Python 3.10+)."""

from collections import Counter
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from http.client import HTTPException
import json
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
WINDOW = timedelta(days=210)
PER_TOPIC = 30
MAX_PAPERS = 120

# A title match in both topic and decision context keeps broad energy queries on topic.
NETWORK = r"supply[ -]?(?:chain|network)|logistic|facility (?:location|siting)|network design|feedstock (?:sourcing|supply)"
TOPICS = {
    "aviation": r"sustainable aviation fuel|aviation biofuel|renewable jet fuel|biojet|synthetic jet fuel|e-kerosene|\bsaf supply chain",
    "efuels": r"\be[ -]fuels?\b|electrofuel|e-methanol|renewable methanol|power[ -]to[ -](?:fuel|liquid|methanol)|synthetic fuels?",
    "hydrogen": r"\bhydrogen\b|green ammonia|renewable ammonia",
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
CROSSREF_FIELDS = "DOI,title,container-title,published,published-online,published-print,author,abstract,license,update-to"
LICENSES = {"https://creativecommons.org/licenses/by/4.0/", "https://creativecommons.org/publicdomain/zero/1.0/"}


def fetch(url, params):
    """One in-flight request, spaced for the public Crossref pool. Never log raw responses."""
    request = Request(url + "?" + urlencode(params), headers={"User-Agent": USER_AGENT})
    for attempt in range(3):
        delay = 2 ** (attempt + 1)
        time.sleep(1.1)
        try:
            with urlopen(request, timeout=22) as response:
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
            if attempt == 2 or delay > 45:
                raise
        except (OSError, HTTPException, ValueError):
            if attempt == 2:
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
    if row.get("update-to"):
        return None
    authors = []
    for author in row.get("author", []):
        name = author.get("name") or " ".join(filter(None, [author.get("given"), author.get("family")]))
        if text(name):
            authors.append(text(name))
    return {
        "source": "Crossref",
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
    if journal.get("is_suspected_hijacked") or not location.get("is_published"):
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


def classify(paper, today, owner_dois):
    if not paper or not paper.get("doi") or paper["doi"] in owner_dois:
        return None
    if not (paper.get("date") and paper.get("authors") and paper.get("journal")):
        return None
    published = date.fromisoformat(paper["date"])
    if not today - WINDOW <= published <= today:
        return None
    title = unicodedata.normalize("NFKC", paper["title"]).casefold()
    title = re.sub(r"[‐‑–—]", "-", title)
    if re.search(EXCLUDE, title):
        return None
    topic = next((name for name, pattern in TOPICS.items() if re.search(pattern, title)), None)
    if not topic:
        return None
    if not re.search(NETWORK, title):
        # Include production planning for fuels with sparse logistics literature.
        if topic not in ("aviation", "efuels") or not re.search(
            r"optim|feedstock|network|supply|cost|techno[ -]?economic|planning|design", title
        ):
            return None
    paper["topic"] = topic
    # Keep adjacent energy research discoverable, without treating it as core fuel-network design.
    paper["relevance"] = "core" if topic != "renewables" and re.search(NETWORK, title) else "related"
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
    params = {
        "filter": (
            f"from_publication_date:{start},to_publication_date:{today},type:article|review,"
            f"has_doi:true,is_retracted:false,publication_date_precision:day,"
            f"primary_location.source.type:journal,title.search:{query}"
        ),
        "sort": "publication_date:desc", "per_page": 60,
        "select": "title,authorships,publication_date,doi,primary_location,open_access",
    }
    return fetch("https://api.openalex.org/works", params)["results"]


def read_sources(today, owner_dois):
    papers = {}
    incomplete = False
    sources = []
    for source, queries in [("OpenAlex", OPENALEX_TITLES), ("Crossref", CROSSREF_TITLES)]:
        hits = 0
        for query in queries:
            try:
                batch = records(source, query, today)
                if not isinstance(batch, list):
                    raise ValueError("Not a result list")
            except (OSError, HTTPException, ValueError, KeyError, TypeError) as error:
                print(f"::warning::{source} query failed ({type(error).__name__}). Using available records.")
                incomplete = True
                continue
            for item in batch:
                try:
                    candidate = openalex(item) if source == "OpenAlex" else crossref(item, today)
                    paper = classify(candidate, today, owner_dois)
                except (IndexError, KeyError, AttributeError, TypeError, ValueError, OverflowError):
                    continue
                if paper:
                    hits += 1
                    previous = papers.get(paper["doi"])
                    if previous and paper["oa"] is None:
                        paper["oa"] = previous["oa"]
                    papers[paper["doi"]] = paper
        if hits:
            sources.append(source)
        else:
            incomplete = True
        print(f"{source}: {hits} relevant records before deduplication.")
    return papers, sources, incomplete


def ranking(paper):
    # The bonuses are days of recency. Strong relevance cannot hide newer work indefinitely.
    score = date.fromisoformat(paper["date"]).toordinal()
    if paper.get("relevance") == "core":
        score += 35
    if re.search(NETWORK, paper["title"], re.I):
        score += 14
    if {"Optimization", "Facility location", "Network design"}.intersection(paper["keywords"]):
        score += 4
    return score, paper["date"], paper["doi"]


def select(papers):
    totals, titles, result = Counter(), set(), []
    for paper in sorted(papers.values(), key=ranking, reverse=True):
        title_id = re.sub(r"[\W_]", "", unicodedata.normalize("NFKC", paper["title"]).casefold())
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
    """Verify OpenAlex hits in small DOI batches and add strictly licensed Crossref abstracts."""
    candidates = {p["doi"]: p for p in papers if p["source"] == "OpenAlex"}
    ids = list(candidates)
    unavailable = set()
    complete = True
    for offset in range(0, len(ids), 20):
        batch = ids[offset:offset+20]
        params = {
            "filter": ",".join("doi:" + doi for doi in batch),
            "rows": len(batch), "select": CROSSREF_FIELDS,
        }
        try:
            rows = fetch("https://api.crossref.org/works", params)["message"]["items"]
            matched = set()
            for row in rows:
                doi = doi_id(row["DOI"])
                if doi not in candidates:
                    continue
                matched.add(doi)
                if row.get("update-to"):
                    unavailable.add(doi)
                    continue
                candidates[doi].update(licensed_abstract(row, today))
                candidates[doi]["doi_status"] = "registered-crossref"
            for doi in set(batch) - matched:
                # A DOI may be registered outside Crossref. Only a definitive
                # DOI resolver 404 removes it; timeouts are not proof of invalidity.
                request = Request("https://doi.org/" + doi, headers={"User-Agent": USER_AGENT}, method="HEAD")
                try:
                    with urlopen(request, timeout=8) as response:
                        candidates[doi]["doi_status"] = "resolved"
                except HTTPError as error:
                    # A publisher can itself return 404 after a successful redirect.
                    if error.code == 404 and error.url.startswith("https://doi.org/"):
                        unavailable.add(doi)
                    else:
                        candidates[doi]["doi_status"] = "unverified"
                        complete = False
                except (OSError, HTTPException, ValueError):
                    candidates[doi]["doi_status"] = "unverified"
                    complete = False
        except (OSError, HTTPException, ValueError, TypeError, KeyError, AttributeError, IndexError):
            print("::warning::Supplementary Crossref metadata unavailable. Retaining journal records.")
            complete = False
    papers[:] = [paper for paper in papers if paper["doi"] not in unavailable]
    return complete


def main():
    today = datetime.now(timezone.utc).date()
    profile = json.loads((ROOT / "research-index.json").read_text(encoding="utf-8"))
    owner_dois = {doi_id(p.get("doi")) for p in profile["publication_records"]}
    papers, sources, incomplete = read_sources(today, owner_dois)
    if not papers:
        raise SystemExit("No validated metadata received. The last good snapshot was retained.")

    if incomplete and FEED.exists():
        previous = json.loads(FEED.read_text(encoding="utf-8"))
        for cached in previous["papers"]:
            if classify(cached, today, owner_dois):
                papers.setdefault(cached["doi"], cached)
    chosen = select(papers)
    incomplete = not enrich(chosen, today) or incomplete
    if not chosen:
        raise SystemExit("No usable records after validation. Keeping the last good snapshot.")
    result = {
        "updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "sources": sources, "partial": incomplete, "papers": chosen,
    }
    with tempfile.NamedTemporaryFile("w", dir=FEED.parent, delete=False, encoding="utf-8") as file:
        json.dump(result, file, ensure_ascii=False, indent=2)
        file.write("\n")
    snapshot = Path(file.name)
    snapshot.chmod(0o644)
    snapshot.replace(FEED)
    print(f"Wrote {len(chosen)} journal articles.")


if __name__ == "__main__":
    main()
