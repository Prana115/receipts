import { useEffect, useRef, useState } from "react";
import { reportFileName, strength, toMarkdown } from "../../core/report.ts";
import type { CheckedQuote, Interview, Span } from "../../core/types.ts";
import { useRealWords as acceptRealWords, voices } from "../../core/verify.ts";
import { downloadText } from "./download.ts";
import type { Project, ReviewedInsight } from "./project.ts";

interface Props {
  project: Project;
  onChange: (project: Project) => void;
  onClose: () => void;
}

export function Review({ project, onChange, onClose }: Props) {
  const { interviews, insights } = project;
  const [selected, setSelected] = useState<CheckedQuote | null>(
    () => insights[0]?.support.find((q) => q.found) ?? null,
  );
  const [message, setMessage] = useState("");
  const [leaving, setLeaving] = useState(false);
  const kept = insights.filter((i) => i.decision === "keep");
  const quotes = insights.flatMap((i) => [...i.support, ...i.against]);
  const failed = quotes.filter((q) => q.verdict !== "exact").length;

  function update(id: number, change: (insight: ReviewedInsight) => ReviewedInsight) {
    onChange({ ...project, insights: insights.map((i) => (i.id === id ? change(i) : i)) });
  }

  const report = () => toMarkdown(project.question, kept, interviews);

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(report());
      setMessage("Copied. Paste it into your report.");
    } catch {
      setMessage("Your browser blocked copying. Allow clipboard access and try again.");
    }
  }

  return (
    <div className="review">
      <header>
        <div>
          <h1>{project.question}</h1>
          <p>
            {interviews.length} interviews, {quotes.length} quotes checked,{" "}
            <strong>{failed === 0 ? "all of them real" : `${failed} did not hold up`}</strong>
          </p>
          {project.isSample && (
            <p className="notice">Sample project. The interviews are fictional, and the draft was written by hand to
              include the mistakes AI makes.</p>
          )}
        </div>
        <div className="actions">
          <button disabled={kept.length === 0} onClick={copyReport}>
            {kept.length === 0 ? "Keep an insight to export" : `Copy report (${kept.length} kept)`}
          </button>
          {kept.length > 0 && (
            <button className="quiet" onClick={() => downloadText(reportFileName(project.question), report())}>
              Download report
            </button>
          )}
          <button className="quiet" onClick={() => {
            if (project.isSample || leaving) onClose();
            else {
              setLeaving(true);
              setMessage("This deletes the project from this browser. Press again to confirm.");
            }
          }}>Start over</button>
          <p role="status">{message}</p>
        </div>
      </header>

      <main className="insights">
        {insights.length === 0 && <p>The model found no patterns. Try a narrower question or add interviews.</p>}
        {insights.map((insight) => (
          <Slip key={insight.id} insight={insight} interviews={interviews} selected={selected}
            onSelect={setSelected} onUpdate={(change) => update(insight.id, change)} />
        ))}
      </main>

      <Transcript interviews={interviews} selected={selected} onPick={(interviewId) => setSelected({
        verdict: "exact", moved: false, claimed: { interviewId, turn: 0, quote: "" },
        found: { interviewId, turn: 0, spans: [], text: "" },
      })} />
    </div>
  );
}

interface SlipProps {
  insight: ReviewedInsight;
  interviews: Interview[];
  selected: CheckedQuote | null;
  onSelect: (quote: CheckedQuote) => void;
  onUpdate: (change: (insight: ReviewedInsight) => ReviewedInsight) => void;
}

