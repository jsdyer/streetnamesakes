# Street Namesakes

Browse the City of Montréal’s histories of streets, parks and other named places. Search accented spellings, a former name, or a word in a municipal account. [Open Street Namesakes](https://coolcode.ca/streetnamesakes/) · [Saved histories](https://coolcode.ca/streetnamesakes/results/)

<!-- coolcode:guide -->
Try Meaux to find the French town behind a street name in Saint-Léonard. Filter to a borough or a municipal topic such as women’s history. Names can recur in multiple boroughs. Each entry shows the city’s original French account, its cited reference, documented former name and available designation date.
<!-- /coolcode:guide -->

Select **Has a former name** to limit results to places with an earlier name in the municipal record. Use **Read one at a time** to move through the full selection, then **Return to list** to resume on the page containing that place. **Random Montréal place** clears the current filters to pick from the whole directory. A place’s permanent link still opens just that record.

## Sources and interpretation

The [Répertoire historique des toponymes](https://www.donneesquebec.ca/recherche/dataset/vmtl-toponymes) is published by **Ville de Montréal** under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). This tool converts the city’s CSV to a searchable snapshot, removes HTML styling, and retains its French wording and cited historical references. Many names honour places or events. The city assigns types and topics; a missing theme or date means the source does not provide it. Approximate dates such as “Vers 1720” remain approximate.

The publisher sometimes uses the same numeric ID for eastern and western street segments or supplies no ID for a park. Stable local record links keep those entries distinct using title, borough and type where needed. The city’s ID is shown separately where available. The browser filters a downloaded directory. The address bar stores the current search, page or reading selection. Anyone who receives the link can see those details, and reopening it requests that address from CoolCode.

## Expand or customize

Edit `web/config.json` for source URLs, defaults, saved results or cross-links. Add a `pages` item with `slug`, `title` and the saved record’s `id` or a municipal `topic`. For example, `{"slug":"montreal-sports-place-names","title":"Sports in Montréal place names","topic":"Sports"}` adds a topic page from real records. Record IDs are in `web/data/records.json`; topics are in `web/data/index.json`. To support another jurisdiction, add and document an adapter, its fields, attribution and reuse terms before including its data.

## Refresh, test and publish

Run `python3 scripts/refresh.py` to download the municipal CSV, validate its records and replace the snapshot. For an offline rebuild, set `COOLCODE_SOURCE_CACHE` to the directory containing the raw `municipal.csv`.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server --directory dist 8000
```

For UI tests, install `tests/browser-requirements.txt`, install Playwright Chromium and run `python3 tests/browser_smoke.py`. Optionally set `CHROMIUM_PATH` for an existing Chromium installation. Enable Pages with **GitHub Actions**. The Pages workflow tests saved records on every push and collects the official source monthly or on manual dispatch before publishing. A failed fetch or validation preserves the published capture. The separate guard covers the scheduled workflow; the hub’s independent watchdog checks `data/index.json` at `checked_at`. No API key is required.
