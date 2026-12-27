"""Offline regression checks for the bilingual local-only collaboration page."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Markup(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.tags = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    handle_startendtag = handle_starttag

    def ids(self, key):
        return [a for _, a in self.tags if a.get("id") == key]


class CollaborationTests(unittest.TestCase):
    def test_contact_markup(self):
        for lang, prefix in [("en", ""), ("fa", "fa/")]:
            with self.subTest(lang=lang):
                path = ROOT / prefix / "contact/index.html"
                page = Markup(path)
                self.assertEqual(page.tags[0][1].get("lang"), lang)
                form, = page.ids("collab-form")
                self.assertIn("hidden", form)
                self.assertEqual(form.get("method"), "post")
                self.assertNotIn("action", form)
                self.assertIn("hidden", page.ids("collab-draft")[0])
                self.assertNotIn("hidden", page.ids("collab-fallback")[0])
                tracks = {"research", "doctoral", "industry", "software"}
                self.assertEqual({a["data-collab-track"] for _, a in page.tags if "data-collab-track" in a}, tracks)
                self.assertEqual({a["value"] for tag, a in page.tags if tag == "option" and a.get("value")}, tracks)
                for field in ["type", "name", "message"]:
                    self.assertIn("required", page.ids("collab-" + field)[0])
                self.assertIn("readonly", page.ids("draft-text")[0])
                for field in ["institution", "link", "timing"]:
                    self.assertNotIn("required", page.ids("collab-" + field)[0])
                self.assertEqual(page.ids("collab-status")[0].get("role"), "status")
                scripts = [a.get("src", "") for t, a in page.tags if t == "script"]
                self.assertIn("/assets/horizon/collaboration.js?v=1", scripts)
                self.assertFalse(any("analytics.js" in src or "googletagmanager" in src for src in scripts))
                hrefs = {a.get("href", "") for _, a in page.tags}
                self.assertIn("mailto:amin.hosseini@eng.ui.ac.ir", hrefs)
                self.assertIn("mailto:amin.h76@gmail.com", hrefs)
                self.assertIn("/assets/horizon/collaboration.css?v=1", hrefs)
                # Validate local file paths and in-page fragments in the collaboration content.
                inside = False
                for tag, attrs in page.tags:
                    if tag == "main":
                        inside = True
                    if tag == "footer":
                        inside = False
                    if not inside:
                        continue
                    for key in ("src", "href"):
                        value = attrs.get(key, "")
                        if value.startswith("/"):
                            target = ROOT / urlsplit(value).path.lstrip("/")
                            if target.is_dir():
                                target /= "index.html"
                            self.assertTrue(target.is_file(), value)
                        elif value.startswith("#"):
                            self.assertTrue(page.ids(value[1:]), value)

    def test_entry_points_and_search(self):
        for lang, prefix in [("en", ""), ("fa", "fa/")]:
            with self.subTest(lang=lang):
                entry = "/" + prefix + "contact/#collaboration-brief"
                for path in ["index.html", "research-interests/index.html"]:
                    self.assertIn(entry, (ROOT / prefix / path).read_text(encoding="utf-8"))
                search = json.loads((ROOT / f"assets/horizon/search-{lang}.json").read_text(encoding="utf-8"))
                self.assertIn("/" + prefix + "contact/", json.dumps(search, ensure_ascii=False))

    def test_local_only_composer(self):
        js = (ROOT / "assets/horizon/collaboration.js").read_text(encoding="utf-8")
        for forbidden in (r"\bfetch\s*\(", r"XMLHttpRequest", r"sendBeacon", r"localStorage", r"sessionStorage", r"document\.cookie", r"\.innerHTML\b", r"\.submit\s*\("):
            self.assertIsNone(re.search(forbidden, js), forbidden)
        self.assertIn("event.preventDefault()", js)
        self.assertIn("encodeURIComponent", js)
        self.assertIn("form.hidden=false", js)
        self.assertIn("navigator.clipboard", js)
        self.assertIn("mailto:", js)


if __name__ == "__main__":
    unittest.main()
