"""Offline tests for classification, evidence, dedup and archive safeguards."""
import json
import sys
import unittest
from datetime import date, datetime, timezone, timedelta
from pathlib import Path
from unittest.mock import patch
import tempfile

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
import refresh_radar as r

TODAY=date(2026,12,26)
def paper(title, doi="10.1234/example", day=TODAY, source="Crossref", **extra):
    return {"title":title,"doi":doi,"date":day.isoformat(),"authors":["A. Researcher"],
            "journal":"Test journal","source":source,"oa":None,**extra}

class RadarTests(unittest.TestCase):
    def test_explicit_core(self):
        p=r.classify(paper("Green hydrogen supply chain network design under uncertainty"),TODAY,set())
        self.assertEqual(p["relevance"],"core")
        self.assertEqual(p["pathway"],"explicit")
        self.assertIn("network",p["stages"])
        self.assertIn("uncertainty",p["methods"])

    def test_unspecified_pathway(self):
        p=r.classify(paper("Hydrogen supply chain logistics optimization"),TODAY,set())
        self.assertEqual(p["pathway"],"unspecified")
        self.assertEqual(p["relevance"],"related")
        p=r.classify(paper("Electrolysis hydrogen supply chain optimization"),TODAY,set())
        self.assertEqual(p["pathway"],"unspecified")

    def test_synthetic_fuel_and_multi_topic(self):
        p=r.classify(paper("Renewable methanol and green hydrogen supply chain optimization"),TODAY,set())
        self.assertEqual(p["topic"],"efuels")
        self.assertIn("hydrogen",p["topics"])
        self.assertIn("optimization",p["methods"])

    def test_exclusions(self):
        for name in ["Blue hydrogen supply chain", "Correction to biomass supply chain", "Hydrogen sensor optimization", "Biomass enzyme optimization"]:
            self.assertIsNone(r.classify(paper(name),TODAY,set()),name)
        self.assertIsNone(r.classify(paper("Biomass supply chain",doi="https://example.org"),TODAY,set()))
        self.assertIsNone(r.classify(paper("Biomass supply chain",day=TODAY+timedelta(days=1)),TODAY,set()))
        self.assertIsNone(r.classify(paper("Biomass supply chain",day=TODAY-timedelta(days=366)),TODAY,set()))
        self.assertIsNone(r.classify(paper("Biomass supply chain"),TODAY,{"10.1234/example"}))

    def test_date_window_and_doi(self):
        p=r.classify(paper("Biomass supply chain",day=TODAY-timedelta(days=365)),TODAY,set())
        self.assertEqual(p["doi_status"],"registered-crossref")
        self.assertEqual(r.doi_id("HTTPS://doi.org/10.1234/XY".lower()),"10.1234/xy")
        self.assertIsNone(r.doi_id("10.1234/../abc"))

    def test_europe_pmc(self):
        row={"source":"MED","doi":"10.1234/epmc","title":"Biogas supply chain",
            "pubTypeList":{"pubType":["Journal Article"]},"journalInfo":{"journal":{"title":"Journal"}},
            "electronicPublicationDate":"2026-08-01","authorString":"A Researcher, B Researcher","isOpenAccess":"Y"}
        p=r.classify(r.europepmc(row),TODAY,set())
        self.assertEqual(p["source"],"Europe PMC")
        self.assertTrue(p["oa"])
        self.assertEqual(p["doi_status"],"unverified")
        self.assertIsNone(r.europepmc(dict(row,source="PPR")))
        self.assertIsNone(r.europepmc(dict(row,pubTypeList={"pubType":["Retracted Publication","Journal Article"]})))

    def test_merge_sources(self):
        title="Biomass supply chain optimization"
        first=r.classify(paper(title,source="OpenAlex",oa=True),TODAY,set())
        second=r.classify(paper(title,source="Crossref"),TODAY,set())
        records={}
        r.merge(records,first); r.merge(records,second)
        p=records[first["doi"]]
        self.assertEqual(p["metadata_sources"],["Crossref","OpenAlex"])
        self.assertEqual(p["source"],"Crossref")
        self.assertTrue(p["oa"])
        self.assertEqual(p["doi_status"],"registered-crossref")

    def test_dedup_cap(self):
        records={}
        for i in range(100):
            p=r.classify(paper(f"Biomass supply chain design case {i}",doi=f"10.1234/{i}"),TODAY,set())
            records[p["doi"]]=p
        duplicate=dict(records["10.1234/1"],doi="10.1234/duplicate")
        records[duplicate["doi"]]=duplicate
        chosen=r.select(records)
        self.assertEqual(len(chosen),r.PER_TOPIC)
        self.assertEqual(len({r.normalized_title(x["title"]) for x in chosen}),len(chosen))

    def test_rank(self):
        core=r.classify(paper("Green hydrogen supply chain optimization",day=TODAY-timedelta(days=10)),TODAY,set())
        related=r.classify(paper("Hydrogen supply chain"),TODAY,set())
        self.assertGreater(r.ranking(core),r.ranking(related))

    def test_enrich_missing_and_outage(self):
        p=r.classify(paper("Biogas supply chain",source="Europe PMC"),TODAY,set())
        with patch.object(r,"fetch",return_value={"message":{"items":[]}}):
            self.assertTrue(r.enrich([p],TODAY))
        self.assertEqual(p["doi_status"],"unverified")
        with patch.object(r,"fetch",side_effect=TimeoutError()):
            self.assertFalse(r.enrich([p],TODAY))
        self.assertEqual(p["doi_status"],"unverified")

    def test_enrich_crossref(self):
        p=r.classify(paper("Biogas supply chain",source="Europe PMC"),TODAY,set())
        row={"DOI":p["doi"],"title":[p["title"]],"type":"journal-article"}
        with patch.object(r,"fetch",return_value={"message":{"items":[row]}}):
            self.assertTrue(r.enrich([p],TODAY))
        self.assertEqual(p["doi_status"],"registered-crossref")
        self.assertEqual(p["metadata_sources"],["Crossref","Europe PMC"])

    def test_known_retraction_notice(self):
        row={"DOI":"10.1234/notice","update-to":[{"type":"retraction","DOI":"10.1234/old"}]}
        with patch.object(r,"records",side_effect=lambda source,*a: [row] if source=="Crossref" else []):
            papers,report,excluded=r.read_sources(TODAY,set())
        self.assertIn("10.1234/old",excluded)
        self.assertFalse(papers)
        self.assertEqual(report["Europe PMC"]["queries_ok"],2)

    def test_failed_refresh_preserves_snapshot(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/"radar.json";f.write_text('{"papers":[]}')
            with patch.object(r,"FEED",f), patch.object(r,"read_sources",return_value=({}, {}, set())):
                with self.assertRaises(SystemExit): r.main()
            self.assertEqual(f.read_text(),'{"papers":[]}')

    def test_archive_preserves_prior_papers_on_success_and_removes_known_retraction(self):
        today=datetime.now(timezone.utc).date()
        older=paper("Biomass supply chain design",doi="10.1234/old",day=today-timedelta(days=200))
        removed=paper("Biogas supply chain design",doi="10.1234/retracted",day=today-timedelta(days=30))
        fresh=r.classify(paper("Green hydrogen supply chain logistics",doi="10.1234/fresh",day=today),today,set())
        report={"Crossref":{"queries_ok":1,"queries_total":1,"relevant_hits":1}}
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/"radar.json"; f.write_text(json.dumps({"papers":[older,removed]}))
            with patch.object(r,"FEED",f),patch.object(r,"read_sources",return_value=({fresh["doi"]:fresh},report,{removed["doi"]})):
                r.main()
            data=json.loads(f.read_text())
            self.assertEqual(data["version"],2)
            self.assertEqual({x["doi"] for x in data["papers"]},{older["doi"],fresh["doi"]})

    def test_snapshot_duplicate_guard(self):
        p=r.classify(paper("Biomass supply chain"),TODAY,set())
        with self.assertRaises(ValueError):
            r.validate_snapshot({"papers":[p,dict(p)]},TODAY,set())

    def test_license_requires_vor(self):
        row={"abstract":"Example","license":[{"URL":"https://creativecommons.org/licenses/by/4.0/","content-version":"am","start":{"date-parts":[[2026,1,1]]}}]}
        self.assertEqual(r.licensed_abstract(row,TODAY),{})
        row["license"][0]["content-version"]="vor"
        self.assertEqual(r.licensed_abstract(row,TODAY)["abstract"],"Example")

if __name__=="__main__":
    unittest.main()
