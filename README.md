# AndroidHarness Cybersecurity AI

A stateless, OpenAI-compatible gateway connecting AndroidHarness 4.1 to Cloudflare Workers AI, with a conditional Groq free-tier fallback.

## Current project status

**Worker deployed to Cloudflare; gateway source and compatibility tests are maintained on this branch. Device-level end-to-end testing remains in progress.**

- Worker: `androidharness-cyber-ai`
- Public endpoint: `https://androidharness-cyber-ai.chiagozieb3.workers.dev`
- Primary hosted model: `@cf/google/gemma-4-26b-a4b-it`
- AndroidHarness model alias: `androidharness-cyber-ai`
- Primary runtime: Cloudflare Worker with native Workers AI binding
- Fallback runtime: Groq OpenAI-compatible API (`qwen/qwen3.8-27b`), enabled only when `GROQ_API_KEY` is configured
- API: `/v1/chat/completions`, `/v1/models`, `/v1/usage`, `/health`
- Client authentication: dedicated bearer secret stored in Cloudflare
- No runtime Cloudflare AI token is required; the Worker calls `env.AI.run()`
- Storage: stateless; no conversation database
- Intended use: defensive security and authorized lab/CTF learning and testing

Cloudflare Workers AI remains the primary provider. If it reports the documented daily-allocation exhaustion (4006) or temporary capacity failure, and `GROQ_API_KEY` is configured, the gateway makes one request to Groq's OpenAI-compatible API using `qwen/qwen3.8-27b`. It does not retry the Cloudflare request. The fallback keeps the full conversation history and request tool schemas, supports image input, reasoning, structured tool calls and SSE streaming, and keeps the same 8,192-token gateway ceiling. The gateway passes through native Workers AI SSE streams when AndroidHarness 4.1 sends `stream: true`, enabling Gemma 4's native thinking mode and preserving provider reasoning summaries, incremental answer text, and structured tool-call deltas. The catalogue advertises `tools` and `reasoning`, and declares `architecture.input_modalities: ["text", "image"]` for AndroidHarness vision discovery. The Worker preserves OpenAI image URL data parts and maps the first base64 image into the top-level `image` input expected by Workers AI's multimodal Messages schema. AndroidHarness itself remains responsible for tool permissions, tool execution, and its Code-mode task list (`todo_write`).

## Usage visibility and safety controls

CyberGuard preserves its full configured capabilities: Gemma 4 native thinking, image input, tool calling, native SSE streaming, full conversation history, and the existing 8,192-token output ceiling. Usage safeguards do not truncate prompts, lower the output ceiling, disable features, or rate-limit valid work.

The authenticated `GET /v1/usage` endpoint explains the allocation and monitoring setup. Persistent Worker logs record request metadata (request size, message/image/tool counts, output-token ceiling, streaming, timing, and request ID) without recording prompts, image bytes, tool arguments, or secrets. The `x-cyberguard-request-id` response header correlates AndroidHarness errors with those logs.

Exact neuron usage is an account-wide Cloudflare metric. Use the [Workers AI usage dashboard](https://dash.cloudflare.com/?to=/:account/ai/workers-ai); do not infer neurons from token counts. The gateway never retries the primary inference call. When the Cloudflare free allocation is exhausted, it uses the separately configured Groq fallback once; if Groq is unavailable or its free limits are also reached, it returns the provider error rather than truncating the prompt or silently disabling a feature. On failover, the full submitted request—including conversation history, images and tool schemas—is sent to Groq over HTTPS and processed under Groq's own privacy terms. Do not send credentials or other secrets in prompts.

## Free-plan constraints

The Cloudflare account remains on the Free plan. No paid-plan upgrade was made. Workers AI free usage is finite. Groq's published free-plan table currently lists the Qwen 3.8 27B model at 10 requests/minute, 100 requests/day, 8,000 tokens/minute, and 200,000 tokens/day; actual account limits can differ and the provider may change them. The Qwen model is marked Preview. These limits are a backup allowance, not unlimited inference. The 8K tokens/minute limit can reject a large full-history request; CyberGuard will not trim history to work around it. Groq's paid Developer tier requires a payment method, and must not be enabled for this project. Groq's current Services Agreement also requires users to be at least 18 and says its Cloud Services and AI Model Services are not for consumer use; treat this as a developer/API integration only and verify that your intended use fits those terms before activating it.

## Local development

```bash
npm install
npm test
npm run typecheck
npm run dev
```

## Secrets

The deployed Worker has a secret named `ANDROIDHARNESS_API_KEY`. To activate failover, add a second Worker secret named `GROQ_API_KEY` in Cloudflare Dashboard → Workers & Pages → `androidharness-cyber-ai` → Settings → Variables and Secrets. Never paste either key into chat or commit it to Git. `GROQ_MODEL` is optional; the default is `qwen/qwen3.8-27b`.

## Deploy and maintain

See [Cloudflare deployment](docs/CLOUDFLARE-DEPLOYMENT.md). The manual GitHub Actions deployment workflow is available for future redeployments after its repository secrets and variable are configured.

## AndroidHarness

See [AndroidHarness setup](docs/ANDROIDHARNESS-SETUP.md).

## Security and limits

See [security and free-tier limits](docs/SECURITY-AND-LIMITS.md). The system guidance is not a substitute for restricting AndroidHarness tool permissions and using authorized lab targets.
