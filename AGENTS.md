## Architecture

- StreetStory is a client-only Vite/React static site. Why: GitHub Pages can publish it without a Node server or external application platform.
- `src/components/streets/StreetMap.tsx` owns the interactive map and article panel; shared lookup rules live in `src/lib/streets/`. Why: map lifecycle stays separate from testable etymology logic.
- Street resolution uses same-name OSM etymology tags, same-name Wikidata street entities within 3 km with P138 namesakes, contextual reviewed namesakes, exact unambiguous Wikidata aliases, or unique unambiguous title matches. Never use search rank or a nearby street's tags. Why: the subject behind the name must not be replaced by an unrelated article.
- Place etymology quotes only attributable Wikipedia etymology/toponymy sections. Consult the linked language editions and retain the excerpt language and section URL. Why: an origin must never be extrapolated from the name alone.
- Geographic assets are served from `public/assets/` through `import.meta.env.BASE_URL`. Why: both repository subpaths and custom domains work on GitHub Pages.
- The GitHub Actions workflow runs typechecking, etymology tests and the production build before deployment. Why: a broken source update must not replace the published site.

- Sign photos are processed in the browser with Tesseract.js; the confirmed name resolves using the active GPS location or map center. Why: image bytes stay on the device and the user can correct recognition errors.

- Keep the six geographic files directly in public/assets and regenerate ASSET-MANIFEST.json when paths change. Why: one flat folder avoids stale nested references.
- Ship a tested production copy in docs with relative URLs and no enclosing ZIP folder. Why: GitHub Pages can publish main /docs without workflow uploads or compilation.

- Exact surname disambiguation pages may be shown only as unresolved name references, not as an identified namesake. Why: ambiguous French surnames must not select an arbitrary person.
