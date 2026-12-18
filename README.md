# ACBSP Accreditation Management Portal (Next.js + Tailwind)

A Next.js (App Router) and Tailwind CSS v4 version of the static prototype in the parent folder.

## Run it locally

You need Node.js 22 or newer (https://nodejs.org, LTS version).

```
cd nextjs-app
npm install
npm run dev
```

Then open http://localhost:3000.

Demo logins: `admin` / `admin123` (Super Admin) and `college` / `college123` (Institution).

## Build

```
npm run build
```

This writes a static site to `out/`. There is no server code.

## Deploy to Cloudflare (Workers static assets)

The site is static: Cloudflare serves the files in `out/`. No server code runs.

Cloudflare files in this folder:

| File | Purpose |
|---|---|
| `wrangler.toml` | Worker name (`acbsp-portal`) and the `[assets]` folder (`./out`), with a 404 page for unknown addresses |
| `.node-version` | Tells the Cloudflare build to use Node.js 22 |
| `public/_headers` | Security headers on every page, and long-term caching for `/_next/static/*` |
| `next.config.mjs` | `output: 'export'` makes `npm run build` write static files to `out/` |

### Connected to GitHub (current setup)

Repo: `bhuvanmca/acbsp-portal`. In Cloudflare: **Workers & Pages → Create → Workers → Import a repository**, with:

| Setting | Value |
|---|---|
| Project (Worker) name | `acbsp-portal`, which must match `name` in `wrangler.toml` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Root directory | leave empty |

Every push to `main` builds and deploys automatically. The site is served at `acbsp-portal.<your-subdomain>.workers.dev`.

### Deploy from this computer

```
npm install
npx wrangler login      # opens the browser to sign in to Cloudflare, one time only
npm run preview         # optional: test the built site locally, as Cloudflare would serve it
npm run deploy          # builds, then uploads out/ to the acbsp-portal Worker
```

### Custom domain (optional)

In the Worker: **Settings → Domains & Routes → Add → Custom domain**.

## Pages

| Route | File |
|---|---|
| `/` | `app/page.jsx`: splash that redirects to login or the right dashboard |
| `/login` | `app/login/page.jsx` |
| `/admin/dashboard` | `app/admin/dashboard/page.jsx` |
| `/college/dashboard` | `app/college/dashboard/page.jsx` |

## Colors

The brand colors are defined once in `app/globals.css` (`@theme`):

- `navy-900` #071B32 and `navy-700` #0B3552: backgrounds, sidebar, headings
- `teal-700` #0B7A73: buttons with white text and teal text on white
- `teal-500` #10B9AE: decoration only (bars, progress, icons on dark backgrounds). Don't put white text on it, because the contrast is too low
- `cyan-300` #5CE1D5: accents on navy only
- `link` #07709A: links on white

Status badges and stat icons use the shared tones in `components/ui.jsx`.

## Note

Data and login live in the browser (`lib/storage.js`, `lib/auth.js`). This is a demo: there is no real security until a server checks logins.
