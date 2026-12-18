# Cloudflare deployment

This repository includes a manual GitHub Actions deployment workflow. It is not triggered automatically by pushes.

## Required GitHub repository settings

After the draft pull request has been reviewed and merged into `main`, open:

**Settings → Secrets and variables → Actions**

Create one repository variable:

- `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare Account ID.

Create these repository secrets:

- `CLOUDFLARE_API_TOKEN`: a deployment token scoped to the account with Workers Scripts: Edit and Account Settings: Read.
- `WORKERS_AI_API_TOKEN`: a separate token with Workers AI: Read and Workers AI: Edit permissions.
- `ANDROIDHARNESS_API_KEY`: a random client key generated locally. In Termux, you can generate one with `openssl rand -hex 32`.

Never paste these values into ChatGPT, commit them to Git, or include them in screenshots. Use separate deployment and runtime tokens so the Worker itself does not hold the deployment credential.

## Run deployment

1. Merge the reviewed pull request into `main`.
2. Open **Actions → Deploy AndroidHarness Cyber AI → Run workflow**.
3. Select `main`.
4. Tick the confirmation that the account must remain on the Cloudflare Free plan.
5. Run the workflow and inspect its logs.

The workflow runs tests and typechecking first, deploys the Worker, then stores the three runtime values as Cloudflare Worker secrets. The deployment URL appears in the deploy logs.

## Free-plan protection

The workflow has no paid-plan upgrade step. Cloudflare Workers AI's daily free allocation is finite. If it is exhausted, requests should fail until the daily reset; do not upgrade or add paid billing for this project.

## If signup or activation asks for a bank card

Stop at that screen. The free inference quota is documented, but this project has not verified whether Cloudflare's account onboarding in your specific region will allow activation without a card. Do not add a card just to continue this project.
