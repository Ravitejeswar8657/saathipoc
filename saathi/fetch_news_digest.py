"""
Fetch a lightweight local news digest into data.json.

This is intentionally dependency-free so it can run in a cron job or GitHub Action:
    python fetch_news_digest.py
    python scoring_engine.py
    python build.py

The UI reads the resulting news_digest from dashboard.json.
"""
import json
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime
from email.utils import parsedate_to_datetime
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data.json"

QUERIES = [
    "Guntur Andhra Pradesh local news",
    "Guntur pension water roads transport news",
    "Guntur youth students jobs local news",
    "Guntur district administration updates",
]

HIGH_KEYWORDS = ["pension", "water", "hospital", "accident", "protest", "ration", "farmer", "flood"]
MEDIUM_KEYWORDS = ["student", "youth", "bus", "road", "school", "college", "power", "drainage"]
MANDALS = [
    "Sattenapalli", "Tenali", "Mangalagiri", "Pedakakani", "Prathipadu", "Ponnur",
    "Tadikonda", "Vemuru", "Kollipara", "Duggirala", "Tadepalli", "Phirangipuram",
]


def strip_html(value):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", value or "")).strip()


def classify_priority(text):
    lower = text.lower()
    if any(k in lower for k in HIGH_KEYWORDS):
        return "high"
    if any(k in lower for k in MEDIUM_KEYWORDS):
        return "medium"
    return "low"


def infer_mandal(text):
    lower = text.lower()
    for mandal in MANDALS:
        if mandal.lower() in lower:
            return mandal
    return "Guntur"


def fetch_google_news_rss(query):
    encoded = urllib.parse.quote_plus(query)
    url = f"https://news.google.com/rss/search?q={encoded}&hl=en-IN&gl=IN&ceid=IN:en"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as response:
        return response.read()


def parse_items(xml_bytes):
    root = ET.fromstring(xml_bytes)
    items = []
    for item in root.findall(".//item"):
        title = strip_html(item.findtext("title"))
        link = item.findtext("link") or ""
        source = item.findtext("source") or "News source"
        published_raw = item.findtext("pubDate") or ""
        try:
            published_at = parsedate_to_datetime(published_raw).isoformat()
        except Exception:
            published_at = datetime.now().isoformat()

        if not title:
            continue

        priority = classify_priority(title)
        mandal = infer_mandal(title)
        category = "Local news"
        if any(k in title.lower() for k in ["student", "youth", "college", "jobs"]):
            category = "Youth / education"
        elif any(k in title.lower() for k in ["water", "road", "power", "drainage"]):
            category = "Civic issue"
        elif any(k in title.lower() for k in ["pension", "ration", "welfare"]):
            category = "Welfare delivery"

        items.append({
            "headline": title,
            "source": source,
            "url": link,
            "category": category,
            "mandal": mandal,
            "assembly_segment": "To verify",
            "published_at": published_at,
            "priority": priority,
            "narrative_risk": "Needs office review for political relevance and response level.",
            "why_mp_should_see": "Potential local signal affecting constituency perception or service-delivery expectations.",
            "recommended_action": "Assign operator to verify source, geography, affected people, and whether MP attention is needed.",
        })
    return items


def dedupe(items):
    seen = set()
    out = []
    for item in items:
        key = re.sub(r"\W+", "", item["headline"].lower())[:80]
        if key in seen:
            continue
        seen.add(key)
        out.append(item)
    return out


def main():
    all_items = []
    for query in QUERIES:
        try:
            all_items.extend(parse_items(fetch_google_news_rss(query)))
        except Exception as exc:
            print(f"WARN failed query '{query}': {exc}")

    items = dedupe(all_items)[:12]
    if not items:
        raise SystemExit("No news items fetched. Keep existing generated news_digest.")

    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    data["news_digest"] = {
        "generated_at": datetime.now().isoformat(),
        "collection_mode": "google_news_rss",
        "items": items,
    }
    DATA_PATH.write_text(json.dumps(data, indent=2), encoding="utf-8")
    print(f"OK Wrote {len(items)} news items into {DATA_PATH}")


if __name__ == "__main__":
    main()
