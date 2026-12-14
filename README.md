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

Use Node 22, run `npm run render`, review and stage the generated index, then run `npm run build` and `node scripts/check.mjs`. Fetch the release branch with `git fetch origin` and run `BASE_SHA=$(git rev-parse --verify origin/last-published) node scripts/check.mjs`. Only stage intended public files. Check unpublished material before pushing, including images not displayed on the website.

For interaction tests install Playwright 1.56.1 in a temporary directory and run `NODE_PATH=<temporary-directory>/node_modules node scripts/browser.cjs` with Chrome installed or CHROME_BIN pointing to Chromium. Both phone and desktop tests run offline against dist. GitHub Actions repeats these checks on pushes and pull requests. A failing check stops publication and leaves the previous version live. To remove a work on purpose, see Work links in AGENTS.md.

## Recovery

Use `git revert <bad-commit>` from an up-to-date main branch, rebuild and verify the resulting index, then push the revert. Never force-push. Check the homepage, an existing work URL, Back from the gallery and the login entrance on sidzhang.com. Keep CNAME and the domain settings intact. Contact the owner before intentionally retiring a link.

## Release baseline

The `last-published` branch tracks the code last deployed by Pages. Every release, including a manual one, checks links against that branch. A failed check leaves it unchanged. If a work disappears by mistake, the next push must restore it or record a deliberate removal in `src/retired-links.json`. A stale retry stops before deployment. Run all checks again on the latest main commit.

Keep this branch in any repository migration. A missing baseline stops the workflow. If the post-deployment marker update fails, pause releases and verify the commit actually deployed in Pages against the successful deployment step in Actions. Restore the branch to that verified commit before continuing. For a new installation seed it from the last known good release. Never advance it to an unverified main commit or force-push over divergent history.
