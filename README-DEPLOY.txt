WEBSITE MSSD KUANTAN — CLOUDFLARE WORKER PROJECT (SERVER-SIDE IANSEO)

This is a complete Cloudflare Workers project, not a static-assets-only upload.

Project structure:
- src/index.js : Worker API handler
- public/      : existing website files and assets
- wrangler.toml: Cloudflare Worker + Static Assets configuration

What it does:
- Serves the existing MSSD website from public/ through the ASSETS binding.
- Handles GET/HEAD /api/ianseo?year=YYYY in the Worker itself.
- Fetches the official IANSEO Malaysia list (countryid=MAS) server-side.
- Caches a fresh response for 15 minutes and keeps a stale fallback for up to 24 hours.
- The homepage's three notice cards continue to show up to four events per category.

IMPORTANT DEPLOYMENT NOTE
Do NOT use Cloudflare's “Upload static files” screen. That screen only deploys HTML/CSS/JS assets and will not activate src/index.js.
This project must be deployed as a Worker with Static Assets using Wrangler (npx wrangler deploy) or a Cloudflare Git-connected build that runs that deploy command. The existing Worker name is retained so the deploy updates mssd-memanah-kuantan rather than creating a differently named site.

After a successful deployment, test this endpoint on the existing site:
https://mssd-memanah-kuantan.sayedbenyahya.workers.dev/api/ianseo?year=2026
A successful result is HTML from IANSEO and includes the response header X-MSSD-Ianseo-Source: ianseo.net. If IANSEO blocks or changes its page, the endpoint returns a clear JSON error; the homepage will show its failure message rather than remaining stuck on loading.

The project has not been deployed to the user's Cloudflare account from this workspace.
