import { describe, expect, it } from "vitest";
import { sampleDraft, sampleInterviews } from "./sample.ts";
import { toInterview } from "./transcript.ts";
import { checkDraft, checkQuote, useRealWords, voices } from "./verify.ts";

const interviews = [
  toInterview("a", "A", `
Interviewer: So you find the app confusing?
Ana: I would never pay for it. It’s fine, I guess, but the search is slow.
Ana: Then I gave up after ten minutes and in the end I just called them instead.`),
  toInterview("b", "B", `
Interviewer: And you?
Bo: The search is slow, yes.`),
];
const check = (quote: string, interviewId = "a", turn = 1) => checkQuote({ interviewId, turn, quote }, interviews);

describe("checkQuote", () => {
  it("accepts the participant's words and marks where they are", () => {
    const q = check("but the search is slow");
    expect(q.verdict).toBe("exact");
    const { start, end } = q.found!.spans[0]!;
    expect(interviews[0]!.turns[1]!.text.slice(start, end)).toBe("but the search is slow");
  });

  it("ignores case, punctuation and curly quotes", () => {
    expect(check("it's fine I guess").verdict).toBe("exact");
  });

  it("allows a gap marked with an ellipsis, only in the right order", () => {
    expect(check("I gave up … I just called them", "a", 2).verdict).toBe("exact");
    expect(check("I just called them … I gave up", "a", 2).verdict).not.toBe("exact");
  });

  it("does not accept a quote with a dropped 'never', and shows the real words", () => {
    const q = check("I would pay for it");
    expect(q.verdict).toBe("altered");
    expect(q.found!.text).toBe("I would never pay for it");
  });

  it("rejects words nobody said", () => {
    expect(check("I recommend this to all of my friends").verdict).toBe("missing");
  });

  it("does not treat the interviewer's question as evidence", () => {
    expect(check("you find the app confusing", "a", 0).verdict).toBe("interviewer");
  });

  it("finds real words that were cited in the wrong place", () => {
    const q = check("I just called them instead", "b", 1);
    expect(q).toMatchObject({ verdict: "exact", moved: true, found: { interviewId: "a", turn: 2 } });
  });

  it("refuses a quote too short to prove anything", () => {
    expect(check("the search").verdict).toBe("too_short");
  });

  it("survives a citation to an interview or turn that does not exist", () => {
    expect(check("but the search is slow", "zzz", 99).verdict).toBe("exact");
    expect(check("completely made up words here", "zzz", -1).verdict).toBe("missing");
  });
});

describe("voices", () => {
  it("counts people, not quotes", () => {
    const twiceAna = [check("I would never pay for it"), check("the search is slow")];
    expect(voices(twiceAna)).toBe(1);
    expect(voices([...twiceAna, check("The search is slow, yes", "b", 1)])).toBe(2);
  });

  it("counts an altered quote only after a person switches to the real words", () => {
    const altered = check("I would pay for it");
    expect(voices([altered])).toBe(0);
    expect(voices([useRealWords(altered)])).toBe(1);
  });
});

describe("the sample project", () => {
  it("shows every kind of verdict", () => {
    const insights = checkDraft(sampleDraft, sampleInterviews);
    const seen = insights.map((i) => i.support.map((q) => q.verdict));
    expect(seen).toEqual([
      ["exact", "exact", "exact"],
      ["exact", "exact"],
      ["altered", "missing"],
      ["interviewer"],
      ["exact", "exact"],
      ["exact"],
    ]);
    expect(insights[1]!.support[1]!.moved).toBe(true);
    expect(insights.flatMap((i) => i.against).every((q) => q.verdict === "exact")).toBe(true);
  });
});
