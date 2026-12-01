"""Veille des appels d'offres et appels à projets « éducation en Asie »
(page « Appels d'offres » de l'espace privé Alab Partners).

Lancé chaque jour par GitHub Actions (.github/workflows/veille.yml) ; écrit
data/funding.json. Les opportunités sont conservées d'un jour à l'autre et
retirées quelques jours après leur date limite.

Sources publiques, sans clé :
  • Banque mondiale : avis de marché (appels à manifestation d'intérêt de consultants…)
  • Portail Funding & Tenders de la Commission européenne
  • fundsforNGOs (flux RSS, filtré éducation + Asie)
  • Google Actualités (articles annonçant des appels, appels d'offres, bourses)

Utilisation locale :  python scripts/fetch_funding.py
"""
import datetime as dt
import email.utils
import hashlib
import html
import json
import pathlib
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "funding.json"
UA = "Mozilla/5.0 (compatible; alabpartners-veille/1.0)"
TODAY = dt.date.today()

EDU = re.compile(
    r"educat|[ée]ducation|school|[ée]cole|teacher|enseignant|learning|apprentissage|literacy|numeracy|curricul|"
    r"tvet|vocational|skills|comp[ée]tences|higher education|universit|early childhood|ecce|pedagog|textbook|"
    r"edtech|student|[ée]l[èe]ve|scholarship|bourse|girls'? education|youth", re.I)
EDU_CORE = re.compile(r"educat|[ée]ducation|school|[ée]cole|teacher|enseignant|learning|literacy|curricul|tvet|vocational|edtech|pedagog", re.I)
ASIA_COUNTRIES = [
    "Philippines", "Cambodia", "Lao", "Laos", "Vietnam", "Viet Nam", "Myanmar", "Thailand", "Indonesia", "Malaysia",
    "Timor-Leste", "Timor", "Mongolia", "Nepal", "Bangladesh", "Bhutan", "India", "Pakistan", "Sri Lanka", "Maldives",
    "Afghanistan", "Uzbekistan", "Kyrgyz", "Tajikistan", "Kazakhstan", "Papua New Guinea", "Fiji", "Samoa", "Tonga",
    "Vanuatu", "Solomon Islands", "Kiribati", "Tuvalu", "Micronesia", "Marshall Islands", "China",
]
ASIA = re.compile(r"asia|asie|asean|pacific|pacifique|mekong|south ?east asia|" + "|".join(re.escape(c) for c in ASIA_COUNTRIES), re.I)
CONSULT = re.compile(r"consult|expression of interest|manifestation d.int[ée]r[êe]t|\beoi\b|\brfp\b|request for proposal|tender|appel d.offres|terms of reference|\btor\b|evaluation|assessment|technical assistance|assistance technique|study|[ée]tude", re.I)

WORKS = re.compile(r"construction|retrofitting|printing|supply of|procurement of|purchase|furniture|vehicle|equipment|rehabilitation of|civil works|goods", re.I)

MONTHS = {m: i for i, m in enumerate(["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"], 1)}
MONTHS.update({m: i for i, m in enumerate(["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"], 1)})
MONTHS.update({m[:3]: i for m, i in list(MONTHS.items())})


def get(url, data=None, headers=None, timeout=40):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def clean(s):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    return re.sub(r"\s+", " ", s).strip()


def find_deadline(text):
    t = text.lower()
    m = re.search(r"(deadline|date limite|due|closing date|cl[ôo]ture|avant le|until|jusqu.au)[^0-9a-z]{0,15}(.{0,40})", t)
    zone = m.group(2) if m else ""
    for pat in (r"(\d{1,2})[ -]([a-zéû]{3,9})\.?[ ,-]+(\d{2,4})", r"([a-zéû]{3,9})\.? (\d{1,2}),? (\d{4})", r"(\d{1,2})/(\d{1,2})/(\d{4})"):
        mm = re.search(pat, zone)
        if not mm:
            continue
        try:
            a, b, c = mm.groups()
            if pat.startswith(r"(\d{1,2})/"):
                d = dt.date(int(c), int(b), int(a))
            elif a.isdigit():
                y = int(c) + (2000 if len(c) == 2 else 0)
                d = dt.date(y, MONTHS[b[:3]], int(a))
            else:
                d = dt.date(int(c), MONTHS[a[:3]], int(b))
            return d.isoformat()
        except Exception:
            continue
    return None


