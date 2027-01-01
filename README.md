# MedRank AI — Marketing Website

**Live:** https://medrank-ai.deed.page/ (GitHub Pages backup: https://bikere911-debug.github.io/medrank-website/)

Static marketing site for **MedRank AI** — the self-hosted healthcare hiring OS: sourcing, adaptive CV parsing, ATS scoring, a voice-only adaptive AI interview (English + Arabic/RTL), structured voice profiles, Gulf licensing/DataFlow/localisation fields, CRM, client portal and candidate portal — with post-quantum-ready security (ML-KEM/ML-DSA hybrid or Ed25519/AES fallback), hardware anti-clone licensing and Glimmer watermarking.

- Pure HTML/CSS/JS — no build step, no external fonts, no trackers.
- Deploy to any static host (GitHub Pages, Cloudflare Pages, Netlify).
- Local preview: `python -m http.server 8080`
- **Grounded AI search (`#ask`):** `assets/js/search.js` + auto-generated `assets/js/search-index.js` / `assets/data/search-index.json` answer questions from this site's content and link to the right section; shareable via `?q=`. Optional external endpoint via `aiSearchEndpoint` in `assets/js/config.js`.
- **AI/search SEO files:** `llms.txt`, `llms-full.txt`, `robots.txt` (AI crawlers allowed), `sitemap.xml`, JSON-LD schema in `index.html` / `privacy.html` / `ownership.html`, and the IndexNow key file. These are regenerated from the HTML by the internal `website_ops/auto_seo.py` on every deploy.
- **Intellectual property:** `ownership.html` (IP & ownership notice), `LICENSE.txt` (proprietary licence), copyright metadata/footer notices, JSON-LD `license`/`copyrightNotice`, and Glimmer watermark canary `GLIM-52-6656-2026`. © 2026–2027 MedRank AI. All rights reserved. No copying, resale, reverse engineering or competing use without written permission.
- **SEO guides:** `guides/` contains four in-depth guides (AI ATS UK, screening cost math, NHS agency spend/agency operations, explainable candidate scoring) linked from the home page and included in sitemap, llms files and grounded AI search.

## Editing
- **Links & contact:** edit `assets/js/config.js` (email, Cal.com/Tally URL, optional form POST endpoint).
- **Copy / pricing / FAQ:** edit `index.html`.
- **Styling:** `assets/css/styles.css`.
- **Media:** `assets/video/film.mp4` (5:11 product film), voice-only interview clips, screenshots in `assets/img/shots/`.

## Security & anti-clone
All pages carry the Glimmer watermark canary `GLIM-52-6656-2026` (`meta` + `assets/js/watermark.js` anti-frame check), a post-quantum + anti-clone section, and film/clip metadata. Claims are honest: ML-KEM Kyber-1024 + ML-DSA Dilithium3 when liboqs is available, Ed25519 + AES-256 fallback otherwise; AES-256 at rest, hardware-fingerprint anti-clone licence.

## Privacy
Candidate interview data is recorded/transcribed only for the job application, is not used to train AI models, and a human recruiter reviews before decisions. See `privacy.html`.
