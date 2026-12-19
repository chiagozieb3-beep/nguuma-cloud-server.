# AndroidHarness connection

CyberGuard is deployed at the following Cloudflare Workers endpoint.

## Connection values

- Base URL: `https://androidharness-cyber-ai.chiagozieb3.workers.dev/v1`
- Model ID: `androidharness-cyber-ai`
- API key: use the generated `ANDROIDHARNESS_API_KEY` provided separately in the setup conversation.
- Chat completions path, if the client asks for it: `/chat/completions`

If AndroidHarness asks for the full endpoint instead of a base URL, use:

`https://androidharness-cyber-ai.chiagozieb3.workers.dev/v1/chat/completions`

Do not paste the API key into a public screenshot, repository, issue, or shared chat.

## Smoke tests

Health check (no key required):

`GET https://androidharness-cyber-ai.chiagozieb3.workers.dev/health`

Model list (requires the AndroidHarness API key):

`GET https://androidharness-cyber-ai.chiagozieb3.workers.dev/v1/models`

Chat completions (requires the key):

`POST https://androidharness-cyber-ai.chiagozieb3.workers.dev/v1/chat/completions`

The gateway forwards chat requests to Cloudflare Workers AI and currently returns non-streaming JSON responses. It strips model reasoning fields before returning the assistant answer. Turn off streaming in AndroidHarness for the first connection test. Actual end-to-end compatibility with the installed AndroidHarness 4.0 build still needs to be verified from the device.
