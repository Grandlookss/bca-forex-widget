#!/usr/bin/env python3
"""Parse a saved BCA kurs page into one JSON snapshot for the web widget's db.

Usage: python3 -I parse.py kurs.html  -> prints {"id": ..., "doc": {...}}

Every currency on the page is kept, so the web widget can show whichever ones
its user picks. Each currency holds [buy, sell] for e-Rate (e), TT Counter (t)
and Bank Notes (n).
"""
import sys, re, html, json, os, datetime

ALL = ["USD", "SGD", "JPY", "AUD", "EUR", "GBP", "CNH", "HKD", "MYR", "THB",
       "KRW", "NZD", "CAD", "CHF", "SAR", "AED", "DKK", "SEK"]
KEYS = {"e-Rate": "e", "TT Counter": "t", "Bank Notes": "n"}


def num(s):
    return float(s.replace(".", "").replace(",", "."))


def parse(path):
    t = open(path, encoding="utf-8").read()
    times = {}
    for name, when in re.findall(
        r'<span>(e-Rate|TT Counter|Bank Notes)</span>\s*<br />\s*<span class="a-text-micro">([^<]+)</span>', t
    ):
        times.setdefault(KEYS[name], when.strip())
    txt = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t)))
    rates = {}
    for c in ALL:
        m = re.search(r"\b" + c + r"\b((?: [\d.,]+){6})", txt)
        if not m:
            continue
        v = [num(x) for x in m.group(1).split()]
        rates[c] = {"e": v[0:2], "t": v[2:4], "n": v[4:6]}
    if not rates:
        raise SystemExit("no rate rows found")
    if len(times) != 3:
        raise SystemExit("rate-type times missing")
    at = datetime.datetime.fromtimestamp(os.path.getmtime(path), datetime.timezone.utc)
    wib = at + datetime.timedelta(hours=7)
    return {
        "id": wib.strftime("%Y%m%d-%H%M"),
        "doc": {"at": at.strftime("%Y-%m-%dT%H:%M:%SZ"), "times": times, "rates": rates},
    }


if __name__ == "__main__":
    print(json.dumps(parse(sys.argv[1]), separators=(",", ":")))
