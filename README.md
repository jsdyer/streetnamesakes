# Street Namesakes

Browse the City of Montréal’s histories of streets, parks and other named places. Search accented spellings, a former name, or a word in a municipal account. [Open Street Namesakes](https://coolcode.ca/streetnamesakes/) · [Saved histories](https://coolcode.ca/streetnamesakes/results/)

<!-- coolcode:guide -->
Watch the gold letters in Guibord change as you move from the 1876 plan to the 1879 atlas. Zoom in on Gilford, then compare the birth years Montréal gives the printer. Try the frigate to follow Verdun’s name to Vancouver Island, or the tunnel to see two streets trade names. Search separately by borough, former name or words in the city’s French accounts.
<!-- /coolcode:guide -->

Select **Has a former name** to limit results to places with an earlier name in the municipal record. Use **Read one at a time** to move through the full selection, then **Return to list** to resume on the page containing that place. **Random Montréal place** clears the current filters to pick from the whole directory. A place’s permanent link still opens just that record.

## Follow the street signs

- [A printer and the map](https://coolcode.ca/streetnamesakes/#sign=gilford.1879) pairs municipal records 979 and 1205. [Justin Bur’s reproduction of the 1876 Boyer plan](https://blogue.histoireplateau.org/pdf/gilfordvsguibord/le-plan-boyer-retrouve.pdf#page=1) shows Guibord Street on lot 328. The 1879 Hopkins atlas shows Gilford. Montréal describes a transcription error. Bur leaves the possibility of a deliberate change open. The 1987 avenue is a separate street. The city’s two histories also give conflicting birth years. The [Dictionary of Canadian Biography](https://www.biographi.ca/en/bio/guibord_joseph_9E.html) gives March 31, 1809.
- [A ship named for Verdun](https://coolcode.ca/streetnamesakes/#sign=dunver.1947) connects 6788 and 3941. Compare the changed syllables, then choose 1948 for the frigate’s last stop on Vancouver Island. The [Royal Canadian Navy](https://www.canada.ca/en/navy/services/history/ships-histories/dunver.html) distinguishes the launch in 1942 from commissioning in 1943.
- [The tunnel switch](https://coolcode.ca/streetnamesakes/#sign=smith.1953) pairs 2101 with 2255. The Smith history documents the exchange of names on stretches of two streets on July 23, 1953. Its separate former-name field is empty.

Select **Compare the city’s French entries** for the retained text and references. Choose a street title to open that record alone. In the city CSV, match the displayed number to `id_rire` and inspect `title`, `designation_date`, `history`, `history_source` and `former_name`. The illustrations compare spellings or dates. They do not depict street geometry. **Link to this step** opens a story without carrying over your search.

## Sources and interpretation

**Atlas detail.** H. W. Hopkins, Montréal, 1879, BAnQ. [Philippe Du Berger, Montréal 1879. Le Plateau Mont Royal.](https://commons.wikimedia.org/wiki/File:Montr%C3%A9al_1879._Le_Plateau_Mont_Royal._(5242596027).jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). The 960-pixel Wikimedia Commons rendition is stored in `web/hopkins-1879.jpg` and cropped in the browser on zoom. Only the 1879 step loads it. Other links open outside references on request.

The [Répertoire historique des toponymes](https://www.donneesquebec.ca/recherche/dataset/vmtl-toponymes) is published by **Ville de Montréal** under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). This tool converts the city’s CSV to a searchable snapshot, removes HTML styling, and retains its French wording and cited historical references. Many names honour places or events. The city assigns types and topics; a missing theme or date means the source does not provide it. Approximate dates such as “Vers 1720” remain approximate.

The publisher sometimes uses the same numeric ID for eastern and western street segments or supplies no ID for a park. Stable local record links keep those entries distinct using title, borough and type where needed. The city’s ID is shown separately where available. The browser filters a downloaded directory. The address bar stores the current search, page or reading selection. Anyone who receives the link can see those details, and reopening it requests that address from CoolCode.

## Expand or customize

To add another story, append an entry to `web/trails.json` with a unique `id`, a short `label`, a `question`, reviewed `records` and ordered `steps`. For each municipal row, supply its local `id`, exact `title` and specific French `clues` from its history. Include `date` or `former` when the story depends on them. Steps need a unique `id`, button `label`, `text`, and `signs` as pairs of caption and spelling. Square brackets highlight a single group of letters. Use `link` for a pair of source label and HTTPS address. Test the resulting `#sign=story.step` link. If evidence changes the browser omits that story and the tests flag it for review before publication.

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
