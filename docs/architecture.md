# Architecture

## Layout

- `tests/ui/`: browser tests, `tests/api/`: request tests.
- `pages/`: page-object classes wrapping role-based locators.
- `fixtures/`: dependency injection for reusable test objects.
- `utils/`: typed, framework-independent helpers and API clients.
- `config/`: environment loader and configuration guidelines.
- `reporters/`: reporting conventions.
- `test-data/`: safe sample files for data-driven tests.
- `ai/`: typed AI contracts, configuration, local diagnostics and NIM transport.
- `.github/workflows/playwright.yml`: cross-browser CI and quality gates.

## Principles

1. Prefer semantic role/label locators; avoid hard-coded selectors.
2. Assert observable user outcomes, not internal implementation details.
3. Keep tests isolated, deterministic where possible, and safe to parallelize.
4. Keep credentials outside version control; never upload sensitive artifacts to an AI provider automatically.
5. Build optional capabilities behind simple interfaces, not hard dependencies.

## Extending

Add a page object in `pages/`, register it in `fixtures/test.ts`, then write a spec under `tests/ui/`. Add API endpoint wrappers under `utils/` and tests under `tests/api/`. Add projects for mobile viewport emulation or additional environments to `playwright.config.ts`.

## Optional failure analysis in 0.2.0

1. **Phase 2.1** defines Diagnostic, Analysis, AIConfig, AIError and Provider in `ai/provider.ts`. The factory in `ai/config.ts` selects an adapter. Add a provider by implementing analyze, validating its output and registering a factory case with offline contract tests.
2. **Phase 2.2** implements NVIDIA NIM chat completions with native fetch in `ai/nim.ts`. Authentication, cancellation, transient retries and response validation stay in the adapter.
3. **Phase 2.3** adds `reporters/ai.ts` alongside list, HTML and Allure. At suite end it ignores expected failures and recovered retries, converts messages to fixed labels in `ai/diagnostics.ts`, groups equivalent requests and processes them serially. Report writes and provider failures are isolated from Playwright status. No reporter hook overrides the result.

The [AI guide](../ai/README.md) describes request limits and privacy. Separate Playwright configs isolate offline unit tests and the intentionally failing demo from the four standard projects.

### Reporter safeguards

The reporter pins the trusted API root independently of environment configuration, shares a cancellation signal across provider calls and retry waits, and writes beneath the first configured project's output directory. The NIM adapter checks declared and streamed response sizes before parsing JSON. The demo uses `demo-results/` to keep Playwright cleanup separate from normal test artifacts.

## Visual testing

The dedicated configuration in `visual/playwright.config.ts` isolates visual tests, reports and snapshots from the ordinary projects. The fixture in `fixtures/visual.ts` extends the existing page fixtures and selects either Playwright screenshot assertions or an optional image session. Both paths use the same mask checks. The Applitools adapter loads the Images SDK only after separate upload authorization. Visual mismatches fail the visual suite. AI failure analysis runs independently. See the [visual testing guide](../visual/README.md).
