# AndroidHarness 4.1 connection

CyberGuard's primary provider is Cloudflare Workers AI. A separate Groq provider is used only when Cloudflare returns its daily-quota-exhausted or temporary-capacity error, and only after the Groq API key has been configured.\n\nCyberGuard is deployed at:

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

## Enable the free fallback (optional)\n\n1. Review Groq's current Services Agreement first. It requires API users to be 18+ and says Groq Cloud Services and model services are not for consumer use; use this only if your CyberGuard integration qualifies as developer/API use.\n2. Stay on Groq's Free tier. Do not select the paid Developer tier or enter a payment method. Groq documents a Free plan; its payment-method requirement applies to upgrading to Developer. If the registration flow requires a card to create or use a Free account, stop—do not enter one.\n3. Create an API key in the Groq console. Do not send the key in chat or add it to GitHub.\n4. In Cloudflare Dashboard, open Workers & Pages → `androidharness-cyber-ai` → Settings → Variables and Secrets → Add secret. Set the name to `GROQ_API_KEY` and paste the key directly into the Cloudflare secret field.\n5. Save the secret. The next deployment of the updated gateway code will detect it automatically.\n\nThe default fallback model is `qwen/qwen3.8-27b`; `GROQ_MODEL` is optional. The provider is OpenAI-compatible at `https://api.groq.com/openai/v1/chat/completions`. The model supports text + images, reasoning, JSON mode and tools, and has a published 131,072-token context window. When failover happens, CyberGuard sends the full submitted request—including the complete conversation history, attached images and tool schemas—to Groq over HTTPS. That request is subject to Groq's privacy terms; do not include passwords, API keys, session tokens or other secrets. The current free-plan table lists 10 requests/minute, 100 requests/day, 8,000 tokens/minute and 200,000 tokens/day. Exact limits are account-scoped and can change. The model is marked Preview. A large full-history prompt may exceed the free-tier per-minute cap; CyberGuard does not truncate the history to force it through.\n\n## Request and response compatibility

AndroidHarness sends an OpenAI Chat Completions request containing messages, available tool schemas, `tool_choice` (normally `auto`), and `stream: true`.

CyberGuard forwards the request's messages, tools, tool choice and other supported chat fields to Workers AI, while:
- replacing the client model alias with the configured Cloudflare model;
- capping output tokens at 8,192 to leave room for model reasoning and the final answer;
- enabling Gemma 4's native thinking mode with `chat_template_kwargs.enable_thinking: true`;
- preserving `stream: true` so Workers AI streams directly to AndroidHarness;
- passing the provider's reasoning and answer deltas through without filtering or buffering them.

The Worker does not manufacture a stream after generation. A streaming request must receive a readable stream from Workers AI; otherwise it returns an explicit upstream-stream error instead of pretending a complete response was streamed. The response keeps the provider's SSE event order and payload, including reasoning summaries, answer text and indexed tool-call fragments.

The model catalogue advertises `supported_parameters: ["tools", "reasoning"]` and `architecture.input_modalities: ["text", "image"]`. AndroidHarness 4.1 reads image capability from `architecture.input_modalities`; the vision badge does not come from `supported_parameters`.

For image messages, AndroidHarness serializes screenshots as OpenAI `image_url` content parts containing a `data:image/...;base64,` URL. The Worker preserves those parts and also extracts the first data URL's raw base64 into the top-level `image` field required by the Workers AI multimodal Messages input schema. Image bytes and prompts are never logged.

AndroidHarness remains responsible for checking tool permissions, executing tools, and returning tool results to the model. The gateway does not execute AndroidHarness tools itself.

## Usage monitoring without capability reductions

CyberGuard keeps the existing model, native thinking mode, image input, tool calling, conversation history, streaming behavior, and 8,192-token output ceiling. It does not silently shorten prompts, remove images, reduce reasoning, throttle valid requests, or automatically retry inference.

