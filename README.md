# AndroidHarness Cybersecurity AI

A small, stateless, OpenAI-compatible API gateway intended to connect AndroidHarness to Cloudflare Workers AI.

## Current project status

**Scaffold created; deployment and live model testing are pending Cloudflare account setup.**

- Primary hosted model: `@cf/google/gemma-4-26b-a4b-it`
- AndroidHarness model alias: `androidharness-cyber-ai`
- Runtime: Cloudflare Worker
- API: `/v1/chat/completions`, `/v1/models`, `/health`
- Client authentication: a dedicated bearer API key
- Upstream credentials: Cloudflare Worker secrets only
- Storage: stateless; no conversation database
- Intended use: defensive security and authorized offensive testing in labs/CTFs

## Requirements

- Node.js 20 or newer
- A Cloudflare account with Workers AI enabled
- A Workers AI API token and Cloudflare account ID
- A separate random API key for AndroidHarness

The project is designed to remain on Cloudflare's Free allocation. Do not activate a paid Workers plan or paid AI usage for this project without an explicit decision. The documented Free allocation is limited to 10,000 Neurons per day and is not unlimited hosting.

## Local development

```bash
npm install
npm test
npm run typecheck
npm run dev
```

## Configure secrets

Set secrets using Wrangler, never by committing them:

```bash
npx wrangler secret put CF_ACCOUNT_ID
npx wrangler secret put CF_API_TOKEN
npx wrangler secret put ANDROIDHARNESS_API_KEY
```

Use a Cloudflare API token with only the permissions required for Workers AI. Generate a separate random client key for AndroidHarness. Keep both private.

## Deploy

After reviewing the account's Free-plan status and configuring the secrets:

```bash
npm run deploy
```

Do not deploy until the Cloudflare account is connected and the user confirms the intended account and free-plan configuration.

## AndroidHarness

See [AndroidHarness setup](docs/ANDROIDHARNESS-SETUP.md).

## Security and limits

See [security and free-tier limits](docs/SECURITY-AND-LIMITS.md). The system guidance is not a substitute for restricting AndroidHarness tool permissions and using authorized lab targets.
