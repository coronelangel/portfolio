# Portfolio release quality gate

The workflow `.github/workflows/portfolio-compatibility.yml` runs on main pushes, pull requests to main, and manual dispatch. It uses read-only contents permissions and no user credentials, secrets, external form submissions or production changes.

## Automated browser coverage

| Target | Test environment | Interpretation |
|---|---|---|
| Chrome | Google Chrome stable channel, Ubuntu | Branded Chrome |
| Edge | Microsoft Edge stable channel, Ubuntu | Branded Edge |
| Firefox | Playwright Firefox, Ubuntu | Patched recent Firefox engine |
| Safari compatibility | Playwright WebKit, macOS | WebKit engine, not actual Safari |
| Android mobile | Pixel 7 emulation on Chromium | Viewport, touch and user-agent emulation |
| iOS mobile | iPhone 13 emulation on WebKit / macOS | Viewport and engine emulation, not a physical iPhone |

Each browser loads the eight routes (English and `/es/`) from the domain root, verifies the page language and language switcher, the absence of horizontal overflow at 320px, local Inter fonts, stylesheet versions, horizontal overflow, image loading, navigation and PDF URLs, and captures screenshots. Consultation buttons and honest LinkedIn fallback are checked, and the embedded Tally form is validated against its link; requests to Tally are blocked, so nothing is loaded or submitted.

A green result does not certify pixel-perfect design, actual Safari/Firefox branded builds, or physical device functionality. Review the six screenshot artifacts (one per browser target) after each change. Check a real Safari on macOS and iPhone, Firefox stable on a real device, and Android Chrome before final release. Use normal zoom, hard reload and representative display widths. Confirm readable headings, stable layout, buttons and PDF downloads; do a controlled Tally test only after the form is created.

## Asset cache versioning

After modifying local CSS or JavaScript, run from the repository root:

```sh
node qa/version-assets.mjs
node qa/version-assets.mjs --check
```

The script appends a 12-character SHA-256 content hash to local HTML CSS/JS references. GitHub Pages does not need a build step. The pipeline rejects stale references. Never generate or commit a new hash without the corresponding asset change. Old cached HTML may still require a refresh; the new URL ensures fresh resources once new HTML is loaded.

## Run locally

```sh
node qa/version-assets.mjs --check
node qa/compatibility.mjs --static
npm install --prefix qa --no-save --package-lock=false --ignore-scripts playwright@1.62.1
node qa/node_modules/playwright/cli.js install chromium firefox webkit
node qa/compatibility.mjs chromium
node qa/compatibility.mjs firefox
node qa/compatibility.mjs webkit
```

Chrome/Edge branded channels require those browsers to be installed; use the Playwright browser installer on CI or verify browser availability before installation. Do not install over an existing browser without checking first.

## Release process

Use a feature branch and pull request; review the diff and wait for the compatibility checks to pass before merging. GitHub Pages continues publishing from main; the separate workflow reports regressions, but does not block Pages deployment on direct pushes. To enforce a gate, configure required checks/branch rules if supported by your plan and use PRs rather than direct commits.

After merging check the public URLs on your own browser. On GitHub, go to Actions → Portfolio compatibility → latest run. Inspect failed jobs and download the screenshots for visual review. Never upload secrets or private commercial playbooks to the public repository.
