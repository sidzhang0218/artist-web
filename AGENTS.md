# Maintaining sidzhang.com

## Project map

- GitHub Pages serves this static portfolio from the repository root. `CNAME` binds sidzhang.com. Edit source files, not generated `dist/`.
- `index.html` contains the public navigation, gallery slides, artwork captions, and image references. `main.js` handles category changes, carousel position, keyboard and touch controls. `style.css` defines the responsive layout and typography.
- `assets/artworks/` holds public portfolio images. `assets/fonts/` holds the local Open Sans files and license.
- The public **Archive** link opens `/archive/`. `archive/index.html` submits the password to a separately deployed server and displays the returned gallery on sidzhang.com. The separate Sites archive server owns password validation, year grouping, gallery markup, and the administrator-only Edit feature. A D1 database stores each year's saved artwork IDs, edited titles, media and dimensions, and revision. Preserve metadata overrides when changing source artwork details. All gallery viewers receive the saved order, with new artworks appended within their year. Preserve existing artwork IDs (including when replacing images) and the database binding and migrations when editing or deploying the archive. Keep secrets and unpublished works out of this public repository.
- `package.json` defines development and build commands. `scripts/build.mjs` copies selected files and referenced assets. Check its copy list when a change needs a new file in build output.

## Working rules

- Start here. Reuse established context and inspect only the files and sections needed for the request. Check branch and working-tree state before editing. Preserve local drafts when working against the published branch.
- Patch existing code in place. Preserve unrelated artwork, titles, dimensions, ordering, image proportions, layout, and interactions. Match the existing white background, typography, and spacing. The archive uses three columns on desktop and centered captions below each painting.
- Reuse existing styles and behavior. Keep artwork metadata separate from rendering where appropriate. Avoid unrelated refactors, duplicate CSS, hardcoded secrets, and new dependencies without a concrete need.
- Preserve responsive layouts, keyboard access, meaningful image descriptions, and image-loading performance. Review access controls when changing archive behavior.
- Verify the affected path once with the smallest reliable check. Use a browser for visual or interaction changes and a live check when deployment or production behavior is in scope. Documentation-only changes need no build.
- Keep updates brief. Report changed files, what was verified, and relevant limitations. Revise this guide when architecture, conventions, or workflow materially changes.
