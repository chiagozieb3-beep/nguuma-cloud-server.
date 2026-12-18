# AndroidHarness connection

The Worker exposes an OpenAI-compatible API.

## Connection values

After deployment, set AndroidHarness to:

- Base URL: `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/v1`
- Model ID: `androidharness-cyber-ai`
- API key: the value configured as the Worker secret `ANDROIDHARNESS_API_KEY`
- Chat completions path, if the client asks for it: `/chat/completions`

Some AndroidHarness versions ask for the full endpoint instead of a base URL. In that case use:

`https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/v1/chat/completions`

Do not paste the API key into a public screenshot, repository, issue, or chat.

## Smoke tests

Health check:

`GET https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/health`

Model list (requires the AndroidHarness API key):

`GET https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/v1/models`

Chat completions (requires the key):

`POST https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/v1/chat/completions`

The chat endpoint forwards the stream from Cloudflare Workers AI. AndroidHarness streaming behavior still needs to be verified against the actual installed AndroidHarness build.
