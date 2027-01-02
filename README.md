# Application Hub — Alec Mazo

Formal interactive dashboard for every application under [alecmazo](https://github.com/alecmazo).

**Live:** https://alecmazo.github.io/application-hub/

## What it does

- Lists all of your apps in one place (curated catalog + any new public repos discovered from GitHub)
- **Launch** opens the live deploy (Turf Pad Builder on Pages, DGA portfolio, etc.)
- **Details** panel shows language, last push, visibility, tags, and **recent commits** from the GitHub API
- **Sync GitHub** + automatic refresh every 5 minutes so metadata tracks the latest code activity without redeploying the hub
- New public repositories appear automatically on the next sync

## Live updates explained

| What changes | How the hub stays current |
| --- | --- |
| Repo description, last push, language | Live GitHub REST API on every load / sync |
| Recent commits | Fetched when you select an app |
| New public repo under `alecmazo` | Appears on next sync (no hub code change) |
| Launch URL of an app you ship | Curated in `src/lib/catalog.ts` (or inferred from GitHub Pages / homepage) |
| Hub UI itself | Push to `main` → rebuild SPA → update `gh-pages` |

Launching an app always hits its **deployed** URL (Pages / Vercel / portfolio), so you run the latest shipped build of that application.

## Apps currently wired

| App | Launch |
| --- | --- |
| **Edyta Śliwińska** (`sliwinska`) | https://edytasliwinska.com |
| **Stem Spark** | https://alecmazo.github.io/stem-spark/ |
| **Turf Pad Builder** | https://alecmazo.github.io/turf-pad-builder/ |
| **Soccer Rankings** | https://alecmazo.github.io/application-hub/soccer-rankings (Matchday Cards default; CA Tables for MLS NEXT Homegrown/Academy + ECNL/ECNL-RL California conferences; display Pos = Pts then GD then GF then name — source place is not used for order; opening the page live-loads the default ECNL and MLS NEXT California tables for the current age; Refresh re-fetches only the open table from AthleteOne or League Viewer and updates that standings list; click a side for that conference’s games only; Marin FC 2013/14 ECNL highlighted only — not Blue 2014/15; unofficial composite among seeded teams) |
| **MarinFC-reports** | https://alecmazo.github.io/application-hub/MarinFC-reports/ (dashboard of standalone coaching reports; add one by dropping a folder plus a `reports.json` entry — see `public/MarinFC-reports/README.md`) |
| **Mazo Family History** | https://alecmazo.github.io/application-hub/family-tree/ (static family-history site; biographies can be added later in `public/family-tree/data.json`) |
| **San Rafael Home** | https://alecmazo.github.io/application-hub/home/ (house dashboard: Flume water, PG&E energy, Nest climate, Govee lights, open issues; snapshot in `public/home/data.json`) |
| **Muscle Map** | https://alecmazo.github.io/application-hub/workouts/ (gym companion: exercise search, body map, workout logger, coverage; public-domain Free Exercise DB) |
| **Soccer Capture** | https://alecmazo.github.io/soccer-capture/ |
| **Soccer Activate** | https://soccer-activate.vercel.app |
| **DGA Capital Research** | https://portfolio.dgacapital.com |
| **DGA Capital Backend** | https://dga-backend.vercel.app |
| **Soccer Analyzer** | Local / private — ingest `raw/` L/R from Soccer Capture |

## Develop

```bash
npm install
npm run dev          # 0.0.0.0:8080
npm run build:spa    # static site → dist-spa/  (base: /application-hub/)
npm run build        # production / Vercel SSR build
```

### Redeploy static Pages

Push to `main` runs `.github/workflows/deploy-pages.yml` (`npm run build:spa` → GitHub Pages). The Soccer Rankings deep route is copied to `dist-spa/soccer-rankings/index.html` so `https://alecmazo.github.io/application-hub/soccer-rankings` works without a rewrite. Static folders under `public/` (including `public/MarinFC-reports/`, `public/midterms-2026/`, `public/family-tree/`, `public/workouts/`, and `public/home/`) are copied through as their own pages.

```bash
npm run build:spa
# or wait for the Pages workflow after merging to main
```

## Catalog

Edit [`src/lib/catalog.ts`](src/lib/catalog.ts) to set titles, launch URLs, tags, and surfaces for known apps. Live GitHub fields overlay the catalog on each sync.

## Stack

React 19 · TypeScript · Vite · Tailwind v4 · TanStack Start · GitHub REST API
