# AndroidHarness 4.1 connection

CyberGuard is deployed at:

`https://androidharness-cyber-ai.chiagozieb3.workers.dev`

## Connection values

Configure a custom OpenAI-compatible provider in AndroidHarness 4.1:

- Provider type: OpenAI-compatible.
- Base URL: `https://androidharness-cyber-ai.chiagozieb3.workers.dev/v1`
- Model ID: `androidharness-cyber-ai`
- API key: use the existing AndroidHarness CyberGuard key configured separately.
- Streaming: enabled (AndroidHarness 4.1's OpenAI-compatible provider requests SSE).
- Custom headers: none required.

Use the base URL above, not the full chat-completions URL. AndroidHarness appends `/chat/completions` itself.

Never paste the API key into a public screenshot, repository, issue, or shared chat. Do not copy Kilo's keyless authentication setting to this custom provider.

## Request and response compatibility

AndroidHarness sends an OpenAI Chat Completions request containing messages, available tool schemas, `tool_choice` (normally `auto`), and `stream: true`.

CyberGuard forwards the request's messages, tools, tool choice and other supported chat fields to Workers AI, while:
- replacing the client model alias with the configured Cloudflare model;
- capping output tokens at 2,048;
- disabling model internal thinking for reliable user-visible output;
- requesting a complete Workers AI response internally;
- converting that complete response into Server-Sent Events for AndroidHarness.

For tool calls, the gateway emits `delta.tool_calls` with a stable call ID, index, function name and JSON arguments, followed by a final chunk whose `finish_reason` is `tool_calls`, then `data: [DONE]`. Tool-only responses with null/empty message content are valid and must not be rejected as empty responses.

AndroidHarness remains responsible for checking tool permissions, executing tools, and returning tool results to the model. The gateway does not execute AndroidHarness tools itself.

## Safe smoke tests

Health check (no key required):

`GET https://androidharness-cyber-ai.chiagozieb3.workers.dev/health`

Model list (requires the AndroidHarness API key):

`GET https://androidharness-cyber-ai.chiagozieb3.workers.dev/v1/models`

The model catalogue advertises `supported_parameters: ["tools"]` so clients can discover the verified function-calling capability.

For the first device test, ask CyberGuard to call `list_dir` on the workspace root. Confirm the actual tool result appears before testing any shell command. A shell command may require a separate AndroidHarness permission approval; do not enable Full Access merely to make tool calling work.

## Shizuku and workspace boundaries

Shizuku access does not override AndroidHarness's workspace file-access policy. System queries such as package-manager lookups may work while direct file reads from protected system paths remain blocked. Do not attempt to bypass that boundary. Copy only files that AndroidHarness or Android itself explicitly permits you to access.

## Troubleshooting

- If ordinary text works but tool calls return an empty-response error, check that the Worker preserves tool-only responses and sends SSE when the request has `stream: true`.
- If the model answers in prose instead of calling a tool, verify that the request actually includes the tool schema and uses `tool_choice: "auto"`.
- If a tool is called but not executed, inspect AndroidHarness permission prompts and tool-dispatch results; a system prompt cannot grant tool permissions.
- If a future deployment is made from GitHub, run tests and typecheck first. Never deploy a stale branch version over the live Worker.
