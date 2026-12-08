# Deploying hrt short links

The short-link creator uses a Cloudflare Worker and D1 database. The static site and API need to be deployed together so that `/api/*` and `/g/*` reach the Worker.

## One-time setup

1. Install Node.js on your computer.
2. From the repository folder, run:

   ```powershell
   npx wrangler login
   npx wrangler d1 create hrt-links
   ```

3. Copy the database ID printed by Wrangler into `wrangler.jsonc`, replacing `REPLACE_WITH_D1_DATABASE_ID`.
4. Create the table:

   ```powershell
   npx wrangler d1 migrations apply hrt-links --remote
   ```

5. Deploy the site and Worker:

   ```powershell
   npx wrangler deploy
   ```

## Domain

The first deployment will provide a `workers.dev` address for testing. Share links now use the main site domain at `/stream/:slug`, so no separate `stream.` subdomain is needed. Do not change the domain's nameservers until confirming that the DNS zone can be managed in your Cloudflare account and that any existing records have been copied.

## API

- `GET /api/availability?slug=...` checks a custom slug.
- `POST /api/links` creates a random short code or a custom slug.
- `GET /api/links/:slug` resolves a saved link.
- `/stream/:slug` serves the share page on the main site domain. Legacy `/g/:slug` links continue to work.

Short codes are five characters. Custom slugs are 3–40 lowercase letters, numbers and hyphen-separated words. Slugs are unique and case-insensitive.
