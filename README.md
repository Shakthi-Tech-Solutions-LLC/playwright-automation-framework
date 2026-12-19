# Playwright Automation Framework

[![CI](https://github.com/Shakthi-Tech-Solutions-LLC/playwright-automation-framework/actions/workflows/playwright.yml/badge.svg)](https://github.com/Shakthi-Tech-Solutions-LLC/playwright-automation-framework/actions/workflows/playwright.yml)

**A modular, open-source Playwright + TypeScript starter for browser and REST API testing.** Maintained by **Shakthi Tech Solutions LLC**. Licensed under MIT.

> Version 0.2.0 includes opt-in advisory failure analysis. The package is unpublished.

## Quick start

Requires Node.js 20+ and npm.

```bash
git clone https://github.com/Shakthi-Tech-Solutions-LLC/playwright-automation-framework.git
cd playwright-automation-framework
npm install
npx playwright install
npm test
```

To run fewer tests:

```bash
npm run test:ui       # UI tests across Chromium, Firefox and WebKit
npm run test:api      # REST API examples
npm run test:smoke    # Tagged smoke tests
npm run test:report   # Open HTML report after a run
npm run test:allure   # Generate/open Allure report after a run
npm run check         # TypeScript + ESLint (formatting via npm run format:check)
```

The bundled tests target the public `playwright.dev` website and JSONPlaceholder demo API. They require internet access and may fail when those external sites are unavailable or change. No credentials are needed.

## Configuration

```bash
cp .env.example .env
# edit BASE_URL and API_BASE_URL to point to your own test environment
npm test
```

For another environment use `ENV_FILE=.env.staging npm test` after creating that untracked local file. Never commit test credentials. See [config notes](config/README.md).

## SauceDemo reference project

Run `npm run test:sauce -- --project=chromium --headed -g TC015` to watch a simulated checkout. The [SauceDemo guide](examples/saucedemo/README.md) covers 16 functional scenarios, six visual checkpoints and six intentionally failing experiments. All three suites are opt-in and use a public demo site.

## Visual regression

Run `npm run visual:review` and open [Visual Review Studio](http://127.0.0.1:9477). See the [review guide](visual/README.md#visual-review-studio) for setup and storage details. Review native visual mismatches, draw ignore regions, approve or reject changes in bulk, comment and restore previous baselines.

Run `npm run test:visual` for local browser and component screenshot comparisons across all three engines. Use `npm run test:visual:report` for the native report or `npm run test:visual:compare` for highlighted side-by-side comparisons. Use `npm run test:sauce:compare` for SauceDemo. The separate suite stays outside `npm test`. See the [visual testing guide](visual/README.md) for baseline approval, masking and the optional, separately licensed Applitools Eyes Images adapter. External uploads are disabled by default.

Use [visual ignore regions](visual/README.md#ignore-changing-fields-and-areas) to exclude session IDs, timestamps or changing panels from one checkpoint, a test or a suite.

## Optional AI analysis

AI is disabled by default. See the [AI setup and privacy guide](ai/README.md) before enabling NVIDIA NIM. Choose a model available to your account, supply credentials securely and set `AI_ENABLED=true`. The reporter writes advisory JSON and Markdown under `test-results/ai-analysis/` for unexpected failures. Automated redaction cannot guarantee removal of all sensitive information.

Run `npm run test:unit` for offline mocked coverage. The [synthetic demo](ai/README.md#synthetic-demonstration) intentionally fails and writes to `demo-results/ai-analysis/` separately from `npm test`. Private NIM deployments must pin their trusted API root in the reporter configuration.

## Directory layout

```text
playwright.config.ts        # browser/API projects, reporters, retries, artifacts
config/                    # environment variables
pages/                     # page objects
fixtures/                  # reusable typed Playwright fixtures
utils/                     # typed HTTP helper and test utilities
tests/ui/                  # browser/UI specs
tests/api/                 # REST API specs
test-data/                 # sample data
reporters/                 # reporting guide
ai/                        # Optional provider interface and NVIDIA NIM client
docs/                      # architecture and roadmap
.github/workflows/playwright.yml   # code quality and cross-browser CI
```

## Reports and CI

Playwright HTML and Allure results are generated after test runs; screenshot, video and trace artifacts are retained on failure. GitHub Actions runs quality checks and browser/API projects on pushes and pull requests. External sample endpoints require network connectivity.

## Extend the framework

Create a page object under `pages/`, register a typed fixture under `fixtures/`, and add a spec in `tests/ui/`. API specs can use `ApiClient` from `utils/`. See [architecture](docs/architecture.md) and [planned features](docs/roadmap.md).

## Contributing and security

Please read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md). Do not commit employer/client-owned code or secrets. Contributions are welcome.

## License

[MIT](LICENSE) — copyright remains with the respective copyright holders.
