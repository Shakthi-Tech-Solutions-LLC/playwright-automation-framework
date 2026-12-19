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

## Ignore changing fields and areas

Use the smallest stable container around a session ID, clock or rotating banner. Playwright paints its rectangle pink before comparison and before an optional Eyes upload. Only the visual fixture applies these rules. Functional assertions and direct Playwright screenshot calls are unchanged.

| Scope | How to mark an area | Missing element |
| --- | --- | --- |
| Single checkpoint | `await visual.checkWindow('home', [page.locator('#clock')])` | Fails before capture |
| Remaining checkpoints in one test | `visual.ignore(page.locator('#session-id'))` | Fails before capture |
| File or describe block | `test.use({ visualIgnoreSelectors: ['[data-visual-ignore]', '.live-clock'] })` | Optional, masks all matches |

For example, mark a dynamic container in your app with `<span data-visual-ignore>10:30</span>`. Enable that marker only in the suites where it should apply. If you cannot edit the app, use an existing selector.

```ts
import { test } from '../../fixtures/visual';

test.use({ visualIgnoreSelectors: ['[data-visual-ignore]'] });

test('account activity', async ({ page, visual }) => {
  await page.goto('/account');
  visual.ignore(page.getByTestId('session-id'));
  await visual.checkWindow('overview');
  await visual.checkElement('activity', page.getByTestId('activity-panel'));
});
```

All three scopes combine. Required locators must each resolve to one visible element on the page at every applicable checkpoint, even during component checks. Use a one-shot mask for fields that disappear after navigation. Suite selectors may match zero or many elements. Avoid broad selectors and use required locators for fields that must be present.

A mask follows the element. Changes to its size, position or surrounding layout can still fail the test. For variable-length values, use a fixed-size wrapper with clipped overflow. Masking is not a guarantee of privacy. Review the first new masked baseline before approving it. Previously unmasked baselines will show the new pink areas as intentional differences. See the [working example](../tests/visual/card.spec.ts).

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

## Highlighted side-by-side review

Run `npm run test:visual:compare` after a native mismatch. For SauceDemo use `npm run test:sauce:compare` to combine the most recent visual and experiment outputs. These commands rebuild the viewer from saved PNG files without rerunning tests. The two SauceDemo runs may have different dates. Keep the original Playwright HTML report for test errors, traces and missing baselines.

The viewer opens with Expected and Actual side by side. Red boxes group nearby differences on both images. Use Pixels to hide the pink overlay, Highlights to inspect the originals, Show diff for a third column, and Fit to reset synchronized zoom and scrolling. Save PNG exports the full images with the current overlays. The count uses red pixels in Playwright's default PNG diff, excluding yellow anti-aliasing marks. The percentage uses the largest combined image extent. Boxes approximate regions and do not identify the cause of a change.

A run also writes a standalone `comparison/index.html` under its output directory. The viewer requires a matching set of expected, actual and diff PNGs in the per-test directory. It does not fetch Applitools images. Each report embeds the original screenshots and can be large or contain private content. Review before sharing. Preserve a copy before repeating the suite.

## Visual Review Studio

Run `npm run visual:review` from the project root and open [the local Studio](http://127.0.0.1:9477). Use `npm run visual:review -- 9480` to choose another port. Stop the server with Ctrl+C. Only run it on a trusted machine. The server listens on loopback and checks the request host, origin and a session token for writes. This is a single-user tool. Keep it off public networks and avoid parallel review servers in the same checkout.

### Review a mismatch

1. Run `npm run test:visual` or `npm run test:sauce:visual` and refresh Studio after the run. Studio reads the latest expected, actual and diff PNG triples from both suites. It also shows SauceDemo's intentional experiments as read-only. The ordinary HTML reports remain read-only.
2. Choose a comparison. Check the baseline path and the highlighted changes. Use **Comment** for a standalone note or enter a note before a decision. **Reject** records a decision without touching the PNG. **Approve baseline** replaces the approved PNG with the captured actual after confirmation. Neither action changes a completed test outcome.
3. Expand **Review queue** to select and approve or reject several items together. Up to 100 unique baselines can be reviewed in one action. Review all selected images first. A bulk comment applies to all selected comparisons.
4. Rerun the affected tests. Review Git changes before committing. Only approve trusted local test artifacts. For a new checkpoint, create the first baseline with the existing explicit snapshot update workflow. Missing or ambiguous browser and filename matches and changed baselines block approval.
5. Under **Review history & rollback**, **Restore prior version** restores both the PNG and the exclusion settings from immediately before that history entry. An independent edit to the current files blocks rollback. A restore creates another entry. History, notes and backup images are local in the gitignored `.visual-review/` directory. Protect it like other screenshot artifacts. Removing it deletes rollback history.

### Draw a persistent exclusion

Choose **Draw ignore region**, then drag over either image. The blue preview follows zoom and scroll. Use the coordinate buttons to remove rectangles or **Discard edits** to start over. **Save regions** writes a `.png.regions.json` file next to the matching native baseline. It leaves the PNG unchanged. Rerun the test to verify the change. Rules travel with tracked baselines if you commit the JSON. SauceDemo baselines and their rules remain local by default.

For checkpoints with rules, the visual fixture copies the approved pixels into the excluded rectangles of each captured frame in memory, waits for stable frames, and compares the resulting PNG with Playwright. The normalized actual image and any subsequent approval retain the original pixels inside these rectangles. Outside pixels remain under comparison. The rules use coordinates relative to that checkpoint image, with a maximum of 100 rectangles. Changed image dimensions fail closed. Restore or remove incompatible rules before regenerating the baseline. For responsive elements prefer locator masks.

These rectangles are comparison rules only. Raw pixels exist at capture time, so use locator masks for private data. The rules apply to native fixture checks only. Direct Playwright assertions bypass them. The Eyes adapter refuses an upload when that checkpoint has local region rules.
