#!/usr/bin/env python3
"""Ask which BCA currencies to track (at least 3) and write the choice into the files.

Usage: python3 setup.py            asks, USD SGD JPY if you just press Enter
       python3 setup.py AUD USD SGD  no question, uses these

It writes config.json and the currency list in android/widget.js (the phone
widget has no settings screen, so its list is set here) and the default
picks in web/index.html (the web widget also lets you change them on the page).
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ALL = {
    "USD": "US dollar", "SGD": "Singapore dollar", "JPY": "Japanese yen", "AUD": "Australian dollar",
    "EUR": "Euro", "GBP": "British pound", "CNH": "Chinese yuan", "HKD": "Hong Kong dollar",
    "MYR": "Malaysian ringgit", "THB": "Thai baht", "KRW": "Korean won", "NZD": "New Zealand dollar",
    "CAD": "Canadian dollar", "CHF": "Swiss franc", "SAR": "Saudi riyal", "AED": "UAE dirham",
    "DKK": "Danish krone", "SEK": "Swedish krona",
}
DEFAULT = ["USD", "SGD", "JPY"]
MIN = 3


def check(codes):
    codes = list(dict.fromkeys(c.strip().upper() for c in codes if c.strip()))
    bad = [c for c in codes if c not in ALL]
    if bad:
        return None, "Not on BCA's rate page: " + ", ".join(bad)
    if len(codes) < MIN:
        return None, f"Pick at least {MIN} currencies ({len(codes)} given)."
    return codes, None


def ask():
    print("Which currencies do you want to track? Pick at least 3.\n")
    for code, name in ALL.items():
        print(f"  {code}  {name}")
    print()
    while True:
        try:
            raw = input(f"Codes separated by spaces or commas [{' '.join(DEFAULT)}]: ")
        except EOFError:
            raw = ""
        codes, err = check(re.split(r"[\s,]+", raw)) if raw.strip() else (DEFAULT, None)
        if codes:
            return codes
        print(err)


def write(codes):
    (ROOT / "config.json").write_text(json.dumps({"currencies": codes}, indent=2) + "\n", encoding="utf-8")
    js = ROOT / "android" / "widget.js"
    src = js.read_text(encoding="utf-8")
    new, n = re.subn(r"^const CUR = \[.*?\];", "const CUR = " + json.dumps(codes, separators=(", ", ":")) + ";", src, count=1, flags=re.M)
    if n != 1:
        sys.exit("Couldn't find the CUR line in android/widget.js")
    js.write_text(new, encoding="utf-8")
    page = ROOT / "web" / "index.html"
    src = page.read_text(encoding="utf-8")
    new, n = re.subn(r'const DEFAULT = \[.*?\]', "const DEFAULT = " + json.dumps(codes, separators=(", ", ":")), src, count=1)
    if n != 1:
        sys.exit("Couldn't find the DEFAULT line in web/index.html")
    page.write_text(new, encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        codes, err = check(sys.argv[1:])
        if err:
            sys.exit(err)
    else:
        codes = ask()
    write(codes)
    print("Tracking " + ", ".join(codes) + ". The first one is the big number on the phone widget.")
