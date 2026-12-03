WEBSITE MSSD KUANTAN — IANSEO MALAYSIA CURRENT-YEAR EVENTS

Cloudflare Worker + Static Assets project. The homepage displays one IANSEO panel only: Kejohanan Akan Berlangsung. Events are read from the current-year Malaysia-filtered IANSEO list and sorted by start date.

The homepage requests Malaysia tournament records for the current Malaysia-local calendar year only. It does not request or mix previous-year or next-year records. Events are classified by their start/end dates. The current-year value rolls over automatically when the calendar year changes. The IANSEO refresh cache is versioned (v3) so old parser/cache data is not reused. The parser supports the current IANSEO table and its text/Markdown fallback, including rows where the country column is omitted because the upstream query is already filtered to Malaysia. The Worker determines the year using Asia/Kuala_Lumpur.

Deploy with Wrangler from the project root:
  npm install
  npx wrangler deploy

Or connect this repository to Cloudflare Workers Builds and use:
  npx wrangler deploy

Do not use Cloudflare's direct static-asset uploader for this Worker project. Keep .assetsignore in the repository root so node_modules, .git and .wrangler are excluded from static assets.

The Worker serves static files from ./public and the server-side IANSEO proxy at /api/ianseo.
To test the current-year source endpoint after deployment, open:
  https://mssd-memanah-kuantan.sayedbenyahya.workers.dev/api/ianseo?year=2026

Replace 2026 with the current calendar year when testing in a later year. A successful response is IANSEO HTML; a JSON error means the Worker is live but IANSEO upstream was blocked or unavailable at that time.
