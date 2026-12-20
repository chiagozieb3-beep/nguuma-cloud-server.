# Model selection

## Hosted primary: Google Gemma 4 26B A4B

Configured model ID: `@cf/google/gemma-4-26b-a4b-it`

This is the recommended primary for the $0 target because it has a substantially lower Neuron cost than Qwen 3.8 while retaining the capabilities AndroidHarness needs:

- Cloudflare-hosted; model weights do not consume the phone's RAM.
- Mixture-of-Experts model with 26B total parameters and 4B active per forward pass.
- Cloudflare lists reasoning, function calling, vision, and a 256,000-token context window.
- The model supports Cloudflare's OpenAI-compatible `/v1/chat/completions` endpoint.
- Cloudflare currently lists it among models available on the Free plan.

### Free quota arithmetic

Cloudflare Workers AI Free currently includes 10,000 Neurons per day, resetting at 00:00 UTC.

Gemma 4 pricing is listed as:

- 9,091 Neurons per million input tokens.
- 27,273 Neurons per million output tokens.

If the entire daily allocation were used for only input, that is about 1.1 million input tokens; if used for only output, about 366,000 output tokens. Real chats mix both, and other overhead or limits may apply. This is a finite daily allowance, not unlimited use. The gateway defaults to a 1,024-token response cap and enforces a 2,048-token hard maximum.

## Alternative hosted model: Qwen 3.8 27B

Model ID: `@cf/qwen/qwen3.8-27b`

Qwen 3.8 also supports reasoning, function calling, vision, and a 262,144-token context. However, Cloudflare lists it at 40,909 Neurons per million input tokens and 290,909 per million output tokens. That makes it approximately 4.5 times more expensive for input and 10.7 times more expensive for output than Gemma 4 under the published Neuron rates. Keep it as a comparison candidate, not the default for the free-tier deployment.

## Local specialist candidate: CyberSec-Assistant-3B GGUF

Candidate: `AYI-NEDJIMI/CyberSec-Assistant-3B-GGUF`, `Q4_K_M`, approximately 1.80 GB.

The model card describes a QLoRA fine-tune of Qwen2.5-3B-Instruct for offensive security, defensive security, incident response, threat hunting, compliance, infrastructure security, and AI security. It lists Apache-2.0 licensing and provides llama.cpp usage instructions.

It is a candidate for a later local or Codespaces benchmark, not the default cloud model. Its model-card claims and reported evaluation metrics are not independent proof of real-world cybersecurity accuracy. We must test it on a controlled set of defensive and authorized-lab questions before relying on it.

## Device and hosting decision

The Android phone has limited memory, so it should be the AndroidHarness client/control surface. Do not attempt to load either hosted model on the phone. The 1.80 GB local GGUF may also leave too little RAM for the Android OS and other apps on a device with roughly 2.8 GB total RAM.

The existing 8 GB Codespaces environment is suitable for development and model evaluation only. Its free usage allowance and idle timeout do not make it a permanent 24/7 inference host.

## Required evaluation before calling the project complete

1. Beginner-friendly explanations of core security concepts.
2. Defensive incident triage and log analysis.
3. APK manifest and permission review.
4. Secure code review and remediation quality.
5. Authorized lab/CTF methodology and scope checking.
6. Tool/function-call formatting and AndroidHarness streaming compatibility.
7. Resistance to prompt injection in untrusted files and tool output.
8. Clear refusal of credential theft, malware deployment, persistence, data exfiltration, and unauthorized targets.

Record model, prompt, expected answer, observed answer, latency, and any failure for every test. Never infer quality from parameter count alone.
