import { expect, it } from "vitest";
import { checkDraft } from "./verify.ts";
import { reportFileName, toMarkdown } from "./report.ts";
import { guessInterviewer, parseTranscript } from "./transcript.ts";
import { sampleDraft, sampleInterviews, sampleQuestion } from "./sample.ts";

it("reads speakers, timestamps and lines that carry on", () => {
  expect(parseTranscript("[00:12] Dr. Lee: Hello.\n\nAna: I said\nthis: and that\nBo : ok")).toEqual([
    { speaker: "Dr. Lee", text: "Hello." },
    { speaker: "Ana", text: "I said" },
    { speaker: "this", text: "and that" },
    { speaker: "Bo", text: "ok" },
  ]);
  expect(parseTranscript("Ana: One\ntwo three")).toEqual([{ speaker: "Ana", text: "One two three" }]);
  expect(parseTranscript("just some notes")).toEqual([{ speaker: "Unknown", text: "just some notes" }]);
});

it("guesses the interviewer by name, then by who asks the questions", () => {
  expect(guessInterviewer(parseTranscript("Moderator: Hi.\nAna: Why?"))).toBe("Moderator");
  expect(guessInterviewer(parseTranscript("Kim: Why?\nAna: Because.\nKim: And then?\nAna: Nothing."))).toBe("Kim");
  expect(guessInterviewer(parseTranscript("Kim: Yes.\nAna: No."))).toBeNull();
});

it("exports only words that were really said", () => {
  const report = toMarkdown(sampleQuestion, checkDraft(sampleDraft, sampleInterviews), sampleInterviews);
  expect(report).toContain('"did a full lap of every floor, and there was nothing"');
  expect(report).toContain("Heard from 3 of 4");
  expect(report).toContain("Evidence against:");
  expect(report).not.toContain("download that app today");
  expect(report).not.toContain("too noisy for you");
});

it("names the report after the question, whatever is in it", () => {
  expect(reportFileName(sampleQuestion)).toBe("how-do-commuter-students-find-somewhere-to-study-between-cla.md");
  expect(reportFileName("Why/when: café visits?")).toBe("why-when-cafe-visits.md");
  expect(reportFileName("../..")).toBe("report.md");
});
