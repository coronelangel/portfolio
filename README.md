# Angel Coronel — Architecture Portfolio

Personal public-facing static portfolio. Independent architecture and engineering, separate from Promykon and any employer/client.

## Review locally

From this directory, run `python3 -m http.server 8000` and open `http://localhost:8000/`. No build, npm dependencies, tracking, forms, or external fonts are required.

## Publish (after owner review)

Target repository: `coronelangel/portfolio`. Only upload these reviewed public assets. Do not commit private files, credentials, client evidence or private drafts. Confirm that the signed-in GitHub identity is your personal account `aac-2502`, never any employer account.

1. Extract the ZIP. Commit the **contents** of this directory (including the empty `.nojekyll` file) to the `main` branch of the private repository. Do not overwrite existing work.
2. Inspect the committed files and confirm both approved PDFs are appropriate for public distribution.
3. When ready, change repository visibility to **Public** (GitHub Free for organizations needs a public repo for Pages; repository contents and history then become public).
4. Open **Settings > Pages > Build and deployment**; choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
5. After Pages reports successful deployment, verify:
   - Home: https://coronelangel.github.io/portfolio/
   - AC-002: https://coronelangel.github.io/portfolio/publications/ac-002/
   - Both PDF links and mobile layout.
6. Only then use the AC-002 landing page link in the first LinkedIn comment.

All internal paths are relative to support the project Pages path. GitHub Pages is not yet configured by this package.

## Content and structure

- `index.html` — home with selected work, architecture focus and profile.
- `publications/ac-002/index.html` — publication landing page and the two approved PDF editions.
- `assets/` — original publication imagery, local Inter typefaces and CSS.
- `.nojekyll` — serves static files as-is.

PDFs preserved byte for byte from the approved distribution files. The website uses a web adaptation of the approved Industrial Editorial — Precision Engineering identity. No separate engineering lab pages or additional publications are included until there are reviewed public materials.

The Inter font is provided under the SIL Open Font License; see `assets/Inter-OFL.txt`. Publication and portfolio content © 2026 Angel Coronel.
