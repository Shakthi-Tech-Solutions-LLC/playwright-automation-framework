# Reporters

Configured in `playwright.config.ts`: console list, Playwright HTML, and Allure.

- `npm run test:report` opens the Playwright HTML report after running tests.
- `npm run test:allure` generates and opens Allure after running tests.

Generated reports are gitignored. Custom reporter implementations can be added here.

The optional [AI reporter](../ai/README.md) writes advisory Markdown and JSON for final unexpected failures.

The [comparison reporter](../visual/README.md#highlighted-side-by-side-review) writes a standalone highlighted viewer alongside visual test artifacts. The Playwright HTML reporter remains available separately.
