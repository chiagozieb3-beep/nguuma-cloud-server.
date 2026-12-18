# Cloudflare deployment

This repository includes a manual GitHub Actions deployment workflow. It is not triggered automatically by pushes.

## Required GitHub repository settings

After reviewing and merging the pull request into `main`, open:

**Settings → Secrets and variables → Actions**

Create one repository variable:

- `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare Account ID.

Create these repository secrets:

- `CLOUDFLARE_API_TOKEN`: a deployment token scoped to the account with Workers Scripts: Edit.
- `ANDROIDHARNESS_API_KEY`: a random client key generated locally. In Termux, you can generate one with `openssl rand -hex 32`.

The Worker uses a native Workers AI binding. It does not need a Cloudflare AI API token at runtime. Never paste secrets into ChatGPT, commit them to Git, or include them in screenshots.

## Run deployment

1. Merge the reviewed pull request into `main`.
2. Open **Actions → Deploy AndroidHarness Cyber AI → Run workflow**.
3. Select `main`.
4. Tick the confirmation that the account must remain on the Cloudflare Free plan.
5. Run the workflow and inspect its logs.

The workflow runs tests and typechecking first, deploys the Worker, then stores the AndroidHarness client key as a Worker secret. The deployment URL appears in the deploy logs.

## Free-plan protection

The workflow has no paid-plan upgrade step. Workers AI's Free allocation is finite. If it is exhausted, requests may fail until the daily reset; do not upgrade or add paid billing for this project.

## If signup or activation asks for a bank card

Stop at that screen. Free inference allocation does not guarantee that account onboarding or activation in your region will work without a card. Do not add a card just to continue this project.
