# Client-only SPA on GitHub Pages with hash routing

The app is a Vite + React + TypeScript single-page app deployed to GitHub Pages under `/pokemon-tcg-visualizer/`, with no backend: Profiles and Decks live only in the browser's IndexedDB, and the Catalog is read directly from the public TCGdex API. GitHub Pages serves static files and cannot rewrite unknown paths to `index.html`, so routes use hash URLs (`/#/decks`) instead of history-API paths.

## Consequences

- Data never leaves the browser and is not shared across devices or browsers; clearing site data deletes every Profile and Deck.
- Anything that would need a server (accounts, sync, a TCGdex proxy or cache) requires revisiting this decision.
- All asset and API URLs must work under the repo base path, not `/`.
