# Project memory

## Product intent & audience

- Project: Avalon AI — redesign of `avalonai-web3.vercel.app` as a landing page for a Web3 security product, framed as a decentralized AI security network.
- Core narrative: scanning transactions for potential hacks with ALLOW/HOLD/BLOCK decisioning, security layering, technical discussions — audience is Web3 teams and security-conscious buyers.
- Key stats shown: "$25 billion stolen in crypto hacks since 2020"; "2026 Crypto Hack Losses Top Revenue for First Time" (replaced H1 2025 wallet stat).

## Brand personality & voice

- Medieval-inspired but modern and restrained: white and silver aesthetic, shield/artifact imagery, editorial tone.
- Copy is direct and punchy: "Protect your assets from Hacks", "A valid signature is not always legitimate.", "Scan transactions for potential hacks.", "No Refunds — Hacks are usually irreversible" (replacing the irreversibility framing).
- Minimal motion that supports content rather than decorating.

## Visual design & UX direction

- Palette: white/silver dominant, light theme, cool grays and metallic accents, high-contrast text.
- Typography: editorial feel with refined display headings.
- Layout rules: hero shield image is small, right-aligned, and scales down with the page; castle image must never sit alone in an image-only section — shrink alongside text or remove. On mobile, decorative artwork is removed entirely. Content should reflow without dropping to new sections when space shrinks.
- Section heading uses "Avalon AI" (not "Decentralized AI security network"); the "Decision layer" section is labeled "An extra security layer".
- Interactions: subtle transitions, hover states, mobile navigation drawer.

## Decisions, constraints & rationale

- Framework: Vite + React, Tailwind, lucide-react icons, `@/` path alias (see `.bolt/prompt` for global instructions).
- No extra UI/theme/icon packages installed.
- All CTAs (brief request, conversation) now link directly to GitHub Discussions (`github.com/thelennyjohnson/avalon-ai/discussions`); all email/form/modals were removed — no forms in the current design.
- Artwork was made responsive/removable to avoid empty white-space sections on small viewports.

## Open questions & assumptions

- Page copy is largely illustrative; client may supply real data/roadmap content later.
- PDF reference details were inferred (medieval style, silver artifacts) — actual PDF content not stored here.
- No backend exists; external links to GitHub Discussions replace form handling.