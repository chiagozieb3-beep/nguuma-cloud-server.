# Model selection

## Hosted primary: Qwen 3.8 27B

Configured model ID: `@cf/qwen/qwen3.8-27b`

Why it is the primary candidate:

- Cloudflare-hosted, so model weights do not consume the phone's RAM.
- The current Cloudflare model page lists reasoning, function calling, vision, and a 262,144-token context window.
- Cloudflare provides an OpenAI-compatible chat-completions API, which suits AndroidHarness custom endpoints.
- The model is not among the named models that Cloudflare currently marks as requiring a paid billing method. This must be rechecked before deployment.

Important cost limitation:

- Cloudflare Workers AI Free currently includes 10,000 Neurons per day, resetting at 00:00 UTC.
- The listed Qwen 3.8 27B rate is 40,909 Neurons per million input tokens and 290,909 Neurons per million output tokens.
- That is roughly 244,000 input tokens OR 34,000 output tokens per day if the entire allowance were used for only one side. Real use mixes input and output, so actual daily conversation volume is lower.
- Exceeding the Free allocation causes requests to fail; this project must not enable paid billing automatically.

## Local specialist candidate: CyberSec-Assistant-3B GGUF

Candidate: `AYI-NEDJIMI/CyberSec-Assistant-3B-GGUF`, `Q4_K_M`, approximately 1.80 GB.

The model card describes a QLoRA fine-tune of Qwen2.5-3B-Instruct for offensive security, defensive security, incident response, threat hunting, compliance, infrastructure security, and AI security. It lists Apache-2.0 licensing and provides llama.cpp usage instructions.

It is a candidate for a later local or Codespaces benchmark, not the default cloud model. Its model-card claims and reported evaluation metrics are not independent proof of real-world cybersecurity accuracy. We must test it on a controlled set of defensive and authorized-lab questions before relying on it.

## Device and hosting decision

The Android phone has limited memory, so it should be the AndroidHarness client/control surface. Do not attempt to load the 27B model on the phone. The 1.80 GB GGUF may also leave too little RAM for the Android OS and other apps on a device with roughly 2.8 GB total RAM.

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
