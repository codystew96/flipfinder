# CLAUDE.md

## Project overview

FlipFinder is a resale profit-finding web app. Users search eBay for underpriced listings, get AI-powered deal scores via Claude, and track bought/sold items with profit calculations. Four tabs: Scan (eBay search), Score (AI deal grading), Saved (deal tracker with profit math), Setup (diagnostics).

## Tech stack

- **Framework**: Next.js 14.2.5 (Pages Router)
- **UI**: React 18.3.1, single-page app in `pages/index.js`
- **Styling**: CSS-in-JS via `<style jsx global>` (no CSS framework)
- **State**: React hooks + localStorage (no Redux/Context)
- **API routes**: Next.js serverless functions in `pages/api/`
- **Deployment**: Vercel (auto-deploys from GitHub on push)
- **Language**: JavaScript (no TypeScript)

## Directory structure

```
pages/
  index.js          — Entire UI: all 4 tabs, state management, 785 lines
  api/
    ebay.js         — eBay Browse API search with OAuth token caching
    score.js        — Claude API integration for deal scoring
    health.js       — Setup diagnostics (tests all API keys)
    scan.js         — Legacy Craigslist scanner (unused, superseded by ebay.js)
flipfinder-v2/     — Copy of files used for GitHub upload instructions (not the deploy source)
package.json
next.config.js     — reactStrictMode only
README.md          — End-user setup instructions for Vercel deployment
```

The root `pages/` directory is the active codebase. `flipfinder-v2/` is a duplicate provided for upload convenience and should not be treated as the source of truth.

## Commands

```bash
npm run dev       # Start dev server (localhost:3000)
npm run build     # Production build
npm run start     # Start production server
```

No test runner, linter, or formatter is configured.

## Environment variables

Set in Vercel (not committed to repo). Required for full functionality:

| Variable | Purpose | Format |
|---|---|---|
| `ANTHROPIC_API_KEY` | Claude API for deal scoring | Starts with `sk-ant-` |
| `EBAY_CLIENT_ID` | eBay Browse API (App ID) | From developer.ebay.com production keyset |
| `EBAY_CLIENT_SECRET` | eBay Browse API (Cert ID) | From developer.ebay.com production keyset |

Score tab works with just `ANTHROPIC_API_KEY`. Scan tab requires all three.

## Architecture

### Data flow

```
User → React state → fetch(/api/*) → External API → JSON → React state → Render
```

### API route conventions

- All endpoints return `{ ok: boolean, ... }` shape
- Errors return status 200 with `{ ok: false, error: "plain English explanation" }` — this is intentional for better UX
- Error messages are written for non-technical users with specific fix instructions
- POST for mutations (`/api/score`), GET for queries (`/api/ebay`, `/api/health`)

### Client-side persistence

localStorage keys:
- `ff_saved` — Array of saved deal objects
- `ff_query` — Last search query
- `ff_max` — Last max price setting

### External APIs

1. **Anthropic Messages API** (`https://api.anthropic.com/v1/messages`) — model: `claude-sonnet-4-6`, max_tokens: 600. Returns JSON with grade (A-F), verdict (BUY/MAYBE/PASS), resale range, max offer, reasoning.
2. **eBay Browse API** (`https://api.ebay.com/buy/browse/v1/item_summary/search`) — searches newest listings with price filter. OAuth token cached server-side, refreshed 5 minutes before expiry.

## Code conventions

- **Functions/variables**: camelCase (`runScan`, `scoreText`, `maxPrice`)
- **Components**: PascalCase (`Home`)
- **No component splitting** — all UI lives in one `Home()` component in `pages/index.js`
- **Inline styles** via styled-jsx `<style jsx global>`, not CSS modules or external stylesheets
- **No comments** unless explaining the "why" of non-obvious behavior
- **Input validation**: Truncate user input at boundaries (query: 120 chars, score text: 2000 chars)

### Design system

- Dark theme: background `#14181D`, text `#EDF1F5`, muted `#8A97A6`
- Accent: orange `#FF7A1A`
- Card/surface: `#1D232B` with `#2C3640` borders
- Grade colors: A=`#3DD68C`, B=`#9BE05A`, C=`#FFC857`, D=`#FF9447`, F=`#FF5D5D`
- Verdict colors: BUY=green, MAYBE=amber, PASS=red
- Max container width: 680px, border-radius: 9-10px

## Key patterns to preserve

- Error messages must be plain English with actionable fix instructions — never expose raw API errors or stack traces
- The `/api/health` endpoint runs sequential checks and returns an array of `{ name, ok, message }` — each check provides specific remediation steps
- eBay token caching in `ebay.js` uses a module-level `tokenCache` variable — this works because Vercel keeps serverless instances warm
- All API routes handle missing environment variables gracefully with setup instructions pointing to the Setup tab
- The app works partially (Score only) without eBay keys — this is by design

## Deployment notes

- Vercel auto-deploys on GitHub push (no CI/CD config needed)
- Environment variable changes require a manual redeploy in Vercel
- No `.env` file in repo — all secrets managed in Vercel dashboard
- Root directory config in Vercel should point to the repo root (not `flipfinder-v2/`)
