# Architecture

## Layout

- `tests/ui/`: browser tests, `tests/api/`: request tests.
- `pages/`: page-object classes wrapping role-based locators.
- `fixtures/`: dependency injection for reusable test objects.
- `utils/`: typed, framework-independent helpers and API clients.
- `config/`: environment loader and configuration guidelines.
- `reporters/`: reporting conventions.
- `test-data/`: safe sample files for data-driven tests.
- `ai/`: design documentation for optional AI features (not implemented).
- `.github/workflows/ci.yml`: cross-browser CI and quality gates.

## Principles

1. Prefer semantic role/label locators; avoid hard-coded selectors.
2. Assert observable user outcomes, not internal implementation details.
3. Keep tests isolated, deterministic where possible, and safe to parallelize.
4. Keep credentials outside version control; never upload sensitive artifacts to an AI provider automatically.
5. Build optional capabilities behind simple interfaces, not hard dependencies.

## Extending

Add a page object in `pages/`, register it in `fixtures/test.ts`, then write a spec under `tests/ui/`. Add API endpoint wrappers under `utils/` and tests under `tests/api/`. Add projects for mobile viewport emulation or additional environments to `playwright.config.ts`.
