# Environments

Copy `.env.example` to `.env` and change the demo URLs to your application endpoints.

Use `ENV_FILE=.env.staging npm test` to select a different local file. `.env*` files are ignored except `.env.example`.

Never commit credentials, production tokens, customer records, or confidential URLs. Use GitHub Actions secrets for CI credentials.
