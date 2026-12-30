# Angel Coronel — Architecture Portfolio

Personal architecture portfolio and independent advisory website. The site is a static project hosted with GitHub Pages, with no build or server-side dependency.

## Structure

- `index.html` — home, selected work, architecture disciplines and advisory offers.
- `advisory/index.html` — bounded engagement descriptions, deliverables and exclusions.
- `contact/index.html` — architecture inquiry with LinkedIn fallback and native inquiry form delivered through Web3Forms (public access key in the HTML).
- `assets/contact.js` — public form link configuration; no credential or private data should be stored here.
- `publications/ac-002/` — approved publication page and original PDF editions.
- `es/` — Spanish version of every page. Any content change must be made in both languages.
- `404.html`, `sitemap.xml`, `robots.txt` — served from the root of https://www.coronelangel.com (the 404 uses absolute paths).

To preview locally, run `python3 -m http.server 8000` from the repo root. Deploy the main branch to GitHub Pages using the repository root. Verify all routes after deployment.

Publication and portfolio content © 2026 Angel Coronel. Inter font provided under the SIL Open Font License (see `assets/Inter-OFL.txt`).

## Quality checks

See [QA checklist](qa/README.md). The `Portfolio compatibility` workflow runs independently of GitHub Pages. After changing CSS or JS, run `node qa/version-assets.mjs` and commit the updated HTML references with the assets.

## Analytics

Cloudflare Web Analytics (cookieless). The snippet is at the end of every HTML page, including `404.html`; add it to any new page. The token is public by design.

## Security and privacy

Every page carries a Content Security Policy meta tag. A new third-party script or endpoint must be added to it (and to `tools/publish.mjs`), or the browser will block it. Update `/privacy/` and `/es/privacy/` when data handling changes.