def find_amount(text):
    m = re.search(r"((?:€|\$|£|USD|EUR|US\$)\s?[\d][\d.,  ]*(?:\s?(?:million|millions|m|k|billion))?|[\d][\d.,  ]*\s?(?:million|millions|k)?\s?(?:€|euros?|USD|dollars?|£))", text, re.I)
    return m.group(1).strip() if m else ""


def country_of(text):
    for c in ASIA_COUNTRIES:
        if re.search(re.escape(c), text, re.I):
            return {"Lao": "Laos", "Viet Nam": "Vietnam", "Timor": "Timor-Leste", "Kyrgyz": "Kyrgyzstan"}.get(c, c)
    return ""


def score(text, region=""):
    s = 0
    if EDU_CORE.search(text):
        s += 4
    elif EDU.search(text):
        s += 2
    if ASIA.search(text + " " + region):
        s += 3
    if CONSULT.search(text):
        s += 2
    if WORKS.search(text):
        s -= 3
    if re.search(r"philippines|cambodia|lao|vietnam|viet nam|asean", text + " " + region, re.I):
        s += 1
    return s


def oid(*parts):
    return hashlib.sha1("|".join(parts).encode("utf-8")).hexdigest()[:12]


# ---------------------------------------------------------------- sources
def world_bank():
    """Avis de marché de la Banque mondiale (consultants : manifestations d'intérêt, demandes de propositions)."""
    out = []
    seen = set()
    for q in ["education", "school", "teacher", "learning", "skills TVET", "early childhood", "higher education"]:
        url = "https://search.worldbank.org/api/v2/procnotices?" + urllib.parse.urlencode({
            "format": "json", "rows": 100, "qterm": q, "srt": "noticedate", "order": "desc",
            "fl": "id,notice_type,noticedate,submission_deadline_date,project_ctry_name,project_name,bid_description,procurement_group,procurement_method_name,contact_organization",
        })
        try:
            d = json.loads(get(url))
        except Exception as e:
            print("Banque mondiale échec", q, e)
            continue
        for n in d.get("procnotices", []):
            if n["id"] in seen:
                continue
            seen.add(n["id"])
            ctry = n.get("project_ctry_name") or ""
            if not ASIA.search(ctry + " " + (n.get("project_name") or "")):
                continue
            dl = (n.get("submission_deadline_date") or "")[:10] or None
            if dl and dl < TODAY.isoformat():
                continue
            title = clean(n.get("bid_description") or n.get("project_name"))
            kind = n.get("notice_type") or ""
            out.append({
                "id": "wb-" + n["id"], "title": title[:220], "funder": "World Bank" + (f" · {clean(n.get('contact_organization'))}" if n.get("contact_organization") else ""),
                "source": "World Bank procurement", "type": "Tender / EOI" if n.get("procurement_group") == "CS" or "Interest" in kind else "Procurement",
                "url": f"https://projects.worldbank.org/en/projects-operations/procurement-detail/{n['id']}",
                "region": ctry, "amount": "", "deadline": dl,
                "summary": f"{kind} · {clean(n.get('project_name'))} · {n.get('procurement_method_name') or ''}".strip(" ·"),
                "eligibility": "Firms or individual consultants depending on the notice",
                "published": n.get("noticedate", ""),
            })
        time.sleep(1)
    return out


def eu_portal():
    out = []
    for q in ["education Asia", "education South-East Asia", "teacher training", "TVET Asia", "Erasmus capacity building higher education Asia", "skills development Asia"]:
        boundary = "----lpboundary"
        parts = [
            ("query", json.dumps({"bool": {"must": [{"terms": {"type": ["1", "2", "8"]}}, {"terms": {"status": ["31094501", "31094502"]}}]}})),
            ("languages", json.dumps(["en"])),
        ]
        body = b""
        for name, val in parts:
            body += f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\nContent-Type: application/json\r\n\r\n{val}\r\n".encode()
        body += f"--{boundary}--\r\n".encode()
        url = "https://api.tech.ec.europa.eu/search-api/prod/rest/search?" + urllib.parse.urlencode({"apiKey": "SEDIA", "text": q, "pageSize": 50, "pageNumber": 1})
        try:
            d = json.loads(get(url, body, {"Content-Type": f"multipart/form-data; boundary={boundary}"}))
        except Exception as e:
            print("UE échec", q, e)
            continue
        for r in d.get("results", []):
            m = r.get("metadata", {})
            ident = (m.get("identifier") or [""])[0]
            title = clean((m.get("title") or [r.get("summary", "")])[0])
            dl = (m.get("deadlineDate") or [""])[0][:10] or None
            if not ident or not title or (dl and dl < TODAY.isoformat()):
                continue
            out.append({
                "id": "eu-" + ident, "title": title, "funder": "European Commission", "source": "EU Funding & Tenders", "type": "Call for proposals",
                "url": "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/opportunities/topic-details/" + ident,
                "region": "EU / international", "amount": "", "deadline": dl,
                "summary": ident, "eligibility": "Often in consortium: check eligibility of Asian countries",
            })
        time.sleep(1)
    return out


