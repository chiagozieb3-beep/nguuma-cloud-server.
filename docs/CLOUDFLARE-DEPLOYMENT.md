# Cloudflare deployment

## Current deployment

A separate Worker named `androidharness-cyber-ai` has been deployed in the connected Cloudflare account and enabled on its `workers.dev` subdomain:

`https://androidharness-cyber-ai.chiagozieb3.workers.dev`

It uses a native Workers AI binding named `AI` and the model `@cf/google/gemma-4-26b-a4b-it`. The AndroidHarness bearer secret is stored as a Worker secret named `ANDROIDHARNESS_API_KEY`. The existing `sms-c2` Worker was not modified.

The account owner confirmed that the account remains on the Free plan. No paid subscription or plan upgrade was performed. Free Workers AI allocation is finite.

## Future redeployments from GitHub

The repository contains a manual GitHub Actions workflow. To use it for future redeployments, open:

**Settings → Secrets and variables → Actions**

Create one repository variable:

- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare Account ID.

Create these repository secrets:

- `CLOUDFLARE_API_TOKEN`: a deployment token scoped to the account with Workers Scripts: Edit.
- `ANDROIDHARNESS_API_KEY`: the same client key stored as the Cloudflare Worker secret.

Never paste secrets into ChatGPT, commit them to Git, or include them in screenshots. If you rotate the key, update both the GitHub secret and the Cloudflare Worker secret.

## Run deployment

1. Ensure the reviewed changes are merged into `main`.
2. Open **Actions → Deploy AndroidHarness Cyber AI → Run workflow**.
3. Select `main`.
4. Tick the confirmation that the account must remain on the Cloudflare Free plan.
5. Run the workflow and inspect its logs.

The workflow runs tests and typechecking first, deploys the Worker, then stores the AndroidHarness client key as a Worker secret.

## Free-plan protection

The workflow has no paid-plan upgrade step. Workers AI's Free allocation is finite. If it is exhausted, requests may fail until the daily reset; do not upgrade or add paid billing for this project.

If a Cloudflare screen asks for a bank card or paid upgrade, stop. Do not add a card just to continue this project.
