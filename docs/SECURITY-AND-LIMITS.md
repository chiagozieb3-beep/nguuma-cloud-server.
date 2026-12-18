# Security, privacy, and service limits

## Security design

- AndroidHarness authenticates to this gateway with a dedicated `ANDROIDHARNESS_API_KEY`.
- The Cloudflare account token is stored only as a Cloudflare Worker secret named `CF_API_TOKEN`.
- The Cloudflare account identifier is stored as `CF_ACCOUNT_ID`.
- No credentials are committed to Git.
- The gateway is stateless; it does not store prompts, conversations, files, or scan results.
- The gateway adds a cybersecurity usage policy to the system message. This is a model instruction, not a hard security boundary.
- Any tool-enabled AndroidHarness workflow must still use least privilege, explicit target scope, and confirmation before actions that change external systems.

## Permitted use

The assistant is designed for learning, defense, incident response, APK review, source-code review, lab exercises, CTFs, and penetration tests on assets the user owns or is explicitly authorized to assess.

It should refuse assistance for unauthorized compromise, credential theft, malware deployment, persistence, stealthy evasion for malicious activity, data theft, or disruption.

## Data handling

Do not submit secrets, private keys, passwords, session cookies, or confidential customer data. Review Cloudflare's current data-handling terms before sending sensitive workloads to any hosted model. The project gateway itself has no conversation database.

## Free-tier limits

Cloudflare Workers AI documents a Free allocation of 10,000 Neurons per day. The limit resets at 00:00 UTC. Requests beyond the free allocation fail on the Free plan; this project must not automatically switch to paid billing. The actual number of messages possible depends on model choice, prompt length, output length, and usage.

The configured Gemma 4 model is listed at 9,091 Neurons per million input tokens and 27,273 Neurons per million output tokens. A 10,000-Neuron daily allowance is roughly 1.1 million input tokens OR 366,000 output tokens if used exclusively for one side; real conversations mix input and output. Monitor usage in the Cloudflare dashboard and stop using the service when the daily free allocation is exhausted.

There is no guarantee of unlimited, 24/7 free inference or stable capacity. If the free quota or model availability is insufficient, use a local GGUF fallback or wait for the next daily reset rather than enabling paid billing.