def rss_items(url):
    root = ET.fromstring(get(url))
    yield from root.iter("item")


def funds_for_ngos():
    out = []
    try:
        items = list(rss_items("https://www2.fundsforngos.org/feed/"))
    except Exception as e:
        print("fundsforNGOs échec", e)
        return out
    for it in items:
        title = clean(it.findtext("title"))
        desc = clean(it.findtext("description"))
        content = clean(it.findtext("{http://purl.org/rss/1.0/modules/content/}encoded") or "")
        text = f"{title} {desc} {content}"
        if not EDU.search(text):
            continue
        link = (it.findtext("link") or "").strip()
        region = re.search(r"\(([^)]+)\)\s*$", title)
        out.append({
            "id": "fn-" + oid(link), "title": title, "funder": "", "source": "fundsforNGOs", "type": "Call for proposals", "url": link,
            "region": region.group(1) if region else (country_of(text) or "International"), "amount": find_amount(text), "deadline": find_deadline(text),
            "summary": desc[:400], "eligibility": "",
        })
    return out


def google_news():
    out = []
    queries = [
        ("education consultancy tender Philippines", "en", "PH"), ("call for proposals education Asia", "en", "US"),
        ("expression of interest education consultant Asia", "en", "US"), ("UNICEF education consultancy Cambodia", "en", "US"),
        ("ADB education project consulting services", "en", "US"), ("grant education Southeast Asia", "en", "US"),
        ("DepEd call for proposals", "en", "PH"), ("appel à projets éducation Asie", "fr", "FR"),
        ("teacher training project tender Laos Vietnam", "en", "US"),
    ]
    for q, lang, country in queries:
        url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q + " when:60d", "hl": lang, "gl": country, "ceid": f"{country}:{lang}"})
        try:
            items = list(rss_items(url))
        except Exception as e:
            print("Google échec", q, e)
            continue
        for it in items[:15]:
            title = clean(it.findtext("title"))
            src = it.find("source")
            source = (src.text or "").strip() if src is not None else ""
            if source and title.endswith(" - " + source):
                title = title[: -len(" - " + source)]
            if not re.search(r"call for|tender|grant|fund|proposal|expression of interest|consult|appel|financement|subvention|bourse|scholarship|award", title, re.I):
                continue
            try:
                pub = email.utils.parsedate_to_datetime(it.findtext("pubDate")).date().isoformat()
            except Exception:
                pub = TODAY.isoformat()
            out.append({
                "id": "gn-" + oid(title.lower()), "title": title, "funder": source, "source": "Google News", "type": "News",
                "url": (it.findtext("link") or "").strip(), "region": country_of(title), "amount": find_amount(title), "deadline": find_deadline(title),
                "summary": f"News of {pub} ({source}) about a call, tender or funding.", "eligibility": "", "published": pub,
            })
        time.sleep(2)
    return out


def main():
    old = {}
    if OUT.exists():
        try:
            old = {o["id"]: o for o in json.loads(OUT.read_text(encoding="utf-8")).get("items", [])}
        except Exception:
            old = {}
    found = []
    for fn in (world_bank, eu_portal, funds_for_ngos, google_news):
        try:
            res = fn()
            print(fn.__name__, len(res))
            found += res
        except Exception as e:
            print(fn.__name__, "échec", e)
    items = dict(old)
    for o in found:
        o["score"] = score(" ".join([o["title"], o.get("summary", ""), o.get("funder", "")]), o.get("region", ""))
        prev = items.get(o["id"], {})
        o["first_seen"] = prev.get("first_seen", TODAY.isoformat())
        items[o["id"]] = o
    keep = []
    for o in items.values():
        if o.get("score", 0) < 6:
            continue
        if o.get("deadline") and o["deadline"] < (TODAY - dt.timedelta(days=3)).isoformat():
            continue
        if not o.get("deadline") and o.get("first_seen", TODAY.isoformat()) < (TODAY - dt.timedelta(days=90)).isoformat():
            continue
        keep.append(o)
    keep.sort(key=lambda o: (-o["score"], o.get("deadline") or "9999"))
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps({"updated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "items": keep[:300]}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(keep), "opportunités ->", OUT)


if __name__ == "__main__":
    main()
