# Sid Zhang — public portfolio

The source of https://sidzhang.com/. Every push to `main` is checked by GitHub Actions (**Check and publish**) and, if the checks pass, published with GitHub Pages (Settings → Pages → Source: GitHub Actions).

- `src/works.json`: artworks (titles, years, details, images, video links). `assets/artworks/`: images.
- GitHub makes the web copies (`scripts/make-webp.py`) and the page (`npm run build` → `dist/`, the folder that goes live). `npm run dev` previews locally.
- Guide for AI assistants and maintainers: `AGENTS.md`.

Never commit private Archive files or passwords here: this repository is public.
