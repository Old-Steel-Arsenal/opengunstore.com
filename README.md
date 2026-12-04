# opengunstore.com

Landing page for [OpenGunstore](https://github.com/Old-Steel-Arsenal/opengunstore), served by GitHub Pages. Static HTML, no build step: edit `index.html` and push to `main`.

`/api/` is the OpenGunstore API reference: `api/openapi.json` rendered by a vendored Redoc. Don't edit `api/openapi.json` by hand; the prose comes from `scripts/api-intro.md` and the endpoints from the live API via `node scripts/sync-openapi.mjs`. The daily "Sync API reference" workflow opens a PR when the public endpoints change.
