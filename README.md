# Sid Zhang public portfolio

Every push to main is checked by GitHub Actions (**Check and publish**). Only if all checks pass is `dist/` published to https://sidzhang.com/ with GitHub Pages (Settings → Pages → Source: GitHub Actions).

## Local editing

- `src/works.json`: public artwork titles, years, media, dimensions, photos and video links.
- `src/index.template.html`: page structure.
- `style.css`: typography and layout.
- `main.js`: carousel and touch gestures.
- `archive/index.html`: private archive entrance (not the actual private archive).
- Run `npm run render` to regenerate `index.html`. Run `npm run dev` to preview, or `npm run build` for dist.
- Commit source changes and regenerated index to main; the Check and publish workflow publishes them after its checks pass.

Do not commit private archive files, runtime data, or passwords here. Full offline preview can use the companion private workspace.

## Before publishing

Use Node 22, run `npm run render`, review and stage the generated index, then run `npm run build` and `node scripts/check.mjs`. Verify the commit against the previous main commit using `BASE_SHA=<previous-commit> node scripts/check.mjs`. Only stage intended public files. Check unpublished material before pushing, including images not displayed on the website.

For interaction tests install Playwright 1.56.1 in a temporary directory and run `NODE_PATH=<temporary-directory>/node_modules node scripts/browser.cjs` with Chrome installed or CHROME_BIN pointing to Chromium. Both phone and desktop tests run offline against dist. GitHub Actions repeats these checks on pushes and pull requests. A failing check stops publication and leaves the previous version live. To remove a work on purpose, see Work links in AGENTS.md.

## Recovery

Use `git revert <bad-commit>` from an up-to-date main branch, rebuild and verify the resulting index, then push the revert. Never force-push. Check the homepage, an existing work URL, Back from the gallery and the login entrance on sidzhang.com. Keep CNAME and the domain settings intact. Contact the owner before intentionally retiring a link.
