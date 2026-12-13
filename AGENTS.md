# Maintaining sidzhang.com

## Project map

- GitHub Pages serves this static portfolio from the repository root. `CNAME` binds sidzhang.com. Edit source files, not generated `dist/`.
- `src/works.json` is the public artwork metadata; `src/index.template.html` is the page shell. Run `npm run render` to regenerate the tracked `index.html` for GitHub Pages. Never edit generated slides directly. `main.js` handles category changes, carousel position, keyboard and touch controls. Without a category hash (`#painting`, `#sculpture`, `#videophotography`) the page shows the home image (`body.is-home`) set in `src/home.json` (image file in `assets/home/`, also covered by `scripts/make-webp.py`) and loads no catalogue artwork. `style.css` defines the responsive layout and typography.
- `assets/artworks/` holds public portfolio images. After adding or replacing an artwork image, run `python3 scripts/make-webp.py` (Pillow) to create its responsive WebP copies and `assets/artworks/web/manifest.json`; `npm run render` turns them into `srcset` with the original as fallback. `assets/fonts/` holds the Open Sans files and license; the site uses the Latin-subset `.woff2` files.
- The public **Archive** link opens `/archive/` as a full page (no dialog). After the password it shows the archive (Painting / Sculpture / Video/Photography) full screen. `archive/index.html` submits the password to a separately deployed server and displays the returned gallery on sidzhang.com. The separate archive server (private repository `sidzhang0218/artist-archive`, a Cloudflare Worker at https://sidzhang-archive.sidzhang.workers.dev/ that deploys on push to its main branch) owns password validation, year grouping, gallery markup, and the administrator-only Edit feature. A D1 database stores each year's saved artwork IDs, edited titles, media and dimensions, and revision. Preserve metadata overrides when changing source artwork details. All gallery viewers receive the saved order, with new artworks appended within their year. Preserve existing artwork IDs (including when replacing images) and the database binding and migrations when editing or deploying the archive. Keep secrets and unpublished works out of this public repository.
- `package.json` defines development and build commands. `scripts/build.mjs` generates the public index, then copies selected files and referenced assets, including the archive entry. Check its copy list when a change needs a new file in build output.

## Working rules

- Start here. Reuse established context and inspect only the files and sections needed for the request. Check branch and working-tree state before editing. Preserve local drafts when working against the published branch.
- Patch existing code in place. Preserve unrelated artwork, titles, dimensions, ordering, image proportions, layout, and interactions. Match the existing white background, typography, and spacing. The archive uses three columns on desktop and centered caption overlays and a full-image viewer.
- Reuse existing styles and behavior. Keep artwork metadata separate from rendering where appropriate. Avoid unrelated refactors, duplicate CSS, hardcoded secrets, and new dependencies without a concrete need.
- Preserve responsive layouts, keyboard access, meaningful image descriptions, and image-loading performance. Review access controls when changing archive behavior.
- Verify the affected path once with the smallest reliable check. Use a browser for visual or interaction changes and a live check when deployment or production behavior is in scope. Documentation-only changes need no build.
- Keep updates brief. Report changed files, what was verified, and relevant limitations. Revise this guide when architecture, conventions, or workflow materially changes.

## Token-efficient development

- Work on the smallest relevant source file. Do not read all images, generated HTML, or dist unless diagnosing build output. For changes to metadata, start with src/works.json.
- Use npm run render before committing public source changes; verify npm run build. Commit both sources and the generated index when applicable.
- Private Archive source and image assets are managed separately. Never copy them into the public repository.
- Under each artwork, a row of small grey boxes (one per work, each in that artwork's proportions from `assets/artworks/web/sizes.json`, written by `scripts/make-webp.py`; the current one dark and centred) is the navigation; there are no thumbnails. One toggle icon (stroke 1.5) in the menu after Archive, separated by a thin line (on phones: header top-right, level with the name; hidden on the home page), switches between one work at a time and a grid of the category (`body.grid-mode`); choosing a work in the grid opens it. The chosen view stays when switching categories (grid stays grid) until the toggle is clicked again. The grid uses the Archive's sizes (3 columns over the page width with image height clamp(150px,19.74vw,320px) on desktop; 1 column on phones). Video grid items match the Archive: 16:9 YouTube hqdefault cover at full column width with a round play button that fades on hover/press. Grid captions follow the Archive: on desktop they appear over the faded, blurred image on hover; on touch screens they appear while a finger rests on the artwork and hide on release, and a tap opens the work (same code as the Archive). On desktop the image height follows the window so the footer (email, copyright) is visible without scrolling.

## Search engines
- `robots.txt` and `sitemap.xml` sit at the repo root (GitHub Pages serves them; `build.mjs` copies them to dist).
- `src/index.template.html` holds the canonical link and a schema.org Person/WebSite JSON-LD block describing Sid Zhang as an artist. Keep it in step if the name or description changes.
- `archive/index.html` is `noindex` (it is only the password page).

## Phone menu
- On phones the header menu is one row at 14px that scrolls sideways to the screen edge with a fade on the right; `showCurrentMenuItem()` in `main.js` scrolls the current category into view. The divider and grid toggle sit beside the nav inside `.header-menu` (not inside the nav), so the scrolling nav never clips the toggle.

## Browsing loops
- In single-work view, browsing wraps around within a category: after the last work comes the first, and before the first comes the last (swipe, arrow keys and side click zones). See `move()` and `loopNeighbor()` in `main.js`. Side zones hide only when a category has a single work.

## Work links
- Every entry in `src/works.json` needs a `slug`: lowercase letters, digits and single hyphens (e.g. `to-bonnard`), unique within its category, and never `grid`. `npm run render` stops with "Invalid or duplicate work link" if one is missing or repeated. Keep a slug unchanged when renaming a work or replacing its image, so shared links keep working.
- Addresses: `#painting/to-bonnard` opens that work; `#painting/grid` opens the grid; plain `#painting` (older links) keeps the current view. `main.js` keeps the address in step while browsing (`history.replaceState`, no extra Back steps). Opening a work from the grid adds one history entry, so Back returns to the grid at the same scroll position.
- The private Archive has its own links: `https://sidzhang.com/archive/#work/<id>` (the work's 32-hex `id` in the archive repository) opens that work right after the password.
