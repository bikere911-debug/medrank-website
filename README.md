# MedRank AI — Marketing Website

Static marketing site for **MedRank AI** — the self-hosted healthcare hiring OS: sourcing, adaptive CV parsing, ATS scoring, a voice-only adaptive AI interview, structured voice profiles, CRM, client portal and candidate portal.

- Pure HTML/CSS/JS — no build step, no external fonts, no trackers.
- Deploy to any static host (GitHub Pages, Cloudflare Pages, Netlify).
- Local preview: `python -m http.server 8080`

## Editing
- **Links & contact:** edit `assets/js/config.js` (email, Cal.com/Tally URL, optional form POST endpoint).
- **Copy / pricing / FAQ:** edit `index.html`.
- **Styling:** `assets/css/styles.css`.
- **Media:** `assets/video/film.mp4` (5:11 product film), voice-only interview clips, screenshots in `assets/img/shots/`.

## Privacy
Candidate interview data is recorded/transcribed only for the job application, is not used to train AI models, and a human recruiter reviews before decisions. See `privacy.html`.
