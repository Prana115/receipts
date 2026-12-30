import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import { z } from "zod";
import type { Draft, Interview } from "../core/types.ts";
import { AnalysisError } from "./analyze.ts";

const Body = z.object({
  question: z.string().trim().min(1, "Write a research question first.").max(300),
  interviews: z
    .array(
      z.object({
        id: z.string().regex(/^[\w-]{1,40}$/),
        title: z.string().max(200),
        interviewer: z.string().max(60).nullable(),
        turns: z.array(z.object({ speaker: z.string().max(60), text: z.string().max(20_000) })).min(1).max(2_000),
      }),
    )
    .min(1, "Add at least one interview.")
    .max(20),
});

export type Analyze = (question: string, interviews: Interview[]) => Promise<Draft>;

/** Holds nothing: interviews pass through to the model and are never written down or logged. */
export function buildApp(analyze: Analyze | null) {
  const app = Fastify({ bodyLimit: 2_000_000 });

  app.get("/api/status", () => ({ live: analyze !== null }));

  app.post("/api/analyze", async (request, reply) => {
    if (!analyze) {
      return reply.code(503).send({ message: "This copy has no Claude API key, so only the sample works." });
    }
    const body = Body.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: body.error.issues[0]?.message ?? "Check the interviews and try again." });
    }
    try {
      return await analyze(body.data.question, body.data.interviews);
    } catch (error) {
      if (error instanceof AnalysisError) return reply.code(error.status).send({ message: error.message });
      throw error;
    }
  });

  const dist = fileURLToPath(new URL("../web/dist", import.meta.url));
  if (existsSync(dist)) void app.register(fastifyStatic, { root: dist });
  return app;
}
