# AndroidHarness Cybersecurity AI

A stateless, OpenAI-compatible gateway connecting AndroidHarness to Cloudflare Workers AI.

## Current project status

**Worker deployed to Cloudflare; client authentication configured; AndroidHarness end-to-end testing remains pending.**

- Worker: `androidharness-cyber-ai`
- Public endpoint: `https://androidharness-cyber-ai.chiagozieb3.workers.dev`
- Primary hosted model: `@cf/google/gemma-4-26b-a4b-it`
- AndroidHarness model alias: `androidharness-cyber-ai`
- Runtime: Cloudflare Worker with native Workers AI binding
- API: `/v1/chat/completions`, `/v1/models`, `/health`
- Client authentication: dedicated bearer secret stored in Cloudflare
- No runtime Cloudflare AI token is required; the Worker calls `env.AI.run()`
- Storage: stateless; no conversation database
- Intended use: defensive security and authorized offensive testing in labs/CTFs

The GitHub CI test and typecheck workflow passed for the latest gateway code. A public live inference test and connection from the installed AndroidHarness app have not yet been completed.

## Free-plan constraint

The Cloudflare account owner confirmed the account remains on the Free plan. No paid-plan upgrade was made. Workers AI free usage is finite; the service is not unlimited. If free usage is exhausted, stop and wait for reset rather than enabling paid billing.

## Local development

```bash
npm install
npm test
npm run typecheck
npm run dev
```

## Secrets

The deployed Worker has a secret named `ANDROIDHARNESS_API_KEY`. Never commit it or expose it in screenshots. For a new deployment, configure the secret through Wrangler or the Cloudflare dashboard.

## Deploy and maintain

See [Cloudflare deployment](docs/CLOUDFLARE-DEPLOYMENT.md). The manual GitHub Actions deployment workflow is available for future redeployments after its repository secrets and variable are configured.

## AndroidHarness

See [AndroidHarness setup](docs/ANDROIDHARNESS-SETUP.md).

## Security and limits

See [security and free-tier limits](docs/SECURITY-AND-LIMITS.md). The system guidance is not a substitute for restricting AndroidHarness tool permissions and using authorized lab targets.
