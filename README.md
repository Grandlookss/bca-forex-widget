# BCA forex widget

Shows Bank Central Asia's rupiah exchange rates (from
[bca.co.id/id/informasi/kurs](https://www.bca.co.id/id/informasi/kurs)) for the
currencies you choose: at least 3, **USD, SGD and JPY** by default.

There are no target prices: the widgets show each rate and how it moved since
the last check.

## Choose your currencies

```sh
python3 setup.py              # asks; press Enter for USD SGD JPY
python3 setup.py AUD USD SGD  # or give 3 or more codes
```

It writes `config.json`, the `CUR` list in `android/widget.js` (the first code is
the big number) and the default picks in `web/index.html`.

Codes on BCA's page: USD SGD JPY AUD EUR GBP CNH HKD MYR THB KRW NZD CAD CHF
SAR AED DKK SEK.

## What's here

| Path | What it is |
|---|---|
| `android/widget.js`, `android/widget.json` | A Claude Home screen widget for Android. It reads BCA's page on the phone every hour: the e-Rate sell price of the first currency on digit tiles, the others in rows, the change since the last new rate, and on the large size a line of the last 24 checks. |
| `web/index.html` | A Claude artifact page: sell or buy, e-Rate / TT Counter / Bank Notes, change, trend line and day range. On first open it asks which currencies to track (3 or more) and keeps the choice in the browser; "Change currencies" asks again. It reads snapshots from its artifact database (collection `snaps`). |
| `tools/parse.py` | Turns a saved copy of BCA's page into one snapshot for that database: `{"id": "YYYYMMDD-HHMM" (WIB), "doc": {"at", "times": {e, t, n}, "rates": {CODE: {e: [buy, sell], t: [...], n: [...]}}}}`. It keeps every currency on the page. |
| `setup.py` | The currency question above. |

## Filling the web widget

Fetch the page and parse it, then write the result into the artifact's database
as `snaps/<id>`:

```sh
curl -sS -A "Mozilla/5.0" -o kurs.html https://www.bca.co.id/id/informasi/kurs
python3 -I tools/parse.py kurs.html
```

In Claude Code this runs as an hourly scheduled task that writes each snapshot
with the artifact database tool.

## Notes

- Numbers on BCA's page use Indonesian format (`18.445,00`); both parsers
  handle that.
- The rates are BCA's; check the bank's own page before you exchange money.
