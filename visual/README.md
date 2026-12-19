# Visual regression testing

Run `npm run test:visual` after installing the Playwright browsers. The separate config selects Chromium, Firefox and WebKit. The sample renders a synthetic account card without network access. Each browser checks the viewport and a component. Use `npm run test:visual:chromium` for a quick local run.

## Review a difference

1. Open `npm run test:visual:report` to inspect expected, actual and difference images. Raw failure artifacts live in `visual-results/`.
2. Investigate changes before accepting them. A missing or changed baseline fails a standard visual run.
3. For intentional changes, run `npm run test:visual:update -- --project=chromium` or omit the project to regenerate all native baselines. Inspect every changed PNG under `tests/visual/baselines/` before committing it for peer review. Never regenerate snapshots in CI.

The suite uses an 800 × 600 viewport, CSS pixels, light mode and reduced motion. Baseline paths include project, spec, test name and checkpoint. Keep names stable. The example uses solid colors and clipped masked text to minimize OS differences. For applications with fonts or complex rendering, generate and compare on the same OS with matching browsers and fonts.

## Write a test

Place specs in `tests/visual/` and import the visual fixture. This example assumes a synthetic account page on your configured BASE_URL.

```ts
import { test } from '../../fixtures/visual';

test('account summary', async ({ page, visual }) => {
  await page.goto('/account');
  const card = page.getByTestId('account-card');
  const masks = [card.getByTestId('account-number')];
  await visual.checkElement('summary', card, masks);
  await visual.checkWindow('overview', masks);
});
```

Wait for a stable application state before capturing. Each checkpoint needs a unique lowercase slug. Each supplied mask must resolve to a single visible region. Masks cover bounding boxes. Overflowing content, changing DOM and unmasked regions can still disclose data. Use synthetic fixtures, never production customer data. Check screenshots before sharing or committing. Automatic traces, videos and failure screenshots are off in this suite. Explicit checkpoint images and HTML reports can still contain sensitive information.

## Configuration

| Variable | Default | Effect |
| --- | --- | --- |
| VISUAL_PROVIDER | playwright | Native comparison or applitools |
| VISUAL_FULL_PAGE | false | Include scrollable content in window checks |
| VISUAL_MAX_DIFF_PIXEL_RATIO | 0 | Native allowable changed pixel fraction from 0 inclusive to 1 exclusive |
| APPLITOOLS_ALLOW_UPLOAD | false | Explicit permission to send captured images to Eyes |
| APPLITOOLS_API_KEY | empty | Required for Eyes, inject through a secret manager |
| APPLITOOLS_APP_NAME | Playwright automation | Non-sensitive application label |
| APPLITOOLS_BATCH_NAME | Visual checks | Non-sensitive batch label |
| APPLITOOLS_BATCH_ID | generated per run | Optional shared ID for coordinated runs |

## Optional Applitools Eyes

The framework includes an adapter for the [Eyes Images SDK](https://www.npmjs.com/package/@applitools/eyes-images). The SDK is separately licensed and excluded from the default installation. Confirm your organization's rights under the [SDK license](https://unpkg.com/@applitools/eyes-images@4.37.3/LICENSE) and data processing terms before installing or using it. The adapter targets the 4.37.3 API. It has been tested with a simulated SDK. Validate it against your licensed account before adoption.

After authorization, install separately in your consuming project. For a temporary local evaluation after npm ci, use `npm install --no-save --package-lock=false @applitools/eyes-images@4.37.3`. A subsequent clean install removes that temporary dependency.

Supply APPLITOOLS_API_KEY securely. After reviewing local PNGs, explicitly opt in for one run in a POSIX shell.

```sh
VISUAL_PROVIDER=applitools APPLITOOLS_ALLOW_UPLOAD=true npm run test:visual:chromium
```

The adapter targets the public Eyes server only. It supplies Playwright-captured PNGs, checkpoint names, browser/project and test identifiers, and app and batch metadata to the SDK. It gives the SDK no browser page or DOM. Review SDK network, logging and retention settings separately. Use non-sensitive labels. AI_ENABLED grants no upload permission.

The adapter opens one session per test, requests manual approval for new baselines and fails on new or unresolved results. Review changes in Eyes. Test errors abort the session. There is no silent fallback to native checks. The native update command cannot approve Eyes results. The GitHub Actions workflow uses native comparison only and retains failed visual reports for seven days.
