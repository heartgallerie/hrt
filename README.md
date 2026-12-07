# hrt

The hrt website is a React single-page app built with Vite. The existing visual styles are retained in the CSS files under `assets/` and `profile.css`.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Vite is configured to listen on all interfaces, so another device on the same network can use the Network URL printed in the terminal.

## Build

```bash
npm run build
npm run preview
```

Vite writes the production site to `dist/`. Cloudflare Worker static assets are configured to use that directory.

## Current test account

- Username: `heartgallerie`
- Password: `admin123`

The account is deliberately hardcoded for this local prototype. Profile text is saved in browser localStorage and uploaded profile images are saved in IndexedDB. This is not suitable for a public production login.

## Notes

- The file-share prototype stores the selected file in the current browser's IndexedDB. It is not a cross-device file-hosting service.
- Spotify short-link creation still uses the Cloudflare Worker and D1 database. It will not work through Vite's development server alone unless the Worker/API is run alongside it.
- The converter currently supports video search and preview. Its audio processing controls are placeholders and do not download files.
- Do not deploy until the D1 database ID in `wrangler.jsonc` has been replaced with the real database ID and the Worker has been tested.
