"""Build public/data/events.json: dated, notable historical events (1780-1965)
from Wikidata (via the QLever SPARQL endpoint), with fr/en/de labels and
keyword signatures used to link front pages to the events they report.
Re-run any time: python3 scripts/build-events.py"""
import json, re, sys, time, requests

EP = "https://qlever.dev/api/wikidata"
Q = """PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT ?e ?d ?n ?en ?fr ?de (GROUP_CONCAT(DISTINCT ?kl; SEPARATOR="|") AS ?kw) WHERE {
 { ?e wdt:P585 ?d } UNION { ?e wdt:P580 ?d }
 FILTER(?d >= "%d-01-01T00:00:00Z"^^xsd:dateTime && ?d < "%d-01-01T00:00:00Z"^^xsd:dateTime)
 ?e wikibase:sitelinks ?n . FILTER(?n >= %d)
 ?e wdt:P31/wdt:P279* wd:Q1190554 .
 FILTER NOT EXISTS { ?e wdt:P31 wd:Q577 }
 ?e rdfs:label ?en FILTER(lang(?en)="en")
 OPTIONAL { ?e rdfs:label ?fr FILTER(lang(?fr)="fr") }
 OPTIONAL { ?e rdfs:label ?de FILTER(lang(?de)="de") }
 OPTIONAL { ?e wdt:P276|wdt:P17|wdt:P710|wdt:P1542|wdt:P828 ?k . ?k rdfs:label ?kl FILTER(lang(?kl)="en") }
} GROUP BY ?e ?d ?n ?en ?fr ?de"""

SPORT = re.compile(r"\b(at the \d{4} (Summer|Winter) Olympics|medal table|season|championship|cup final|grand prix|tournament)\b", re.I)
events = {}
for start in range(1780, 1970, 10):
    minlinks = 18 if start >= 1850 else 10
    for attempt in range(3):
        try:
            r = requests.get(EP, params={"query": Q % (start, start + 10, minlinks)}, headers={"Accept": "application/sparql-results+json"}, timeout=120)
            rows = r.json()["results"]["bindings"]
            break
        except Exception as ex:
            print("retry", start, ex, file=sys.stderr); time.sleep(5); rows = []
    for b in rows:
        d = b["d"]["value"][:10]
        if d.endswith("-01-01"):
            continue  # year-precision dates cannot be matched to an issue
        en = b["en"]["value"]
        if SPORT.search(en) or re.fullmatch(r"\d{4}", en):
            continue
        qid = b["e"]["value"].rsplit("/", 1)[-1]
        cur = events.get(qid)
        if cur and cur["d"] <= d:
            continue
        kw = [k for k in b.get("kw", {}).get("value", "").split("|") if k and len(k) < 40][:12]
        events[qid] = {"q": qid, "d": d, "n": int(b["n"]["value"]), "en": en,
                       "fr": b.get("fr", {}).get("value", en), "de": b.get("de", {}).get("value", en), "k": kw}
    print(start, len(rows), len(events), file=sys.stderr)

out = sorted(events.values(), key=lambda e: e["d"])
json.dump(out, open("public/data/events.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "events")
