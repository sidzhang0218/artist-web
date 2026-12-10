# Sid Zhang public portfolio

GitHub Pages publishes the repository root to https://sidzhang.com/.

## Local editing

- `src/works.json`: public artwork titles, years, media, dimensions, photos and video links.
- `src/index.template.html`: page structure.
- `style.css`: typography and layout.
- `main.js`: carousel and touch gestures.
- `archive/index.html`: private archive entrance (not the actual private archive).
- Run `npm run render` to regenerate `index.html`. Run `npm run dev` to preview, or `npm run build` for dist.
- Commit source changes and regenerated index to main; the existing Pages deployment publishes them.

Do not commit private archive files, runtime data, or passwords here. Full offline preview can use the companion private workspace.
