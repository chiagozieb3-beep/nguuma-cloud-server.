import { describe, expect, it, vi } from "vitest";
import worker, { type Env } from "../src/index";

function makeEnv(run = vi.fn(), additional: Partial<Env> = {}) {
  return {
    AI: { run },
    ANDROIDHARNESS_API_KEY: "test-client-key",
    ...additional,
  } as unknown as Env;
}

function makeSse(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

function event(data: unknown): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

function parseSse(responseText: string): Array<Record<string, unknown>> {
  return responseText
    .split("\n\n")
    .filter((part) => part.startsWith("data: ") && part !== "data: [DONE]")
    .map((part) => JSON.parse(part.slice(6)) as Record<string, unknown>);
}

const authHeaders = {
  authorization: "Bearer test-client-key",
  "content-type": "application/json",
};

describe("AndroidHarness cybersecurity AI gateway", () => {
  it("exposes a simple health check without authentication", async () => {
    const response = await worker.fetch(new Request("https://example.test/health"), makeEnv());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", service: "androidharness-cyber-ai" });
  });

  it("rejects requests without the client API key", async () => {
    const response = await worker.fetch(new Request("https://example.test/v1/models"), makeEnv());
    expect(response.status).toBe(401);
  });

  it("advertises the configured model and both tool and reasoning capabilities", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/models", { headers: { authorization: "Bearer test-client-key" } }),
      makeEnv(),
    );
    const payload = (await response.json()) as {
      data: Array<{
        id: string;
        supported_parameters?: string[];
        architecture?: { input_modalities?: string[]; output_modalities?: string[] };
      }>;
    };
    expect(response.status).toBe(200);
    expect(payload.data[0]?.id).toBe("androidharness-cyber-ai");
    expect(payload.data[0]?.supported_parameters).toContain("tools");
    expect(payload.data[0]?.supported_parameters).toContain("reasoning");
    expect(payload.data[0]?.architecture?.input_modalities).toContain("image");
    expect(payload.data[0]?.architecture?.input_modalities).toContain("text");
  });

  it("exposes accurate usage-monitoring guidance without changing model capabilities", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/usage", {
        headers: { authorization: "Bearer test-client-key" },
      }),
      makeEnv(),
    );
    const payload = await response.json() as {
      dailyFreeAllocationNeurons: number;
      usageCounterResetTimeUtc: string;
      quotaEnforcementWindow: string;
      exactQuotaUnlockTimeAvailable: boolean;
      exactNeuronUsageAvailableInWorker: boolean;
      requestTelemetry: { enabled: boolean; emittedToConsole: boolean; retained: boolean };
      safeguards: {
        automaticInferenceRetries: boolean;
        fallbackHistoryCompaction: boolean;
        fallbackWholeRequestMaxChars: number;
        fallbackEstimatedCharsPerInputToken: number;
        fallbackToolSelection: boolean;
        fallbackMaxTools: number;
        fallbackMaxToolChars: number;
        primaryProviderHistoryUnchanged: boolean;
        featureThrottling: boolean;
        thinkingEnabled: boolean;
        imageInputEnabled: boolean;
        toolCallingEnabled: boolean;
        maximumOutputTokens: number;
      };
    };

    expect(response.status).toBe(200);
    expect(payload.dailyFreeAllocationNeurons).toBe(10000);
    expect(payload.usageCounterResetTimeUtc).toBe("00:00");
    expect(payload.quotaEnforcementWindow).toBe("rolling_24h_after_daily_limit_exceeded");
    expect(payload.exactQuotaUnlockTimeAvailable).toBe(false);
    expect(payload.exactNeuronUsageAvailableInWorker).toBe(false);
    expect(payload.requestTelemetry.enabled).toBe(false);
    expect(payload.requestTelemetry.emittedToConsole).toBe(true);
    expect(payload.requestTelemetry.retained).toBe(false);
    expect(payload.safeguards.automaticInferenceRetries).toBe(false);
    expect(payload.safeguards.fallbackHistoryCompaction).toBe(true);
    expect(payload.safeguards.fallbackWholeRequestMaxChars).toBe(9000);
    expect(payload.safeguards.fallbackEstimatedCharsPerInputToken).toBe(2);
    expect(payload.safeguards.fallbackToolSelection).toBe(true);
    expect(payload.safeguards.fallbackMaxTools).toBe(12);
    expect(payload.safeguards.fallbackMaxToolChars).toBe(5500);
    expect(payload.safeguards.primaryProviderHistoryUnchanged).toBe(true);
    expect(payload.safeguards.featureThrottling).toBe(false);
    expect(payload.safeguards.thinkingEnabled).toBe(true);
    expect(payload.safeguards.imageInputEnabled).toBe(true);
    expect(payload.safeguards.toolCallingEnabled).toBe(true);
    expect(payload.safeguards.maximumOutputTokens).toBe(8192);
  });

  it("requires authentication for usage-monitoring information", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/usage"),
      makeEnv(),
    );
    expect(response.status).toBe(401);
  });

  it("logs request-shape telemetry without logging prompts or image bytes", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const base64 = "SECRET_IMAGE_BYTES_123";
    const prompt = "PRIVATE_SCREENSHOT_PROMPT_456";
    const sse = [
      event({ id: "usage-stream", object: "chat.completion.chunk", choices: [{ index: 0, delta: { role: "assistant", content: "ok" }, finish_reason: null }] }),
      event({ id: "usage-stream", object: "chat.completion.chunk", choices: [{ index: 0, delta: {}, finish_reason: "stop" }] }),
      "data: [DONE]\n\n",
    ];
    const run = vi.fn().mockResolvedValue(makeSse(sse));
    try {
      const response = await worker.fetch(
        new Request("https://example.test/v1/chat/completions", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({
            messages: [{
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: `data:image/png;base64,${base64}` } },
              ],
            }],
            tools: [{ type: "function", function: { name: "list_dir", parameters: { type: "object" } } }],
            stream: true,
            max_tokens: 8192,
          }),
        }),
        makeEnv(run),
      );

      expect(response.status).toBe(200);
      expect(response.headers.get("x-cyberguard-request-id")).toBeTruthy();
      expect(run).toHaveBeenCalledOnce();
      const entries = log.mock.calls.map((call) => [call[0], call[1]].map((value) => String(value ?? "")).join(" "));
      const allLogs = entries.join("\n");
      expect(allLogs).toContain("cyberguard_inference_request");
      expect(allLogs).toContain('"imageCount":1');
      expect(allLogs).toContain('"toolCount":1');
      expect(allLogs).not.toContain(prompt);
      expect(allLogs).not.toContain(base64);
      expect(allLogs).not.toContain("Bearer test-client-key");
    } finally {
      log.mockRestore();
    }
  });

  it("rejects an empty messages array", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST", headers: authHeaders, body: JSON.stringify({ messages: [] }),
      }),
      makeEnv(),
    );
    expect(response.status).toBe(400);
  });

  it("rejects malformed JSON", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST", headers: authHeaders, body: "{invalid",
      }),
      makeEnv(),
    );
    expect(response.status).toBe(400);
  });

  it("passes through genuine reasoning and answer SSE chunks as they stream", async () => {
    const sse = [
      event({ id: "stream-1", object: "chat.completion.chunk", choices: [{ index: 0, delta: { role: "assistant", reasoning_content: "Working through the problem. " }, finish_reason: null }] }),
      event({ id: "stream-1", object: "chat.completion.chunk", choices: [{ index: 0, delta: { content: "Here is the answer." }, finish_reason: null }] }),
      event({ id: "stream-1", object: "chat.completion.chunk", choices: [{ index: 0, delta: {}, finish_reason: "stop" }] }),
      "data: [DONE]\n\n",
    ];
    const run = vi.fn().mockResolvedValue(makeSse(sse));
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST", headers: authHeaders,
        body: JSON.stringify({
          messages: [{ role: "user", content: "Explain secure APK signing." }],
          max_tokens: 12000,
          stream: true,
        }),
      }),
      makeEnv(run),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    expect(run).toHaveBeenCalledOnce();
    expect(run.mock.calls[0]?.[0]).toBe("@cf/google/gemma-4-26b-a4b-it");
    const forwarded = run.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(forwarded.max_tokens).toBe(8192);
    expect(forwarded.stream).toBe(true);
    expect(forwarded.chat_template_kwargs).toEqual({ enable_thinking: true });
    const responseText = await response.text();
    expect(responseText).toBe(sse.join(""));
    expect(responseText).toContain("reasoning_content");
    expect(responseText).toContain("Here is the answer.");
  });

  it("forwards AndroidHarness data-URL images in both the message and Workers AI image field", async () => {
    const base64 = "aGVsbG8=";
    const imageUrl = `data:image/png;base64,${base64}`;
    const sse = [
      event({ id: "image-stream", object: "chat.completion.chunk", choices: [{ index: 0, delta: { role: "assistant", content: "The image contains a test pixel." }, finish_reason: null }] }),
      event({ id: "image-stream", object: "chat.completion.chunk", choices: [{ index: 0, delta: {}, finish_reason: "stop" }] }),
      "data: [DONE]\n\n",
    ];
    const run = vi.fn().mockResolvedValue(makeSse(sse));
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          messages: [{
            role: "user",
            content: [
              { type: "text", text: "What is in this screenshot?" },
              { type: "image_url", image_url: { url: imageUrl } },
            ],
          }],
          stream: true,
          max_tokens: 256,
        }),
      }),
      makeEnv(run),
    );

    expect(response.status).toBe(200);
    const forwarded = run.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(forwarded.stream).toBe(true);
    expect(forwarded.image).toBe(base64);
    const messages = forwarded.messages as Array<{ content: Array<{ type: string; image_url?: { url: string } }> }>;
    expect(messages[1]?.content?.[1]?.type).toBe("image_url");
    expect(messages[1]?.content?.[1]?.image_url?.url).toBe(imageUrl);
    expect(await response.text()).toBe(sse.join(""));
  });

  it("preserves indexed tool-call deltas in the live stream for AndroidHarness", async () => {
    const toolChunk = {
      id: "tool-stream",
      object: "chat.completion.chunk",
      choices: [{
        index: 0,
        delta: {
          tool_calls: [{
            index: 0,
            id: "call_test_123",
            type: "function",
            function: { name: "list_dir", arguments: "{\"path\":\".\"}" },
          }],
        },
        finish_reason: null,
      }],
    };
    const finishChunk = {
      id: "tool-stream",
      object: "chat.completion.chunk",
      choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }],
    };
    const sse = [event(toolChunk), event(finishChunk), "data: [DONE]\n\n"];
    const run = vi.fn().mockResolvedValue(makeSse(sse));
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          messages: [{ role: "user", content: "List the workspace root." }],
          tools: [{
            type: "function",
            function: {
              name: "list_dir",
              description: "List workspace files.",
              parameters: {
                type: "object",
                properties: { path: { type: "string" } },
                required: ["path"],
              },
            },
          }],
          tool_choice: "auto",
          stream: true,
        }),
      }),
      makeEnv(run),
    );

    expect(response.status).toBe(200);
    const responseText = await response.text();
    expect(responseText).toBe(sse.join(""));
    expect(responseText).toContain('"index":0');
    expect(responseText).toContain('"finish_reason":"tool_calls"');
    const forwarded = run.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(forwarded.stream).toBe(true);
    expect(forwarded.tool_choice).toBe("auto");
    expect(forwarded.tools).toBeDefined();
    expect(forwarded.chat_template_kwargs).toEqual({ enable_thinking: true });
  });

  it("keeps non-streaming JSON compatibility and does not strip reasoning summary fields", async () => {
    const run = vi.fn().mockResolvedValue({
      id: "json-response",
      choices: [{
        message: {
          role: "assistant",
          content: "JSON response",
          reasoning_content: "provider reasoning summary",
        },
        finish_reason: "stop",
      }],
    });
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST", headers: authHeaders,
        body: JSON.stringify({ messages: [{ role: "user", content: "hello" }], stream: false }),
      }),
      makeEnv(run),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    const json = await response.json() as {
      choices: Array<{ message: { content: string; reasoning_content: string } }>;
    };
    expect(json.choices[0]?.message.content).toBe("JSON response");
    expect(json.choices[0]?.message.reasoning_content).toBe("provider reasoning summary");
    const forwarded = run.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(forwarded.stream).toBe(false);
    expect(forwarded.chat_template_kwargs).toEqual({ enable_thinking: true });
  });

  it("normalizes Workers AI response-string fallbacks for non-streaming clients", async () => {
    const run = vi.fn().mockResolvedValue({
      response: "Fallback answer",
      usage: { prompt_tokens: 5, completion_tokens: 3, total_tokens: 8 },
    });
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST", headers: authHeaders,
        body: JSON.stringify({ messages: [{ role: "user", content: "hello" }], stream: false }),
      }),
      makeEnv(run),
    );

    expect(response.status).toBe(200);
    const payload = await response.json() as { choices: Array<{ message: { content: string } }> };
    expect(payload.choices[0]?.message.content).toBe("Fallback answer");
  });

  it("returns a server error if the AI binding throws", async () => {
    const run = vi.fn().mockRejectedValue(new Error("AI unavailable"));
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST", headers: authHeaders, body: JSON.stringify({ messages: [{ role: "user", content: "hello" }] }),
      }),
      makeEnv(run),
    );
    expect(response.status).toBe(502);
  });

  it("returns the real free-allocation limit as HTTP 429 instead of masking it as HTTP 502", async () => {
    const run = vi.fn().mockRejectedValue(
      new Error("AiError: AiError: you have used up your daily free allocation of 10,000 neurons. (4006)"),
    );
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ messages: [{ role: "user", content: "hello" }], stream: true }),
      }),
      makeEnv(run),
    );

    expect(response.status).toBe(429);
    const payload = await response.json() as { error: { type: string; message: string } };
    expect(payload.error.type).toBe("rate_limit_error");
    expect(payload.error.message).toContain("rolling 24 hours");
    expect(payload.error.message).toContain("displayed daily counter resets at 00:00 UTC");
    expect(payload.error.message).not.toContain("It resets at 00:00 UTC; no paid upgrade is required.");
    expect(response.headers.get("retry-after")).toBeNull();
    expect(response.headers.get("x-cyberguard-request-id")).toBeTruthy();
  });

  it("redacts image bytes from upstream diagnostic details", async () => {
    const run = vi.fn().mockRejectedValue(
      new Error("Invalid image data:image/png;base64,aGVsbG8= was rejected"),
    );
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ messages: [{ role: "user", content: "hello" }], stream: false }),
      }),
      makeEnv(run),
    );
    const payload = await response.json() as { error: { detail: string } };
    expect(response.status).toBe(502);
    expect(payload.error.detail).not.toContain("aGVsbG8=");
    expect(payload.error.detail).toContain("[image data omitted]");
  });

  it("returns an explicit error if the AI binding does not provide an SSE stream", async () => {
    const run = vi.fn().mockResolvedValue({ response: "not a stream" });
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST", headers: authHeaders, body: JSON.stringify({ messages: [{ role: "user", content: "hello" }], stream: true }),
      }),
      makeEnv(run),
    );
    expect(response.status).toBe(502);
    expect((await response.json() as { error: { type: string } }).error.type).toBe("upstream_stream_error");
  });
  it("fails over to Groq only after Cloudflare quota exhaustion and preserves image, reasoning, tools, and SSE", async () => {
    const run = vi.fn().mockRejectedValue(
      new Error("AiError: you have used up your daily free allocation of 10,000 neurons. (4006)"),
    );
    const imageUrl = "data:image/png;base64,aGVsbG8=";
    const toolArgs = JSON.stringify({ path: "." });
    const sse = [
      event({
        id: "groq-stream",
        object: "chat.completion.chunk",
        choices: [{ index: 0, delta: { reasoning: "Checking the supplied workspace context." }, finish_reason: null }],
      }),
      event({
        id: "groq-stream",
        object: "chat.completion.chunk",
        choices: [{
          index: 0,
          delta: {
            tool_calls: [{
              index: 0,
              id: "call_groq_123",
              type: "function",
              function: { name: "list_dir", arguments: toolArgs },
            }],
          },
          finish_reason: null,
        }],
      }),
      event({
        id: "groq-stream",
        object: "chat.completion.chunk",
        choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }],
      }),
      "data: [DONE]\\n\\n",
    ];
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(makeSse(sse), { status: 200, headers: { "content-type": "text/event-stream" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    try {
      const response = await worker.fetch(
        new Request("https://example.test/v1/chat/completions", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({
            messages: [{
              role: "user",
              content: [
                { type: "text", text: "Inspect this screenshot and list the workspace." },
                { type: "image_url", image_url: { url: imageUrl } },
              ],
            }],
            tools: [{
              type: "function",
              function: {
                name: "list_dir",
                description: "List workspace files.",
                parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] },
              },
            }],
            tool_choice: "auto",
            stream: true,
            max_tokens: 1024,
          }),
        }),
        makeEnv(run, { GROQ_API_KEY: "test-groq-key" }),
      );

      expect(response.status).toBe(200);
      expect(response.headers.get("x-cyberguard-provider")).toBe("groq");
      expect(response.headers.get("x-cyberguard-request-id")).toBeTruthy();
      expect(await response.text()).toBe(sse.join(""));
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.groq.com/openai/v1/chat/completions");

      const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
      expect((init.headers as Record<string, string>).authorization).toBe("Bearer test-groq-key");
      const sent = JSON.parse(init.body as string) as Record<string, unknown>;
      expect(sent.model).toBe("qwen/qwen3.8-27b");
      expect(sent.stream).toBe(true);
      expect(sent.max_completion_tokens).toBe(1024);
      expect(sent.reasoning_effort).toBe("medium");
      expect(sent.reasoning_format).toBe("parsed");
      expect(sent.tool_choice).toBe("auto");
      expect(sent.tools).toBeDefined();
      expect(sent.max_tokens).toBeUndefined();
      expect(sent.chat_template_kwargs).toBeUndefined();
      expect(sent.image).toBeUndefined();

      const sentMessages = sent.messages as Array<{ role: string; content: unknown }>;
      expect(sentMessages[0]?.role).toBe("system");
      expect(sentMessages[0]?.content).toContain("You are CyberGuard");
      const userContent = sentMessages[1]?.content as Array<{ type: string; image_url?: { url: string } }>;
      expect(userContent[1]?.type).toBe("image_url");
      expect(userContent[1]?.image_url?.url).toBe(imageUrl);
      expect(run).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("normalizes Groq non-streaming tool-call responses after Cloudflare quota exhaustion", async () => {
    const run = vi.fn().mockRejectedValue(new Error("daily free allocation exhausted (4006)"));
    const groqJson = {
      id: "groq-json",
      object: "chat.completion",
      model: "qwen/qwen3.8-27b",
      choices: [{
        index: 0,
        message: {
          role: "assistant",
          content: null,
          reasoning: "I should inspect the workspace.",
          tool_calls: [{
            id: "call_json_1",
            type: "function",
            function: { name: "list_dir", arguments: JSON.stringify({ path: "." }) },
          }],
        },
        finish_reason: "tool_calls",
      }],
      usage: { prompt_tokens: 50, completion_tokens: 20, total_tokens: 70 },
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(groqJson), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    try {
      const response = await worker.fetch(
        new Request("https://example.test/v1/chat/completions", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ messages: [{ role: "user", content: "List the workspace." }], stream: false }),
        }),
        makeEnv(run, { GROQ_API_KEY: "test-groq-key" }),
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("x-cyberguard-provider")).toBe("groq");
      const payload = await response.json() as {
        choices: Array<{ message: { tool_calls: Array<{ function: { name: string } }> } }>;
      };
      expect(payload.choices[0]?.message.tool_calls[0]?.function.name).toBe("list_dir");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("compacts long Groq fallback history while preserving the latest user request, final tool call, and tool definitions", async () => {
    const run = vi.fn().mockRejectedValue(new Error("daily free allocation exhausted (4006)"));
    const history: Array<Record<string, unknown>> = [];

    for (let index = 0; index < 118; index += 1) {
      const kind = index % 4;
      if (kind === 0) {
        history.push({ role: "user", content: `user message ${index}` });
      } else if (kind === 1) {
        history.push({
          role: "assistant",
          content: `assistant reply ${index}`,
          reasoning_content: `provider-only reasoning summary ${index}`,
          metadata: { turn: index },
        });
      } else if (kind === 2) {
        history.push({
          role: "tool",
          tool_call_id: `call_${index}`,
          name: "list_dir",
          content: JSON.stringify({ entries: ["src", "test"] }),
        });
      } else {
        history.push({ role: "assistant", content: `assistant reply ${index}` });
      }
    }

    // With the gateway system policy prepended, this becomes messages[119]
    // in the Groq request, matching the index in the production error.
    history.push({
      role: "assistant",
      content: null,
      reasoning_content: "provider-only reasoning at the failing history position",
      tool_calls: [{
        id: "call_final_history",
        type: "function",
        function: { name: "list_dir", arguments: JSON.stringify({ path: "." }) },
      }],
    });
    expect(history).toHaveLength(119);

    const tools = [{
      type: "function",
      function: {
        name: "list_dir",
        description: "List workspace files.",
        parameters: {
          type: "object",
          properties: { path: { type: "string" } },
          required: ["path"],
        },
      },
    }];
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        id: "groq-long-history",
        object: "chat.completion",
        choices: [{
          index: 0,
          message: { role: "assistant", content: "Fallback recovered." },
          finish_reason: "stop",
        }],
      }), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    try {
      const response = await worker.fetch(
        new Request("https://example.test/v1/chat/completions", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({
            messages: history,
            tools,
            tool_choice: "auto",
            stream: false,
            max_tokens: 2048,
          }),
        }),
        makeEnv(run, { GROQ_API_KEY: "test-groq-key" }),
      );

      expect(response.status).toBe(200);
      expect(response.headers.get("x-cyberguard-provider")).toBe("groq");
      expect(fetchMock).toHaveBeenCalledTimes(1);

      const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
      const sent = JSON.parse(init.body as string) as Record<string, unknown>;
      const sentMessages = sent.messages as Array<Record<string, unknown>>;
      expect(sentMessages.length).toBeLessThan(120);
      expect(sentMessages[0]?.role).toBe("system");
      expect(sentMessages[0]?.content).toContain("You are CyberGuard");
      expect(sentMessages.some((message) =>
        message.role === "user" && message.content === "user message 116"
      )).toBe(true);
      expect(sentMessages[sentMessages.length - 1]?.tool_calls).toEqual(history[118]?.tool_calls);
      expect(JSON.stringify(sentMessages).length).toBeLessThanOrEqual(10_000);
      expect(sent.tools).toEqual(tools);
      expect(sent.tool_choice).toBe("auto");
      expect(JSON.stringify(sentMessages)).not.toContain("reasoning_content");
      expect(run).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("budgets messages and tool schemas together while preserving tools and the latest user request", async () => {
    const run = vi.fn().mockRejectedValue(new Error("daily free allocation exhausted (4006)"));
    const longDescription = "Verbose tool documentation ".repeat(700);
    const latestText = "Please use safe_scan to scan this authorized lab target. LATEST-REQUEST-START " + "context ".repeat(3000) + " LATEST-REQUEST-END";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        id: "groq-bounded-request",
        choices: [{
          index: 0,
          message: { role: "assistant", content: "Bounded fallback succeeded." },
          finish_reason: "stop",
        }],
      }), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    try {
      const response = await worker.fetch(
        new Request("https://example.test/v1/chat/completions", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({
            messages: [
              { role: "user", content: "old context ".repeat(2500) },
              { role: "assistant", content: "old answer ".repeat(2500) },
              { role: "user", content: latestText },
            ],
            tools: [{
              type: "function",
              function: {
                name: "safe_scan",
                description: longDescription,
                parameters: {
                  type: "object",
                  properties: {
                    target: { type: "string", description: longDescription },
                  },
                  required: ["target"],
                },
              },
            }],
            tool_choice: "auto",
            stream: false,
            max_tokens: 512,
          }),
        }),
        makeEnv(run, { GROQ_API_KEY: "test-groq-key" }),
      );

      expect(response.status).toBe(200);
      const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
      const sent = JSON.parse(init.body as string) as {
        messages: Array<{ role: string; content?: unknown }>;
        tools: Array<{ function: { name: string; description: string; parameters: { properties: { target: { description: string } } } } }>;
      };
      expect(JSON.stringify(sent).length).toBeLessThanOrEqual(9000);
      expect(sent.tools).toHaveLength(1);
      expect(sent.tools[0]?.function.name).toBe("safe_scan");
      expect(sent.tools[0]?.function.description).toContain("description shortened");
      expect(sent.tools[0]?.function.parameters.properties.target.description).toContain("description shortened");
      const latest = sent.messages.find((message) => message.role === "user" &&
        typeof message.content === "string" &&
        message.content.includes("LATEST-REQUEST-START")
      );
      expect(latest?.content).toContain("LATEST-REQUEST-END");
      expect(latest?.content).toContain("Earlier content shortened");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("omits structurally oversized tool schemas instead of sending an oversized Groq request", async () => {
    const run = vi.fn().mockRejectedValue(new Error("daily free allocation exhausted (4006)"));
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        id: "groq-without-oversized-tools",
        choices: [{
          index: 0,
          message: { role: "assistant", content: "I can answer without that oversized tool schema." },
          finish_reason: "stop",
        }],
      }), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const properties = Object.fromEntries(
      Array.from({ length: 1200 }, (_, index) => ["parameter_" + index, { type: "string" }]),
    );

    try {
      const response = await worker.fetch(
        new Request("https://example.test/v1/chat/completions", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({
            messages: [{ role: "user", content: "Use the available tools safely." }],
            tools: [{
              type: "function",
              function: {
                name: "large_schema_tool",
                description: "Tool with an intentionally oversized structural schema.",
                parameters: { type: "object", properties },
              },
            }],
            stream: false,
          }),
        }),
        makeEnv(run, { GROQ_API_KEY: "test-groq-key" }),
      );

      expect(response.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledOnce();
      const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
      const sent = JSON.parse(init.body as string) as { tools?: unknown[]; messages: unknown[] };
      expect(sent.tools).toBeUndefined();
      expect(JSON.stringify(sent).length).toBeLessThanOrEqual(9000);
      expect(run).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("does not call Groq for unrelated Cloudflare upstream errors", async () => {
    const run = vi.fn().mockRejectedValue(new Error("invalid model parameter"));
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    try {
      const response = await worker.fetch(
        new Request("https://example.test/v1/chat/completions", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ messages: [{ role: "user", content: "hello" }], stream: true }),
        }),
        makeEnv(run, { GROQ_API_KEY: "test-groq-key" }),
      );
      expect(response.status).toBe(502);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

});
