import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { sampleDraft, sampleInterviews, sampleQuestion } from "../core/sample.ts";
import { analyze, AnalysisError, toPrompt } from "./analyze.ts";
import { buildApp } from "./app.ts";

const payload = { question: sampleQuestion, interviews: sampleInterviews };

describe("POST /api/analyze", () => {
  it("returns the draft", async () => {
    const response = await buildApp(async () => sampleDraft).inject({ method: "POST", url: "/api/analyze", payload });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(sampleDraft);
  });

  it("explains bad input, a missing key and a model failure in plain words", async () => {
    const post = (app: ReturnType<typeof buildApp>, body: object) =>
      app.inject({ method: "POST", url: "/api/analyze", payload: body });

    const empty = await post(buildApp(async () => sampleDraft), { ...payload, question: " " });
    expect([empty.statusCode, empty.json().message]).toEqual([400, "Write a research question first."]);

    expect((await post(buildApp(null), payload)).statusCode).toBe(503);

    const busy = await post(buildApp(async () => { throw new AnalysisError(429, "Wait a minute."); }), payload);
    expect([busy.statusCode, busy.json().message]).toEqual([429, "Wait a minute."]);
  });
});

describe("analyze", () => {
  /** The real SDK with a fake network, so the request and the parsing are the real ones. */
  function clientReturning(status: number, body: object) {
    const fetch = vi.fn(async (_url: unknown, _init?: RequestInit) =>
      new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));
    return { client: new Anthropic({ apiKey: "test", maxRetries: 0, fetch: fetch as typeof globalThis.fetch }), fetch };
  }
  const message = (stop_reason: string, text: string) => ({
    id: "m", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason, stop_sequence: null,
    content: text ? [{ type: "text", text }] : [], usage: { input_tokens: 1, output_tokens: 1 },
  });

  it("asks for structured output and reads it", async () => {
    const { client, fetch } = clientReturning(200, message("end_turn", JSON.stringify(sampleDraft)));
    expect(await analyze(client, sampleQuestion, sampleInterviews)).toEqual(sampleDraft);
    const sent = JSON.parse(String(fetch.mock.calls[0]![1]!.body));
    expect(sent.output_config.format.type).toBe("json_schema");
  });

  it.each([
    [200, message("refusal", ""), 422],
    [200, message("max_tokens", '{"insights": ['), 502],
    [429, { type: "error", error: { type: "rate_limit_error", message: "slow down" } }, 429],
    [401, { type: "error", error: { type: "authentication_error", message: "bad key" } }, 500],
  ])("turns API status %i into a message for people", async (status, body, expected) => {
    const { client } = clientReturning(status, body);
    await expect(analyze(client, sampleQuestion, sampleInterviews)).rejects.toMatchObject({ status: expected });
  });

  it("does not send participants' names", () => {
    const prompt = toPrompt(sampleQuestion, sampleInterviews);
    expect(prompt).toContain("[1] Participant: Yesterday.");
    expect(prompt).not.toMatch(/Maya|Jordan|Sana|Theo/);
  });
});
