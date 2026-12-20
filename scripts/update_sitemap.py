"""Maintain only intentionally indexable canonical pages in the existing sitemap."""
import json
from pathlib import Path
import subprocess
from datetime import date
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
ET.register_namespace("", NS)
def tag(name): return f"{{{NS}}}{name}"
def main():
    sitemap = ROOT / "sitemap.xml"
    root = ET.parse(sitemap).getroot()
    urls = {item.findtext(tag("loc")): item for item in root}
    for suffix in ("", "fa/", "research/", "research/fa/"):
        url = "https://amin-hosseini.ir/tools/resco/academy/" + suffix
        if url not in urls:
            item = ET.SubElement(root, tag("url"))
            ET.SubElement(item, tag("loc")).text = url
            urls[url] = item
    feed = json.loads((ROOT / "assets/radar.json").read_text(encoding="utf-8"))
    for url, item in urls.items():
        parsed = urlsplit(url)
        if parsed.hostname != "amin-hosseini.ir" or parsed.query:
            raise ValueError(f"Unexpected sitemap URL: {url}")
        path = parsed.path.lstrip("/")
        if parsed.path.endswith("/"): path += "index.html"
        if not (ROOT/path).is_file():
            raise FileNotFoundError(path)
        stamp = subprocess.check_output(
            ["git", "log", "-1", "--format=%cs", "--", path], cwd=ROOT, text=True
        ).strip()
        if parsed.path in ("/", "/fa/", "/research-radar/", "/fa/research-radar/"):
            stamp = max(stamp, feed["updated"][:10])
        field = item.find(tag("lastmod"))
        if stamp:
            date.fromisoformat(stamp)
            if field is None: field = ET.SubElement(item, tag("lastmod"))
            field.text = stamp
        elif field is not None:
            item.remove(field)
    root[:] = sorted(root, key=lambda item: item.findtext(tag("loc")))
    ET.indent(root, space="  ")
    ET.ElementTree(root).write(sitemap, encoding="utf-8", xml_declaration=True)
    print(f"Updated {len(root)} canonical URLs")
if __name__ == "__main__": main()
