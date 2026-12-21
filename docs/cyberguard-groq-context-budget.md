# CyberGuard Groq fallback context budget

The Groq fallback now compacts conversation history independently of the primary
Cloudflare Workers AI request. It preserves the newest complete messages in
their original order and uses a conservative 10,000-character budget because
tokenization varies across prose, code, and tool output.

This change does not alter the configured models, API-key bindings, streaming
behaviour, image support, tool schemas, or primary Cloudflare request path.
