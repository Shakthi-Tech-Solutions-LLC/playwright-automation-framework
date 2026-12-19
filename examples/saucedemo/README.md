# SauceDemo reference suite

These opt-in examples use [SauceDemo](https://www.saucedemo.com/) and its published demo accounts. The site requires internet access and its catalog or design can change. The checkout uses synthetic data and the site's simulated purchase flow. The login page object always opens SauceDemo, independently of BASE_URL. Use only public demo credentials here.

## Try a checkout

After installing dependencies and Playwright browsers, run from the repository root.

```sh
npm run test:sauce -- --project=chromium --headed -g TC015
npm run test:sauce -- --grep @smoke
npm run test:sauce
npx playwright show-report sauce-reports/functional
```

The full suite runs 16 scenarios on Chromium, Firefox and WebKit with two workers. TC001–005 cover successful and rejected logins, TC006–008 inventory, sorting and product details, TC009–012 cart operations and badge counts, TC013–015 required fields, totals and order completion, and TC016 logout. Each test gets a fresh browser context. The login, products, cart and checkout fixtures build on one another. Requesting checkout starts a signed-in session with one backpack and opens the customer information form.

## Compare visual checkpoints

Keep VISUAL_PROVIDER=playwright for local checks. Generate the initial baselines once and inspect the PNGs before trusting them.

```sh
npm run test:sauce:update
npm run test:sauce:visual
npx playwright show-report sauce-reports/visual
```

The six component checks cover the empty login form, inventory, product details, cart, checkout form and confirmation. Native baselines live under `examples/saucedemo/baselines/<platform>/<browser>/` and are gitignored. Use distinct checkpoint names. Preserve the same browser versions and fonts for subsequent comparisons. Review diffs before replacing any baseline. To update one approved change, use e.g. `npm run test:sauce:update -- --project=webkit -g VT001`.

The visual fixture also supports the [optional Eyes integration](../../visual/README.md). Check data rights and review captured content before authorizing any external upload. The failure comparison below always uses the local Chromium baseline.

## Investigate six intentional failures

Run the baseline setup above first. For a local report with no AI requests, use this POSIX command.

```sh
AI_ENABLED=false npm run test:sauce:failures
npx playwright show-report sauce-reports/experiments
```

Expect exit code 1. Inspect the local classifications in `sauce-results/experiments/ai-analysis/failures.md` or `failures.json`. The disabled notice means no model advice was requested. For live advice, configure the [AI provider](../../ai/README.md) and set AI_MAX_FAILURES=6 to include every group. The normal AI limit is five. The reporter sends only fixed diagnostic labels.

| Experiment | Trigger | Expected classification |
| --- | --- | --- |
| AI001 | problem_user has duplicate placeholder images, flagged by an explicit assertion message | Possible application defect |
| AI002 | Click a locator matching multiple products | Locator issue |
| AI003 | Expect the wrong backpack price | Assertion failure |
| AI004 | Delay a locally intercepted navigation | Timeout |
| AI005 | Simulate a connection reset with Playwright routing | Network failure |
| AI006 | Compare visual_user against the standard_user inventory captured in VT002 | Visual regression |

AI006 skips if the native Chromium inventory baseline is missing. The experiments never update baselines. Results depend on the live site's behavior. These three suites are separate from npm test, the synthetic visual suite and the default CI workflow.

## Inspect highlighted differences

Run `npm run test:sauce:compare` to open the [side-by-side viewer](../../visual/README.md#highlighted-side-by-side-review) for existing visual and experiment failures. Select a checkpoint from the top menu. The standalone file is `sauce-reports/compare/index.html`. The command reads local screenshots only and leaves baselines unchanged.
