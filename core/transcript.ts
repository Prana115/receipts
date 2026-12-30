import type { Interview, Turn } from "./types.ts";

const SPEAKER_LINE = /^\s*(?:\[?\d{1,2}:\d{2}(?::\d{2})?\]?\s*)?([\p{L}][\p{L}\p{N} .'’_-]{0,39}?)\s*:\s+(.*)$/u;
const INTERVIEWER_NAME = /^(interviewer|moderator|researcher|facilitator|host|q)$/i;

/**
 * Reads "Name: what they said" lines, with or without a leading timestamp. A line without a
 * speaker continues the one before it.
 */
export function parseTranscript(text: string): Turn[] {
  const turns: Turn[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const match = SPEAKER_LINE.exec(line);
    const last = turns.at(-1);
    if (match) turns.push({ speaker: match[1]!, text: match[2]! });
    else if (last) last.text += ` ${line}`;
    else turns.push({ speaker: "Unknown", text: line });
  }
  return turns.filter((t) => t.text.trim());
}

export function speakers(turns: Turn[]): string[] {
  return [...new Set(turns.map((t) => t.speaker))];
}

/** A guess the researcher can change: a telling name, or else whoever asks most of the questions. */
export function guessInterviewer(turns: Turn[]): string | null {
  const names = speakers(turns);
  if (names.length < 2) return null;
  const byName = names.find((n) => INTERVIEWER_NAME.test(n));
  if (byName) return byName;
  const share = (name: string) => {
    const own = turns.filter((t) => t.speaker === name);
    return own.filter((t) => t.text.includes("?")).length / own.length;
  };
  const best = names.reduce((a, b) => (share(b) > share(a) ? b : a));
  return share(best) > 0.5 ? best : null;
}

export function toInterview(id: string, title: string, text: string): Interview {
  const turns = parseTranscript(text);
  return { id, title, turns, interviewer: guessInterviewer(turns) };
}
