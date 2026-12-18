import { describe, expect, it } from "vitest";
import worker, { type Env } from "../src/index";

const env: Env = {
  CF_ACCOUNT_ID: "test-account",
  CF_API_TOKEN: "test-cloudflare-token",
  ANDROIDHARNESS_API_KEY: "test-client-key",
};

const context = {} as ExecutionContext;

describe("AndroidHarness cybersecurity AI gateway", () => {
  it("exposes a simple health check without authentication", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/health"),
      env,
      context,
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
      env,
      context,
    );

    expect(response.status).toBe(401);
  });

  it("lists the single configured AndroidHarness model after authentication", async () => {
    const response = await worker.fetch(
      new Request("https://example.test/v1/models", {
        headers: { authorization: "Bearer test-client-key" },
      }),
      env,
      context,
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
      env,
      context,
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
      env,
      context,
    );

    expect(response.status).toBe(400);
  });
});
