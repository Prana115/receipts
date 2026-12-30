import Anthropic from "@anthropic-ai/sdk";
import { analyze } from "./analyze.ts";
import { buildApp } from "./app.ts";

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;
const app = buildApp(client && ((question, interviews) => analyze(client, question, interviews)));

const port = Number(process.env.PORT ?? 3000);
await app.listen({ port, host: process.env.HOST ?? "127.0.0.1" });
console.log(`Receipts is at http://localhost:${port}${client ? "" : " (sample only: ANTHROPIC_API_KEY is not set)"}`);
