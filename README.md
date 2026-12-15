# Edward Mercado — digital résumé

Single-page portfolio and résumé for **Edward Mercado** (`0xwaya`), founder of [WayaLabs](https://wayalabs.com). Live at [emresume.vercel.app](https://emresume.vercel.app).

This repository is not the studio site. The studio lives at [wayalabs.com](https://wayalabs.com) ([wayalabs/wayalabs](https://github.com/wayalabs/wayalabs)).

## What the page shows

Hero, then AI agents, orchestration, and delivery. Selected work leads with AI Factory. Urban Stone Collective is one tech-build card (lead system and automation, case study on wayalabs.com). Also GitHub highlights, experience, stack, credentials (certificates, POAPs minted on Gnosis, Sololearn, freeCodeCamp), and contact. `/play` is a small chat assistant that answers questions about the portfolio.

Public repos that moved to the `wayalabs` org are linked there. `urbanstone`, `wayatours` and `stone-estimator` are private and are not linked as browsable source.

Work is labelled honestly: **Live** (running client or studio sites), **Research** (agents and orchestration, not a client offer), **Template** and **Earlier work**. No invented metrics.

## Stack

Vite 6, React 18, Tailwind CSS 3, Framer Motion, React Router, `react-icons` (named imports), self-hosted Inter. Main JS bundle is about 45 KB gzipped; the chat page is lazy-loaded.

## Layout

| Path | Purpose |
|---|---|
| `src/data/profile.js` | Single source of truth for the site and the PDF. Pure data, runs under plain Node. |
| `src/data/assets.js` | Maps content keys to bundled images. |
| `src/sections/`, `src/components/`, `src/pages/` | UI. |
| `src/assets/` | Portrait, logos, project thumbnails (`shots/`), certificate and POAP images (`certificates/`), GitHub stat cards. |
| `api/chat.js` | Vercel function that answers from the portfolio notes and, when `GROQ_API_KEY` is set, calls Groq. The key never reaches the browser. |
| `scripts/build-resume.mjs` | Builds the one-page PDF. |
| `docs/REVIEW_AND_PLAN.md` | Review findings, what changed, open items. |

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run lint
npm run build
```

## Update the résumé PDF

Edit `src/data/profile.js`, then:

```bash
npm run resume:pdf   # needs Google Chrome; set CHROME_BIN to override the path
```

This rewrites `public/Edward-Mercado-Resume.pdf` (one Letter page, clickable links). The site's "Résumé" buttons point at that file.

## Environment

| Variable | Where | Purpose |
|---|---|---|
| `GROQ_API_KEY` | Vercel project env, Production (and Preview if preview chats should use the model) | Server-side only. `api/chat.js` reads `process.env.GROQ_API_KEY`. Never prefix it with `VITE_` or any other name that Vite inlines into the browser bundle. |
| `GROQ_MODEL` | Optional, same Vercel env | Overrides the Groq model. The default is `openai/gpt-oss-120b`. |

Without `GROQ_API_KEY`, `/api/chat` still answers from the portfolio notes. With the key set, those notes are the system prompt for Groq. Do not set a model key in `.env` files that Vite loads (`VITE_*`).

## License

MIT. See [LICENSE](LICENSE).
