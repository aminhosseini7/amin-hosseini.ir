"""Offline, network-free regression tests for Renewable Fuel Pulse."""
import json
import sys
import unittest
from pathlib import Path
from datetime import datetime, timedelta, timezone
from xml.sax.saxutils import escape
from io import StringIO
from contextlib import redirect_stdout

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
import refresh_pulse as p

NOW=datetime(2026,12,26,12,tzinfo=timezone.utc)


def rss(source, rows):
    host=p.SOURCES[source]["hosts"][0]
    parts=[]
    for title,path,date in rows:
        url=path if path.startswith(("http:","https:","javascript:")) else "https://"+host+path
        parts.append(f"<item><title>{escape(title)}</title><link>{escape(url)}</link><pubDate>{escape(date)}</pubDate></item>")
    return ('<?xml version="1.0"?><rss version="2.0"><channel><title>Fixture</title>'+''.join(parts)+'</channel></rss>').encode()


def item(source,title,path="/news/story",dt=NOW):
    return p.parse_feed(rss(source,[(title,path,p.stamp(dt))]),source,NOW)[0][0]


class PulseTests(unittest.TestCase):
    def test_topic_and_scope(self):
        topics,stages,category,scope,pathway=p.classify("Airline signs SAF supply agreement for 2027")
        self.assertIn("saf",topics)
        self.assertIn("markets",stages)
        self.assertEqual(category,"supply")
        self.assertEqual(scope,"network")
        self.assertIn("efuels",p.classify("New renewable e-methane production plant")[0])
        self.assertIn("saf",p.classify("Commission seeks feedback on ReFuelEU Aviation revision")[0])

    def test_no_false_green_hydrogen_claim(self):
        self.assertEqual(p.classify("Hydrogen production project starts")[4],"unspecified")
        self.assertEqual(p.classify("Green hydrogen production project starts")[4],"headline")

    def test_reject_noise_and_unrelated(self):
        for title in ("Electric car production rises across Europe", "A happy Christmas from all at Biofuels International",
                      "Register today for the 2027 hydrogen conference", "Hello world!", "Biogas group appoints Jane Doe CEO"):
            self.assertIsNone(p.classify(title),title)

    def test_canonical_url(self):
        host=p.SOURCES["eu-energy"]["hosts"]
        self.assertEqual(p.canonical_url("https://energy.ec.europa.eu/story?utm_source=a&id=8#x",host),
                         "https://energy.ec.europa.eu/story?id=8")
        for url in ("javascript:alert(1)","https://evil.example/story","https://energy.ec.europa.eu@evil.example/story",
                    "https://energy.ec.europa.eu:444/story","https://energy.ec.europa.eu/"):
            self.assertEqual(p.canonical_url(url,host),"")

    def test_dates_and_malicious_urls(self):
        rows=[("Green hydrogen production expands","/news/good",p.stamp(NOW)),
              ("New biofuel production facility","/news/old",p.stamp(NOW-timedelta(days=181))),
              ("New biogas production facility","/news/future",p.stamp(NOW+timedelta(days=1))),
              ("New biomethane production facility","https://example.net/story",p.stamp(NOW)),
              ("New biomass production facility","/news/missing","")]
        found,count=p.parse_feed(rss("eu-energy",rows),"eu-energy",NOW)
        self.assertEqual(count,5)
        self.assertEqual(len(found),1)
        self.assertIn("/news/good",found[0]["url"])

    def test_bad_xml_and_empty(self):
        for data in (b"<html>Something went wrong</html>",b"<rss><channel/></rss>",
                     b'<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]><rss/>',b"<rss>"):
            with self.assertRaises((ValueError,p.ET.ParseError)):
                p.parse_feed(data,"eu-energy",NOW)

    def test_atom(self):
        raw=b'<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>New green hydrogen production plant</title><link rel="alternate" href="https://energy.ec.europa.eu/a"/><published>2026-12-26T10:00:00Z</published></entry></feed>'
        result,total=p.parse_feed(raw,"eu-energy",NOW)
        self.assertEqual(total,1); self.assertEqual(result[0]["url"],"https://energy.ec.europa.eu/a")

    def test_dedupe_tracking_urls_and_official_preference(self):
        title="Commission launches green hydrogen supply chain investment programme"
        a=item("eu-energy",title,"/news/story?utm_source=test")
        b=item("hydrogen-europe",title,"/news/story")
        kept=p.consolidate([], [b,a],NOW)
        self.assertEqual(len(kept),1);self.assertEqual(kept[0]["source"],"eu-energy")

    def test_duplicate_numbers_distinct(self):
        a=item("eu-energy","Renewable hydrogen production plant expands capacity to 100 MW","/one")
        b=item("eu-energy","Renewable hydrogen production plant expands capacity to 200 MW","/two")
        self.assertFalse(p.duplicate(a,b))

    def test_repeat_url_keeps_original_date(self):
        a=item("eu-energy","Green hydrogen production plant starts","/one",NOW-timedelta(days=5))
        b=item("eu-energy","Green hydrogen production plant starts","/one",NOW)
        self.assertEqual(p.consolidate([a],[b],NOW)[0]["published"],a["published"])

    def test_partial_keeps_archive(self):
        prior=item("eu-energy","Renewable hydrogen production plant starts","/old",NOW-timedelta(days=1))
        old={"items":[prior],"sources":{"eu-energy":{"last_success":p.stamp(NOW-timedelta(hours=6))}}}
        def get(key):
            if key=="biofuels-intl":return rss(key,[("New SAF supply agreement signed","/new",p.stamp(NOW))])
            raise OSError("offline fixture")
        with redirect_stdout(StringIO()):
            full,preview=p.build(old,get,NOW)
        self.assertTrue(full["partial"])
        self.assertEqual(len(full["items"]),2)
        self.assertIn(prior["id"],[x["id"] for x in full["items"]])
        self.assertEqual(full["sources"]["eu-energy"]["last_success"],old["sources"]["eu-energy"]["last_success"])
        self.assertTrue(preview["partial"])

    def test_all_failed_aborts(self):
        def fail(key):raise OSError("offline")
        with redirect_stdout(StringIO()), self.assertRaises(RuntimeError):
            p.build({"items":[],"sources":{}},fail,NOW)

    def test_seed_consistency(self):
        root=Path(__file__).resolve().parents[1]
        full=json.loads((root/"assets/fuel-pulse.json").read_text())
        preview=json.loads((root/"assets/fuel-pulse-preview.json").read_text())
        self.assertEqual(full["checked_at"],preview["checked_at"])
        self.assertEqual(set(full["sources"]),set(p.SOURCES))
        self.assertLessEqual(len(full["items"]),p.MAX_ITEMS)
        ids={x["id"] for x in full["items"]}
        self.assertEqual(len(ids),len(full["items"]))
        self.assertLessEqual(len(preview["items"]),5)
        self.assertTrue({x["id"] for x in preview["items"]}.issubset(ids))
        checked=p.parse_date(full["checked_at"])
        for x in full["items"]:
            self.assertEqual(p.canonical_url(x["url"],p.SOURCES[x["source"]]["hosts"]),x["url"])
            self.assertTrue(p.classify(x["title"]))
            self.assertGreaterEqual(p.parse_date(x["published"]),checked-p.MAX_AGE)
            self.assertLessEqual(p.parse_date(x["published"]),checked+timedelta(minutes=5))

if __name__=="__main__":unittest.main()