function Slip({ insight, interviews, selected, onSelect, onUpdate }: SlipProps) {
  const count = voices(insight.support);
  const list = (side: "support" | "against") => insight[side].map((quote, i) => (
    <QuoteLine key={i} quote={quote} interviews={interviews} isSelected={quote === selected} onSelect={onSelect}
      onFix={() => {
        const fixed = acceptRealWords(quote);
        onUpdate((now) => ({ ...now, [side]: now[side].map((q) => (q === quote ? fixed : q)) }));
        onSelect(fixed);
      }} />
  ));
  const decide = (decision: "keep" | "drop") =>
    onUpdate((now) => ({ ...now, decision: now.decision === decision ? "undecided" : decision }));

  return (
    <article className={`slip ${insight.decision}`}>
      <textarea aria-label="Insight" rows={2} value={insight.statement}
        onChange={(e) => onUpdate((now) => ({ ...now, statement: e.target.value }))} />
      <p className={`strength voices-${Math.min(count, 2)}`}>{strength(insight, interviews.length)}</p>
      <ul>{list("support")}</ul>
      {insight.against.length > 0 && <><h2>Evidence against</h2><ul>{list("against")}</ul></>}
      <div className="row">
        <button className={insight.decision === "keep" ? "" : "quiet"} aria-pressed={insight.decision === "keep"}
          disabled={count === 0} onClick={() => decide("keep")}>Keep</button>
        <button className={insight.decision === "drop" ? "" : "quiet"} aria-pressed={insight.decision === "drop"}
          onClick={() => decide("drop")}>Drop</button>
        {count === 0 && <span className="muted">Needs one real quote before you can keep it.</span>}
      </div>
    </article>
  );
}

const PROBLEM = {
  altered: "Not quite what was said",
  interviewer: "The interviewer said this, not the participant",
  too_short: "Too short to prove anything",
  missing: "Nobody said this",
};

function QuoteLine({ quote, interviews, isSelected, onSelect, onFix }: {
  quote: CheckedQuote;
  interviews: Interview[];
  isSelected: boolean;
  onSelect: (quote: CheckedQuote) => void;
  onFix: () => void;
}) {
  const { verdict, found } = quote;
  const text = verdict === "exact" ? found!.text : quote.claimed.quote;
  const source = found && interviews.find((i) => i.id === found.interviewId);
  return (
    <li className={`quote ${verdict}`}>
      {found ? (
        <button className="words" aria-pressed={isSelected} onClick={() => onSelect(quote)}>{text}</button>
      ) : (
        <span className="words">{text}</span>
      )}
      <span className="source">
        {verdict !== "exact" && <strong>{PROBLEM[verdict]}</strong>}
        {source && ` ${source.title}`}
        {verdict === "exact" && quote.moved && " (AI cited the wrong place, corrected)"}
      </span>
      {verdict === "altered" && (
        <span className="fix">
          Really said: <q>{found!.text}</q>
          <button className="quiet" onClick={onFix}>Use the real words</button>
        </span>
      )}
    </li>
  );
}

function Transcript({ interviews, selected, onPick }: {
  interviews: Interview[];
  selected: CheckedQuote | null;
  onPick: (interviewId: string) => void;
}) {
  const interview = interviews.find((i) => i.id === selected?.found?.interviewId) ?? interviews[0]!;
  const mark = useRef<HTMLLIElement>(null);
  const box = useRef<HTMLOListElement>(null);

  // Scroll only the transcript: scrollIntoView would drag the whole page along.
  useEffect(() => {
    if (mark.current && box.current) {
      const top = mark.current.offsetTop - box.current.clientHeight / 3;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      box.current.scrollTo({ top, behavior: calm ? "auto" : "smooth" });
    }
  }, [selected]);

  return (
    <aside aria-label="Transcript">
      <label>Transcript
        <select value={interview.id} onChange={(e) => onPick(e.target.value)}>
          {interviews.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
        </select>
      </label>
      <ol ref={box} tabIndex={0}>
        {interview.turns.map((turn, i) => {
          const here = selected?.found?.interviewId === interview.id && selected.found.turn === i;
          return (
            <li key={i} ref={here ? mark : undefined} className={turn.speaker === interview.interviewer ? "asked" : ""}>
              <strong>{turn.speaker}</strong> <Marked text={turn.text} spans={here ? selected.found!.spans : []} />
            </li>
          );
        })}
      </ol>
    </aside>
  );
}

function Marked({ text, spans }: { text: string; spans: Span[] }) {
  let at = 0;
  const out = spans.flatMap((s, i) => {
    const parts = [text.slice(at, s.start), <mark key={i}>{text.slice(s.start, s.end)}</mark>];
    at = s.end;
    return parts;
  });
  return <>{out}{text.slice(at)}</>;
}
