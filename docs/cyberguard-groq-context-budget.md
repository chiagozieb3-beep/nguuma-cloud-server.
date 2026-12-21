# CyberGuard Groq fallback request budget

The Groq fallback is bounded as a complete serialized request. The AndroidHarness
primary Cloudflare request is not compacted or changed by these safeguards.

## Fallback-only budget

- The complete serialized request is capped at 9,000 JSON characters. This is a
  conservative planning cap, not an exact provider tokenizer count.
- Tool definitions are selected for the latest user request, capped at 12 tools
  and 5,500 JSON characters in aggregate. Long descriptions are shortened;
  function names and parameter-schema structure are retained for selected tools.
- For simple conversational prompts that do not signal tool use, tool schemas
  are omitted from the Groq fallback request.
- When tool use is requested, the fallback ranks definitions by lexical relevance
  to the latest request and includes the best-fitting definitions. A schema too
  large to fit is not forwarded.
- The CyberGuard system policy and latest user request are prioritised. Older
  history is added only while the complete serialized request remains within
  the cap. Long latest-user text is shortened while retaining its beginning and
  end where possible.
- Images are retained only when they fit. If an image does not fit, a note is
  inserted in the Groq fallback copy. The primary Cloudflare request is unchanged.
- If the complete request still exceeds the cap, the Worker returns HTTP 413
  before calling Groq.

## Capability and privacy boundaries

Tool selection and compaction apply only to the Groq fallback. AndroidHarness'
primary Cloudflare Workers AI path retains the original tool definitions,
messages, image data, thinking configuration and enabled features. This is a
quota-conscious fallback subset, not a global removal of AndroidHarness tools.
Telemetry records only request size and counts, never prompts, image bytes,
tool arguments or credentials.

## Shared per-minute quota behaviour

The request cap reduces the input size of each fallback call, but it cannot
reserve the organisation's shared 7,000 input-tokens-per-minute allowance.
Other calls can consume that shared quota. A resulting provider HTTP 429 is
returned without automatic retry to avoid adding quota pressure.





<!-- [deploy-cyberguard] -->
