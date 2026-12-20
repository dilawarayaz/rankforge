# RankForge — PageRank & Random Surfer Lab

**Live demo:** https://rankforge-dilawars-projects-825d5766.vercel.app/

See how search engines rank the web. A page is important if important pages link to it — RankForge makes that idea something you can play with.

## Features
- **Editable link graph** — click two nodes to add/remove a link, add your own pages (up to 10), delete pages; node size shows current PageRank live
- **Animated power iterations** — step or animate PageRank until it converges, with the change-per-step and a convergence sparkline
- **Damping factor slider** — from 0.05 to 0.99 (Google's classic value is 0.85); see how teleporting stops rank getting trapped
- **Random surfer race** — release a surfer for 1,000 / 10,000 / 100,000 steps and compare where they spend their time against the exact PageRank
- **4 presets** — mini web, social followers, research citations, and the infamous link trap / dead end
- **Ranking report** — in-link counts, rank bars, one-click copy
- Correct handling of dangling nodes (dead ends distribute rank evenly, as in the original algorithm)

## Tech stack
- Next.js 14 (App Router) + React 18
- TypeScript
- Tailwind CSS
- Fully client-side — no API keys, no backend, nothing leaves your browser

## Run locally
```bash
npm install
npm run dev
```
Then open http://localhost:3000

## How PageRank works
Start every page equal. Repeatedly: each page passes its rank, split equally, along its outgoing links — scaled by the damping factor — while the remaining `1 - damping` is spread evenly (the surfer teleporting). Iterate until the numbers stop changing. That fixed point is exactly the long-run fraction of time a random surfer spends on each page, which the surfer simulation in this tool demonstrates.
