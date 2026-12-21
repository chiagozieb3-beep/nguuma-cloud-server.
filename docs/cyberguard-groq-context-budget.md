# CyberGuard Groq fallback request budget

The Groq fallback is bounded as a complete serialized request, not only as a
conversation-history slice. This matters because the Groq organisation's
input-tokens-per-minute allowance is shared and includes the tool definitions
sent alongside the messages.

## Budget and compaction

- The hard serialized-request cap is 9,000 JSON characters (roughly 4,500
  input tokens using a planning estimate of two characters per token). This is
  not an exact tokenizer count; the character cap is the enforceable limit.
- The CyberGuard system policy and newest user request are retained. Recent
  conversation messages are added in chronological order only while the full
  request remains within the cap.
- Long text in the newest user request is shortened with its beginning and end
  retained when possible.
- Tool definitions remain present with their function names and parameter
  schema structure. Long function and parameter descriptions are shortened to
  reduce repeated prompt overhead.
- An image in the newest user message is retained when it fits. If it does not,
  the fallback message notes that the image was omitted. Earlier history is
  compacted first.
- If system instructions and structural tool schemas alone cannot fit, the
  Worker returns HTTP 413 with `fallback_request_too_large` rather than
  sending an oversized request to Groq.

## What is unchanged

This compaction is applied only to the Groq fallback copy. The primary
Cloudflare Workers AI request, model configuration, API-key bindings, streaming
path, and advertised text/image/tool/reasoning capabilities are unchanged.
No credentials, prompts, image bytes, or tool arguments are written to
compaction telemetry; only request size and counts are logged.

## Shared per-minute quota behaviour

The 9,000-character request cap reduces the input size of each fallback call,
but it cannot reserve the organisation's shared Groq quota. Another request or
earlier call in the same minute can still consume part of the 7,000-token limit.
A resulting provider HTTP 429 is returned to AndroidHarness; the Worker does
not loop or automatically retry and thereby increase quota pressure.
