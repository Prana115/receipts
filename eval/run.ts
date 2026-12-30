/**
 * Measures the live model on the sample interviews. Costs money, so it only runs by hand:
 *   ANTHROPIC_API_KEY=... npm run eval -- 5
 * It uses the same checker as the app, so "exact" here means exact there.
 */
import Anthropic from "@anthropic-ai/sdk";
import { sampleInterviews, sampleQuestion } from "../core/sample.ts";
import type { Verdict } from "../core/types.ts";
import { checkDraft, voices } from "../core/verify.ts";
import { analyze } from "../server/analyze.ts";

const runs = Number(process.argv[2] ?? 3);
const client = new Anthropic();
const verdicts: Record<Verdict, number> = { exact: 0, altered: 0, interviewer: 0, too_short: 0, missing: 0 };
let quotes = 0;
let moved = 0;
let insights = 0;
let noEvidence = 0;
let foundDisagreement = 0;

for (let run = 1; run <= runs; run++) {
  const checked = checkDraft(await analyze(client, sampleQuestion, sampleInterviews), sampleInterviews);
  for (const insight of checked) {
    insights++;
    if (voices(insight.support) === 0) noEvidence++;
    for (const q of [...insight.support, ...insight.against]) {
      quotes++;
      verdicts[q.verdict]++;
      if (q.moved) moved++;
    }
  }
  // The interviews disagree about quiet (Theo needs silence, Jordan and Sana do not).
  // A good analysis reports at least one disagreement backed by a real quote.
  if (checked.some((i) => voices(i.against) > 0)) foundDisagreement++;
  console.log(`run ${run}: ${checked.length} insights`);
}

const percent = (n: number, of: number) => (of ? `${((100 * n) / of).toFixed(1)}%` : "n/a");
console.table({
  "quotes checked": quotes,
  ...Object.fromEntries(Object.entries(verdicts).map(([k, n]) => [k, `${n} (${percent(n, quotes)})`])),
  "cited in the wrong place": percent(moved, quotes),
  "insights left with no evidence": percent(noEvidence, insights),
  "runs that reported a disagreement": `${foundDisagreement} of ${runs}`,
});
