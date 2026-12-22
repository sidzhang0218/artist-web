# sidzhang.com — guide for AI assistants

Public portfolio of the artist Sid Zhang. GitHub `main` is the source of truth: every push to main is checked and then published automatically (`.github/workflows/check.yml` → GitHub Pages). Only `dist/` (built by `scripts/build.mjs`) goes live. The private Archive is a separate private repository, `sidzhang0218/artist-archive`.

## Keep it simple
- This is a personal artist website. Keep everyday changes quick: edit, commit, push. GitHub makes the page and the web copies of images, then runs the checks; don't repeat them by hand or wait for the deploy unless the owner asks.
- Be strict only about what can't be undone: this repository is public (every file, linked or not), so never put private Archive works, passwords or personal data here.
- Don't add new checks, workflows, branches or processes unless the owner asks. A content mistake is fixed by another push or `git revert`.
- Keep the existing design, artwork data and features. Change only what was asked.

## Common tasks
- **Add a work:** put the image in `assets/artworks/`, add an entry to `src/works.json` (`category` painting / sculpture / videophotography, `slug`, `title`, `year`, `image`, `details`; a video has `youtubeId` instead of `image`), commit, push. A work that is in the Archive is easier to add with the Archive's Edit box "On sidzhang.com", which also removes it.
- **Several photos of one work:** `image` is the first photo (grid, boxes); list the others in order as `"more": ["./assets/artworks/<name>-2.jpg", …]`. The single view shows a row of small photos under the image that picks the photo shown; the arrows still go to the next work. For a work with `archiveId` the Archive sets these.
- **Edit a title or details:** change `src/works.json`, push. A work with `archiveId` takes its title, year and details from the private Archive: change them there, in Edit (a direct change here is replaced within the hour).
- **Reorder:** the order on the site is the order in `src/works.json`.
- **Remove a work:** delete its entry and its image files (if no other work uses them), push.
- **Change the home image:** `src/home.json` (image in `assets/home/`). On phones it sits a little above the middle of the space under the header (2 parts above, 3 below).

## Files
- `src/works.json` artwork data (`archiveId` links a work to the Archive; keep it); `src/index.template.html` page shell. `index.html` and the web copies in `assets/artworks/web/` are generated (not tracked): GitHub runs `scripts/make-webp.py` (web copies, sizes; it keeps earlier copies in its cache and redoes only originals whose content changed) and `npm run build` on every publish, so replacing an image file is enough. To preview locally: `python3 scripts/make-webp.py` (needs Pillow), then `npm run dev`.
- `main.js` browsing, grid, touch and links; `style.css` layout; `archive/index.html` the Archive password page (it shows the private Archive in a frame; keep the form and the `#work/<id>` link handling).
- `scripts/check.mjs` and `scripts/browser.cjs` are the automatic checks; `npm run build` makes `dist/`.

## Design decisions (keep unless asked)
- Links: `#painting/to-bonnard` opens a work, `#painting/grid` the grid, `#painting` the category. A `slug` is lowercase letters, digits and hyphens, unique in its category, never `grid`; keep it when renaming so shared links still work. A link to a removed work opens the first work of its category.
- Header: on computers the category links (Painting, Sculpture, Video/Photography, Archive) sit in a row at the top right. On phones they sit behind three lines at the top right: a tap slides them in from the right one after another, as a right-aligned column on a white panel, and turns the lines into a cross; choosing a link, Escape or a tap elsewhere closes it. The grid icon stays beside the lines. The Archive password page (`archive/index.html`) has the same header with its own copy of these styles: change both together.
- Under each artwork, a row of small grey boxes (one per work, in its proportions from `assets/artworks/web/sizes.json`; the current one dark) is the navigation. Browsing wraps around (after the last work comes the first).
- The grid toggle (stroke 1.5) sits in the menu after Archive with a thin divider; on phones it is at the top right, level with the name; hidden on the home page. The grid stays on across categories until toggled off. Grid sizes match the Archive: 3 columns with image height clamp(150px,19.74vw,320px) on desktop, 1 column on phones. Videos show a 16:9 cover with a round play button. Captions show on hover (desktop) or while a finger rests on the work (touch); a tap opens it. Back from a work returns to the same place in the grid.
- On desktop a work fits one screen with the footer visible.
- Search: `robots.txt`, `sitemap.xml`, the canonical link and JSON-LD in the template; `archive/index.html` is noindex. Don't add personal contact details to structured data.

## If something goes wrong
- A red X in **Actions → Check and publish** means nothing was published and the previous version is still live. Fix and push again.
- To undo a change: `git revert <commit>`, push. Never force-push. Keep `CNAME` and the Pages domain settings.
