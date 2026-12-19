import { describe, expect, it, vi } from "vitest";
import worker, { type Env } from "../src/index";

function makeEnv(run = vi.fn()) {
  return {
    AI: { run },
    ANDROIDHARNESS_API_KEY: "test-client-key",
  } as unknown as Env;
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

  it("lists the single configured AndroidHarness model after authentication", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/models", {
        headers: { authorization: "Bearer test-client-key" },
      }),
      makeEnv(),
    );
    const payload = (await response.json()) as { data: Array<{ id: string }> };
    expect(response.status).toBe(200);
    expect(payload.data[0]?.id).toBe("androidharness-cyber-ai");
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

  it("calls the native AI binding with the selected model and cybersecurity policy", async () => {
    const run = vi.fn().mockResolvedValue({
      id: "test-response",
      object: "chat.completion",
      choices: [{ index: 0, message: { role: "assistant", content: "Safe test response", reasoning: "private reasoning", reasoning_content: "private reasoning content" }, finish_reason: "stop" }],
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
    expect(run).toHaveBeenCalledOnce();
    expect(run.mock.calls[0]?.[0]).toBe("@cf/google/gemma-4-26b-a4b-it");
    const forwarded = run.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(forwarded.max_tokens).toBe(2048);
    expect(forwarded.stream).toBe(false);
    const messages = forwarded.messages as Array<{ role: string; content: string }>;
    expect(messages[0]?.role).toBe("system");
    expect(messages[0]?.content).toContain("authorized to test");
    const output = await response.json() as { choices: Array<{ message: Record<string, unknown> }> };
    expect(output.choices[0]?.message.content).toBe("Safe test response");
    expect(output.choices[0]?.message.reasoning).toBeUndefined();
    expect(output.choices[0]?.message.reasoning_content).toBeUndefined();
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
