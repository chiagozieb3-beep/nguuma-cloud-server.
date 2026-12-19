import { describe, expect, it, vi } from "vitest";
import worker, { type Env } from "../src/index";

function makeEnv(run = vi.fn()) {
  return {
    AI: { run },
    ANDROIDHARNESS_API_KEY: "test-client-key",
  } as unknown as Env;
}

function parseSse(responseText: string): Array<Record<string, unknown>> {
  return responseText
    .split("\n\n")
    .filter((event) => event.startsWith("data: ") && event !== "data: [DONE]")
    .map((event) => JSON.parse(event.slice(6)) as Record<string, unknown>);
}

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

  it("advertises the configured model and its tool capability", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/models", {
        headers: { authorization: "Bearer test-client-key" },
      }),
      makeEnv(),
    );
    const payload = (await response.json()) as {
      data: Array<{ id: string; supported_parameters?: string[] }>;
    };
    expect(response.status).toBe(200);
    expect(payload.data[0]?.id).toBe("androidharness-cyber-ai");
    expect(payload.data[0]?.supported_parameters).toContain("tools");
    expect(payload.data[0]?.supported_parameters).toContain("reasoning");
  });

  it("rejects an empty messages array", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: { authorization: "Bearer test-client-key", "content-type": "application/json" },
        body: JSON.stringify({ messages: [] }),
      }),
      makeEnv(),
    );
    expect(response.status).toBe(400);
  });

  it("rejects malformed JSON", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: { authorization: "Bearer test-client-key", "content-type": "application/json" },
        body: "{invalid",
      }),
      makeEnv(),
    );
    expect(response.status).toBe(400);
  });

  it("returns SSE text chunks when AndroidHarness requests streaming", async () => {
    const run = vi.fn().mockResolvedValue({
      id: "test-response",
      object: "chat.completion",
      choices: [{
        index: 0,
        message: {
          role: "assistant",
          content: "Safe test response",
          reasoning: "private reasoning",
          reasoning_content: "private reasoning content",
        },
        finish_reason: "stop",
      }],
    });
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: { authorization: "Bearer test-client-key", "content-type": "application/json" },
        body: JSON.stringify({
          model: "client-alias",
          messages: [{ role: "user", content: "How do I secure an APK?" }],
          max_tokens: 9000,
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
    expect(forwarded.max_tokens).toBe(2048);
    expect(forwarded.stream).toBe(false);
    const events = parseSse(await response.text());
    const first = events[0] as { choices: Array<{ delta: Record<string, unknown> }> };
    expect(first.choices[0]?.delta.content).toBe("Safe test response");
    expect(JSON.stringify(events)).not.toContain("private reasoning");
  });

  it("preserves tool-only completions and emits an AndroidHarness-compatible tool-call SSE event", async () => {
    const toolCall = {
      id: "call_test_123",
      type: "function",
      function: {
        name: "list_dir",
        arguments: "{\"path\":\".\"}",
      },
    };
    const run = vi.fn().mockResolvedValue({
      id: "tool-response",
      object: "chat.completion",
      choices: [{
        index: 0,
        message: { role: "assistant", content: null, tool_calls: [toolCall] },
        finish_reason: "tool_calls",
      }],
    });
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: { authorization: "Bearer test-client-key", "content-type": "application/json" },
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
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const responseText = await response.text();
    const events = parseSse(responseText);
    const first = events[0] as {
      choices: Array<{ delta: { tool_calls: Array<{ index: number; id: string; function: { name: string; arguments: string } }> } }>;
    };
    expect(first.choices[0]?.delta.tool_calls[0]).toEqual({
      ...toolCall,
      index: 0,
    });
    const final = events[1] as { choices: Array<{ finish_reason: string }> };
    expect(final.choices[0]?.finish_reason).toBe("tool_calls");
    expect(responseText).not.toContain("upstream_empty_response");
  });

  it("keeps non-streaming JSON compatibility for clients that explicitly request it", async () => {
    const run = vi.fn().mockResolvedValue({
      id: "json-response",
      choices: [{ message: { role: "assistant", content: "JSON response" }, finish_reason: "stop" }],
    });
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: { authorization: "Bearer test-client-key", "content-type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: "hello" }], stream: false }),
      }),
      makeEnv(run),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect((await response.json() as { choices: Array<{ message: { content: string } }> }).choices[0]?.message.content)
      .toBe("JSON response");
  });

  it("normalizes Workers AI response-string fallbacks for streaming clients", async () => {
    const run = vi.fn().mockResolvedValue({
      response: "Fallback answer",
      usage: { prompt_tokens: 5, completion_tokens: 3, total_tokens: 8 },
    });
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: { authorization: "Bearer test-client-key", "content-type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: "hello" }], stream: true }),
      }),
      makeEnv(run),
    );

    expect(response.status).toBe(200);
    const events = parseSse(await response.text());
    const first = events[0] as { choices: Array<{ delta: { content: string } }> };
    expect(first.choices[0]?.delta.content).toBe("Fallback answer");
  });

  it("returns a server error if the AI binding throws", async () => {
    const run = vi.fn().mockRejectedValue(new Error("AI unavailable"));
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: { authorization: "Bearer test-client-key", "content-type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: "hello" }] }),
      }),
      makeEnv(run),
    );
    expect(response.status).toBe(502);
  });
});
