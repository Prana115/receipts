import type { CheckedInsight, CheckedQuote, Citation, Draft, Interview, Span } from "./types.ts";

/**
 * Checks what the model claims against what people said. There is no AI in this file, on purpose:
 * the thing that checks the model has to be something you can read, test and trust.
 */

const MIN_WORDS = 3;
/** At least this share of the words must line up before we call it a misquote and not an invention. */
const ALTERED_AT = 0.7;

interface Word extends Span {
  value: string;
}

/** Words with their positions. Case, punctuation and curly quotes do not count as differences. */
function words(text: string): Word[] {
  return [...text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)].map((m) => ({
    value: m[0].toLowerCase().replaceAll("’", "'"),
    start: m.index,
    end: m.index + m[0].length,
  }));
}

/** "I gave up … I just called" is two pieces that must both appear, in that order. */
function pieces(quote: string): string[][] {
  return quote
    .split(/\[?(?:\.{3}|…)\]?/)
    .map((piece) => words(piece).map((w) => w.value))
    .filter((piece) => piece.length > 0);
}

function indexOfSequence(haystack: Word[], needle: string[], from: number): number {
  for (let i = from; i + needle.length <= haystack.length; i++) {
    if (needle.every((value, k) => haystack[i + k]!.value === value)) return i;
  }
  return -1;
}

function findExact(text: Word[], quote: string[][]): Span[] | null {
  const spans: Span[] = [];
  let from = 0;
  for (const piece of quote) {
    const at = indexOfSequence(text, piece, from);
    if (at < 0) return null;
    from = at + piece.length;
    spans.push({ start: text[at]!.start, end: text[from - 1]!.end });
  }
  return spans;
}

/**
 * The stretch of the text that needs the fewest word edits to become the quote (Sellers'
 * algorithm). It is edit distance, except the match may start and end anywhere in the text.
 */
function findClosest(text: Word[], quote: string[]): { similarity: number; span: Span } | null {
  const n = quote.length;
  // For each prefix of the quote: the cheapest way to match it ending here, and where that began.
  let cost = Array.from({ length: n + 1 }, (_, i) => i);
  let begin = new Array<number>(n + 1).fill(0);
  let best: { cost: number; begin: number; end: number } | null = null;

  for (let j = 1; j <= text.length; j++) {
    const nextCost = [0];
    const nextBegin = [j];
    for (let i = 1; i <= n; i++) {
      const options = [
        { cost: cost[i - 1]! + (text[j - 1]!.value === quote[i - 1] ? 0 : 1), begin: begin[i - 1]! },
        { cost: cost[i]! + 1, begin: begin[i]! }, // a word in the text that the quote left out
        { cost: nextCost[i - 1]! + 1, begin: nextBegin[i - 1]! }, // a word the quote added
      ];
      const cheapest = options.reduce((a, b) => (b.cost < a.cost ? b : a));
      nextCost.push(cheapest.cost);
      nextBegin.push(cheapest.begin);
    }
    cost = nextCost;
    begin = nextBegin;
    if (!best || cost[n]! < best.cost) best = { cost: cost[n]!, begin: begin[n]!, end: j };
  }
  if (!best || best.begin >= best.end) return null;
  return {
    similarity: 1 - best.cost / n,
    span: { start: text[best.begin]!.start, end: text[best.end - 1]!.end },
  };
}

export function checkQuote(claimed: Citation, interviews: Interview[]): CheckedQuote {
  const quote = pieces(claimed.quote);
  const flat = quote.flat();
  if (flat.length < MIN_WORDS) return { verdict: "too_short", claimed, found: null, moved: false };

  const isCited = (t: { interviewId: string; turn: number }) =>
    t.interviewId === claimed.interviewId && t.turn === claimed.turn;
  const turns = interviews
    .flatMap((interview) =>
      interview.turns.map((turn, index) => ({
        interviewId: interview.id,
        turn: index,
        text: turn.text,
        words: words(turn.text),
        asked: turn.speaker === interview.interviewer,
      })),
    )
    // Look where the model pointed first, then in the same interview, then everywhere else.
    .sort((a, b) => rank(a) - rank(b));
  function rank(t: { interviewId: string; turn: number }) {
    return isCited(t) ? 0 : t.interviewId === claimed.interviewId ? 1 : 2;
  }

  const result = (verdict: CheckedQuote["verdict"], t: (typeof turns)[number], spans: Span[]): CheckedQuote => ({
    verdict,
    claimed,
    moved: !isCited(t),
    found: {
      interviewId: t.interviewId,
      turn: t.turn,
      spans,
      text: spans.map((s) => t.text.slice(s.start, s.end)).join(" … "),
    },
  });

  let askedMatch: CheckedQuote | null = null;
  for (const t of turns) {
    const spans = findExact(t.words, quote);
    if (!spans) continue;
    if (!t.asked) return result("exact", t, spans);
    askedMatch ??= result("interviewer", t, spans);
  }
  if (askedMatch) return askedMatch;

  let closest: { similarity: number; result: CheckedQuote } | null = null;
  for (const t of turns) {
    if (t.asked) continue;
    const match = findClosest(t.words, flat);
    if (match && match.similarity >= ALTERED_AT && match.similarity > (closest?.similarity ?? 0)) {
      closest = { similarity: match.similarity, result: result("altered", t, [match.span]) };
    }
  }
  return closest?.result ?? { verdict: "missing", claimed, found: null, moved: false };
}

export function checkDraft(draft: Draft, interviews: Interview[]): CheckedInsight[] {
  return draft.insights.map((insight) => ({
    statement: insight.statement,
    support: insight.support.map((c) => checkQuote(c, interviews)),
    against: insight.against.map((c) => checkQuote(c, interviews)),
  }));
}

/**
 * How many different people back this up. Counts people and not quotes, because one talkative
 * participant is still one participant. Altered quotes do not count until a person fixes them:
 * dropping a single "not" is a small edit and the opposite meaning.
 */
export function voices(quotes: CheckedQuote[]): number {
  return new Set(quotes.filter((q) => q.verdict === "exact").map((q) => q.found!.interviewId)).size;
}

/** The researcher read an altered quote and chose the words that were really said. */
export function useRealWords(quote: CheckedQuote): CheckedQuote {
  if (quote.verdict !== "altered" || !quote.found) return quote;
  return { ...quote, verdict: "exact" };
}
