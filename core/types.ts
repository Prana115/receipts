export interface Turn {
  speaker: string;
  text: string;
}

export interface Interview {
  id: string;
  title: string;
  /** Everything this speaker says is a question or prompt, never evidence. */
  interviewer: string | null;
  turns: Turn[];
}

/** Where the model says a quote comes from. It is a claim until core/verify.ts has checked it. */
export interface Citation {
  interviewId: string;
  turn: number;
  quote: string;
}

export interface DraftInsight {
  statement: string;
  support: Citation[];
  against: Citation[];
}

export interface Draft {
  insights: DraftInsight[];
}

/** Character positions inside one turn. */
export interface Span {
  start: number;
  end: number;
}

export type Verdict =
  | "exact" // the participant said these words
  | "altered" // close, but not what was said
  | "interviewer" // said, but by the person asking the questions
  | "too_short" // would match almost anywhere, so it proves nothing
  | "missing"; // nobody said this

export interface CheckedQuote {
  verdict: Verdict;
  claimed: Citation;
  /** Where the words really are. Null when they are nowhere. */
  found: { interviewId: string; turn: number; spans: Span[]; text: string } | null;
  /** The words are real, but the model pointed at the wrong place. */
  moved: boolean;
}

export interface CheckedInsight {
  statement: string;
  support: CheckedQuote[];
  against: CheckedQuote[];
}
