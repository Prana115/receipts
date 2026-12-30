import type { CheckedInsight, CheckedQuote, Interview } from "./types.ts";
import { voices } from "./verify.ts";

export function strength(insight: CheckedInsight, total: number): string {
  const n = voices(insight.support);
  if (n === 0) return "No evidence";
  if (n === 1) return `One voice out of ${total}`;
  return `Heard from ${n} of ${total}`;
}

/** Markdown for pasting into a doc. Only real words get in, and each says where it came from. */
export function toMarkdown(question: string, insights: CheckedInsight[], interviews: Interview[]): string {
  const title = new Map(interviews.map((i) => [i.id, i.title]));
  const lines = (quotes: CheckedQuote[]) =>
    quotes
      .filter((q) => q.verdict === "exact")
      .map((q) => `> "${q.found!.text}"\n> (${title.get(q.found!.interviewId)}, turn ${q.found!.turn + 1})\n`);

  const out = [`# ${question}\n`, `Based on ${interviews.length} interviews.\n`];
  for (const insight of insights) {
    out.push(`## ${insight.statement}\n`, `${strength(insight, interviews.length)}\n`, ...lines(insight.support));
    const against = lines(insight.against);
    if (against.length) out.push("Evidence against:\n", ...against);
  }
  return out.join("\n");
}

/** "How do people study?" becomes "how-do-people-study.md", which is safe on every system. */
export function reportFileName(question: string): string {
  const name = question
    .normalize("NFKD") // splits é into e and an accent, and the next line drops the accent
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
  return `${name || "report"}.md`;
}
