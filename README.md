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

## Deploy to Cloudflare Pages

The site is static, so it runs on Cloudflare Pages with no server or Workers code.

Cloudflare files in this folder:

| File | Purpose |
|---|---|
| `wrangler.toml` | Project name (`acbsp-portal`) and output folder (`out`) |
| `.node-version` | Tells the Cloudflare build to use Node.js 22 |
| `public/_headers` | Security headers on every page, and long-term caching for `/_next/static/*` |
| `next.config.mjs` | `output: 'export'` makes `npm run build` write static files to `out/` |

### Option A: connect the GitHub repo (recommended, once the repo exists)

1. In Cloudflare: **Workers & Pages → Create → Pages → Connect to Git**, and choose the repo.
2. Name the project `acbsp-portal` (the same name as in `wrangler.toml`).
3. Build settings:

| Setting | Value |
|---|---|
| Framework preset | Next.js (Static HTML Export) |
| Build command | `npm run build` |
| Build output directory | `out` |
| Root directory | `nextjs-app`, if the repo also contains the old static site |

4. Click **Save and Deploy**. Every push to the main branch then deploys automatically, and every other branch gets its own preview link.

### Option B: deploy from this computer (no GitHub needed)

```
npm install
npx wrangler login      # opens the browser to sign in to Cloudflare, one time only
npm run preview         # optional: test the built site locally, as Cloudflare would serve it
npm run deploy          # builds, then uploads out/ to the acbsp-portal project
```

The first `npm run deploy` creates the project if it doesn't exist yet and prints the `*.pages.dev` link.

### Custom domain (optional)

In the Pages project: **Custom domains → Set up a custom domain**.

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
