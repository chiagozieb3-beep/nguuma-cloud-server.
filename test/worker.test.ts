import { describe, expect, it, vi } from "vitest";
import worker, { type Env } from "../src/index";

const env: Env = {
  CF_ACCOUNT_ID: "test-account",
  CF_API_TOKEN: "test-cloudflare-token",
  ANDROIDHARNESS_API_KEY: "test-client-key",
};

describe("AndroidHarness cybersecurity AI gateway", () => {
  it("exposes a simple health check without authentication", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/health"),
      env
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      service: "androidharness-cyber-ai",
    });
  });

  it("rejects requests without the client API key", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/models"),
      env
    );

    expect(response.status).toBe(401);
  });

  it("lists the single configured AndroidHarness model after authentication", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/models", {
        headers: { authorization: "Bearer test-client-key" },
      }),
      env
    );

    const payload = (await response.json()) as {
      data: Array<{ id: string }>;
    };

    expect(response.status).toBe(200);
    expect(payload.data[0]?.id).toBe("androidharness-cyber-ai");
  });

  it("rejects an empty messages array", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: {
          authorization: "Bearer test-client-key",
          "content-type": "application/json",
        },
        body: JSON.stringify({ messages: [] }),
      }),
      env
    );

    expect(response.status).toBe(400);
  });

  it("rejects malformed JSON", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/chat/completions", {
        method: "POST",
        headers: {
          authorization: "Bearer test-client-key",
          "content-type": "application/json",
        },
        body: "{invalid",
      }),
      env
    );

    expect(response.status).toBe(400);
  });

  it("forwards chat requests with the configured model and system policy", async () => {
    let forwarded: Record<string, unknown> | undefined;
    vi.stubGlobal("fetch", async (_input: RequestInfo | URL, init?: RequestInit) => {
      forwarded = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return new Response(
        JSON.stringify({ id: "test-response", choices: [{ message: { role: "assistant", content: "Safe test response" } }] }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    try {
      const response = await worker.fetch(
        new Request("https://example.test/v1/chat/completions", {
          method: "POST",
          headers: {
            authorization: "Bearer test-client-key",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            model: "any-client-alias",
            messages: [{ role: "user", content: "How do I secure an APK?" }],
            max_tokens: 9000,
          }),
        }),
        env,
      );

      expect(response.status).toBe(200);
      expect(forwarded?.model).toBe("@cf/google/gemma-4-26b-a4b-it");
      expect(forwarded?.max_tokens).toBe(2048);
      const messages = forwarded?.messages as Array<{ role: string; content: string }>;
      expect(messages[0]?.role).toBe("system");
      expect(messages[0]?.content).toContain("authorized to test");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
