<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture

- All press-archive logic lives in `src/lib/press/` (types, text utils, per-source loaders, RoundFactory); routes only render. Why: keeps game rules testable and source-agnostic.
- Static catalogs (chronam, cartoons, headlines) are pre-built JSON in `public/data/`; images and OCR are fetched live from archive IIIF servers in the browser. Why: archive APIs are too slow/blocked for live search, but their image servers are CORS-enabled.
- UI strings go through `src/lib/press/i18n.ts` (fr/en/de dict + `useLang`); never hardcode user-facing text in routes. Why: the game is multilingual by design.
- Headline redaction requires archive word boxes; date games reject missing OCR and mask the publication header plus detected dates. Why: estimated coordinates and incomplete OCR leak answers.
- Cartoon identification uses only visually reviewed subject annotations with explanations and source links (LoC Navigator crops for English, Wikimedia Commons André Gill covers for French); unreviewed detections remain outside the quiz. Why: Navigator labels image classes, not depicted people.

- Journal-mode masthead masks come from ink analysis of the scan (`masthead.ts`) plus OCR-located name lines; never mask fixed bands. Why: archive OCR often skips decorative mastheads, while a fixed band hides unrelated content.
- Event/entity linking lives in `src/lib/press/linking.ts`: events come from the offline Wikidata catalog (`scripts/build-events.py` → `public/data/events.json`), page↔event links are precomputed by `scripts/link-events.ts` (→ `public/data/event-pages.json`) with live linking as fallback; entities are linked live on Wikidata with a lifespan check. Why: live per-round OCR scanning has too low a hit rate, and only proper-noun matches are reliable on noisy OCR.
- Year masks hide only the dateline (located by position under the masthead + date words, so mangled OCR years are still covered) and never body text; pages without OCR (Gallica, many Europeana titles) instead mask the header zone around the ink-detected name (`findHeaderDateMasks`). Why: scattered black blocks in the body were reported as useless noise, and French front pages have no OCR.
- Front-page languages and difficulty live in `src/lib/press/press-lang.ts` (stopword language detection, major-title list, `fitsLevel`); RoundFactory rejects pages whose OCR language is not selected. Why: archive language metadata is unreliable and players asked for strict language matching.
- RoundFactory races several builders and keeps runners-up as ready rounds; `warmFactory` starts the first round on hover of "Play". Why: archive OCR/images take seconds per page and many pages are rejected.
- Geographic maps are client-only MapLibre views; shared styles and all resolution/game rules live in `src/lib/streets/`. Why: browser map APIs stay out of SSR and matching rules remain testable.
- Street resolution uses same-name OSM etymology tags, same-name Wikidata street entities within 3 km with P138 namesakes, contextual reviewed namesakes, or unique literal/unambiguous title matches; the street's own article is only a fallback after the namesake/term. Never use search rank or a nearby street's tags. Why: users want the subject behind the name, not unrelated articles or a description of the road itself.
- City-game difficulty is classified in `src/lib/streets/cities.ts`: curated famous cities/landmarks first, then population tiers for cities and site-type tiers for landmarks; filter eligible cities and targets before drawing. Why: both game modes must obey the selected level without pretending to measure worldwide fame.
- Geographic catalogs reuse the supplied GeoNames map assets; city games hide map labels and urban targets use live OSM reference points. Why: thousands of cities are available without pretending all monuments are pre-cataloged.
- Urban targets are precomputed from supplied GeoNames assets by `scripts/build-city-landmarks.py`, served as an asset catalog, with live OSM as fallback. Why: public Overpass availability must not block ordinary placement rounds.
- Portable hosting uses `vite.hosting.config.ts`; source exports localize every asset pointer and retain all source/configuration files. Why: deployments outside Lovable cannot resolve its relative asset-serving URLs.
