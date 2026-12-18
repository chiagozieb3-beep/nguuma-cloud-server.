# Security, privacy, and service limits

## Security design

- AndroidHarness authenticates to this gateway with a dedicated `ANDROIDHARNESS_API_KEY`.
- Workers AI is called through the native `AI` binding; no Cloudflare AI API token is stored in the Worker.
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

Cloudflare Workers AI documents a limited Free allocation. The allowance and model pricing can change, and the exact current usage available on this account has not been verified. A daily free allowance is not unlimited inference. Monitor usage in the Cloudflare dashboard and stop using the service if the free allocation is exhausted.

There is no guarantee of unlimited, 24/7 free inference or stable capacity. If the free quota or model availability is insufficient, use a local GGUF fallback or wait for the next reset rather than enabling paid billing.