Cloudflare's Workers AI free allocation is 10,000 neurons per day, shared across the Cloudflare account and reset at 00:00 UTC. When configured, Groq is attempted once only after Cloudflare reports daily-allocation exhaustion or temporary capacity failure; ordinary invalid requests are not sent to the fallback. Exact neuron usage is account-level and is not derivable from prompt/completion token counts. View the authoritative total in the [Workers AI usage dashboard](https://dash.cloudflare.com/?to=/:account/ai/workers-ai).

For programmatic policy information, use the authenticated endpoint:

`GET https://androidharness-cyber-ai.chiagozieb3.workers.dev/v1/usage`

It reports the allocation, dashboard location, active safeguards, and telemetry fields. It intentionally does not invent a live neuron balance.

Persistent Worker logs now record request metadata under:
- `cyberguard_inference_request`
- `cyberguard_inference_result`
- `cyberguard_upstream_error`

The logs include request ID, request size, message/image/tool counts, requested output-token ceiling, streaming flag, elapsed time, and safe token-usage fields when supplied by the provider. They never contain prompts, image bytes, tool arguments, bearer keys, or secrets. The `x-cyberguard-request-id` response header links a device-side failure to its log entry.

On daily quota exhaustion, CyberGuard tries the separately configured Groq fallback once. It never retries the same Cloudflare inference call. If Groq also rejects the request, its rate-limit or upstream error is returned. Temporary Cloudflare capacity errors also trigger one fallback attempt. These controls prevent wasteful retries without limiting valid feature use.

## Safe smoke tests

Health check (no key required):

`GET https://androidharness-cyber-ai.chiagozieb3.workers.dev/health`

Model list (requires the AndroidHarness API key):

`GET https://androidharness-cyber-ai.chiagozieb3.workers.dev/v1/models`

The model catalogue advertises `supported_parameters: ["tools", "reasoning"]` and `architecture.input_modalities: ["text", "image"]` so AndroidHarness can discover the verified capabilities.

For the first device test, ask CyberGuard to call `list_dir` on the workspace root. Confirm the actual tool result appears before testing any shell command. A shell command may require a separate AndroidHarness permission approval; do not enable Full Access merely to make tool calling work.

For the full Kilo-like agent workflow, use an AndroidHarness **Code/agent workspace session**, not ordinary Chat mode. AndroidHarness 4.1 injects its live todo list into Code-mode prompts and exposes `todo_write` to update the task card. For multi-step tasks, CyberGuard is instructed to create a plan early, move the active item to `in_progress`, update milestones as real tool results arrive, and mark items complete only after verification. AndroidHarness—not the Worker—owns the task card and tool execution.

## Shizuku and workspace boundaries

Shizuku access does not override AndroidHarness's workspace file-access policy. System queries such as package-manager lookups may work while direct file reads from protected system paths remain blocked. Do not attempt to bypass that boundary. Copy only files that AndroidHarness or Android itself explicitly permits you to access.

## Troubleshooting

- If ordinary text works but tool calls return an empty-response error, check that the Worker preserves tool-only responses and sends SSE when the request has `stream: true`.
- If the model answers in prose instead of calling a tool, verify that the request actually includes the tool schema and uses `tool_choice: "auto"`.
- If a tool is called but not executed, inspect AndroidHarness permission prompts and tool-dispatch results; a system prompt cannot grant tool permissions.
- If an image request fails, inspect the returned upstream diagnostic. The Worker maps Cloudflare's daily-allocation error to HTTP 429 rather than disguising it as a generic 502. Workers AI Free includes 10,000 neurons per day and resets at 00:00 UTC; the gateway does not upgrade billing or retry with paid usage.
- If Cloudflare returns HTTP 429 for daily allocation exhaustion and Groq has not been configured, wait until the next UTC reset. If Groq is configured but its own free limits are reached, wait for its quota window or use the primary when Cloudflare is available. Do not enable paid billing to test vision.
- If a future deployment is made from GitHub, run tests and typecheck first. Never deploy a stale branch version over the live Worker.
