# Advisory failure analysis

AI is off by default. Normal tests need no AI credentials or AI connectivity. The sample browser and API tests still access public sites.

## Enable NVIDIA NIM

Copy `.env.example` to `.env`. Choose a model ID available on your deployment that supports chat completions and JSON instructions. Inject the key from a secret manager, set `AI_ENABLED=true` and run `npm test`. Provider usage can incur charges. Only configure trusted HTTPS endpoints because they receive the bearer key. Keep secrets out of command arguments, test fixtures, debug logging and CI artifacts.

| Variable | Default | Behavior |
| --- | --- | --- |
| AI_ENABLED | false | Only literal `true` enables analysis |
| AI_PROVIDER | nvidia-nim | Only registered provider |
| AI_API_KEY | empty | Required for NIM authentication |
| AI_MODEL | empty | Required deployment model ID |
| AI_BASE_URL | https://integrate.api.nvidia.com/v1 | API root including version, without credentials, query or fragment. Client appends `/chat/completions` and rejects redirects |
| AI_BUDGET_MS | 60000 | 100–90000 milliseconds across all requests and retry waits |
| AI_TIMEOUT_MS | 10000 | 100–30000 milliseconds per attempt |
| AI_MAX_RETRIES | 1 | 0–3 retries per group |
| AI_MAX_FAILURES | 5 | 1–20 distinct diagnostic groups per reporter run |

### Custom NIM deployments

By default only `https://integrate.api.nvidia.com/v1` can receive credentials. For a private deployment, review the exact HTTPS API root and pin it in the reporter entry in `playwright.config.ts`. Apply the same change to the demo config if needed, keeping its relative reporter path.

```ts
['./reporters/ai.ts', { trustedBaseUrl: 'https://nim.example.org:8443/tenant/v1' }],
```

Set `AI_BASE_URL` to that same value. Keep the pin independent of environment variables. A custom pin replaces the default. Use a lowercase hostname, omit the default port and use plain path segments. A single trailing slash is optional. Mismatches stop before any request.

### Limits

The shared deadline cancels pending requests and retry waits, keeps completed advice and marks unfinished groups with `deadline`. Report writing follows cancellation. The client rejects responses exceeding 64 KiB by declared length or actual decoded bytes, cancels the stream and records `oversized` without retrying.

Invalid numeric settings skip analysis with a generic warning. Requests run sequentially after tests finish. Transient network errors, timeouts, 429 and 5xx use exponential backoff. A Retry-After above five seconds stops requests for this run. Other terminal provider errors also stop further requests except malformed answers. At most 10 attempts by default, 80 at maximum, per run or shard. Each request allows up to 700 output tokens.

## Read the results

For final unexpected failures, open `test-results/ai-analysis/failures.md` or `failures.json`. One-based numbers correspond to suite order (`npx playwright test --list` with the same filters). Equal category, final status and operation share a diagnosis, even when underlying causes differ. Omitted counts failures outside the group budget. Playwright may clear results on the next run.

Local rules identify possible application defects, locator issues, assertion failures, network failures, environment issues, timeouts, visual regressions and unknown failures. A valid answer adds a summary, possible root cause, supporting evidence, suggested resolution and low/medium/high confidence. Missing credentials or a failed provider leave a local classification and safe error code. Verify every hypothesis against the original Playwright output. Confidence is self-reported. The framework never changes locators or runs generated code or commands.

## Data boundary

The reporter reads the final error message locally and replaces all free text with predefined labels. Only category, status and operation enter the diagnostic prompt alongside fixed instructions. Titles, paths, URLs and query strings, personal information, passwords, tokens, customer data, source, screenshots, DOM, traces, cookies and test headers are excluded. The client sends the configured model and its own authentication header. It discards raw provider errors, selects validated response fields and masks exact key echoes.

Automated redaction cannot guarantee removal of all sensitive information. Treat model output as untrusted and review reports before sharing. Existing HTML, Allure and trace artifacts have separate retention and privacy considerations. CI runs offline AI tests without provisioning AI secrets or uploading AI reports.

## Synthetic demonstration

From the repository root, run this POSIX command for a credential-free failure with local classification only.

```sh
AI_ENABLED=true AI_API_KEY='' AI_MODEL='' npm run test:demo
```

Expect exit code 1, an assertion failure and both report files under `demo-results/ai-analysis/`. The demo clears its own output directory, preserving standard test results. With an authorized NIM configuration, run `npm run test:demo` to request live advice. The separate demo config keeps this test outside normal discovery. For deterministic successful and failing responses with mocked fetch, run `npm run test:unit`.
