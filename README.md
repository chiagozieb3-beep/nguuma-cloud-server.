# AndroidHarness Cybersecurity AI

A small, stateless, OpenAI-compatible API gateway intended to connect AndroidHarness to Cloudflare Workers AI.

## Current project status

**Scaffold created; deployment and live model testing are pending.**

- Primary hosted model: `@cf/google/gemma-4-26b-a4b-it`
- AndroidHarness model alias: `androidharness-cyber-ai`
- Runtime: Cloudflare Worker with native Workers AI binding
- API: `/v1/chat/completions`, `/v1/models`, `/health`
- Client authentication: a dedicated bearer API key
- No runtime Cloudflare AI token is required; the Worker calls `env.AI.run()`
- Storage: stateless; no conversation database
- Intended use: defensive security and authorized offensive testing in labs/CTFs

## Requirements

- Node.js 20 or newer
- A Cloudflare account with Workers AI available
- A Cloudflare API token for deployment
- A separate random API key for AndroidHarness

The project is designed to remain on Cloudflare's Free allocation. Do not activate paid usage for this project without an explicit decision. Free inference is limited and is not unlimited hosting.

## Local development

```bash
npm install
npm test
npm run typecheck
npm run dev
```

## Configure secrets

Set the AndroidHarness client key using Wrangler, never by committing it:

```bash
npx wrangler secret put ANDROIDHARNESS_API_KEY
```

Keep the deployment token and client key private.

## Deploy

See [Cloudflare deployment](docs/CLOUDFLARE-DEPLOYMENT.md) for the manual GitHub Actions deployment workflow and required repository settings. Deployment remains disabled until you merge the reviewed pull request, add the required GitHub secret and variable, and explicitly confirm Free-plan-only deployment.

## AndroidHarness

See [AndroidHarness setup](docs/ANDROIDHARNESS-SETUP.md).

## Security and limits

See [security and free-tier limits](docs/SECURITY-AND-LIMITS.md). The system guidance is not a substitute for restricting AndroidHarness tool permissions and using authorized lab targets.
