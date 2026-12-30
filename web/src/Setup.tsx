import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { sampleDraft, sampleInterviews, sampleQuestion } from "../../core/sample.ts";
import { speakers, toInterview } from "../../core/transcript.ts";
import type { Draft, Interview } from "../../core/types.ts";
import { checkDraft } from "../../core/verify.ts";
import { review, type Project } from "./project.ts";

export function Setup({ onReady }: { onReady: (project: Project) => void }) {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [question, setQuestion] = useState("");
  const [pasted, setPasted] = useState("");
  const [live, setLive] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    fetch("api/status")
      .then((r) => r.json() as Promise<{ live: boolean }>)
      .then((s) => setLive(s.live), () => setLive(false));
  }, []);

  function add(title: string, text: string) {
    const interview = toInterview(crypto.randomUUID(), title, text);
    if (interview.turns.length === 0) return setProblem(`${title} has no text in it.`);
    setProblem("");
    setInterviews((all) => [...all, interview]);
  }

  async function addFiles(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    for (const file of input.files ?? []) add(file.name.replace(/\.\w+$/, ""), await file.text());
    input.value = "";
  }

  function addPasted() {
    add(`Interview ${interviews.length + 1}`, pasted);
    setPasted("");
  }

  function openSample() {
    onReady({
      question: sampleQuestion,
      interviews: sampleInterviews,
      insights: review(checkDraft(sampleDraft, sampleInterviews)),
      isSample: true,
    });
  }

  async function analyze(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      const response = await fetch("api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, interviews }),
      });
      const body = (await response.json()) as Draft & { message?: string };
      if (!response.ok) throw new Error(body.message ?? "Something went wrong. Try again.");
      onReady({ question, interviews, insights: review(checkDraft(body, interviews)), isSample: false });
    } catch (e) {
      setProblem(e instanceof TypeError ? "Could not reach the server. Try again." : (e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="setup">
      <h1>Every insight shows its receipts</h1>
      <p className="lede">
        AI reads your interviews and drafts the patterns. Then plain code checks each quote against the transcript,
        so you can see what people really said, and what they did not.
      </p>
      <p><button onClick={openSample}>Open the sample project</button></p>

      <h2>Use your own interviews</h2>
      {live === false && (
        <p className="notice">This copy has no Claude API key, so it cannot read new interviews. The sample works fully.</p>
      )}
      <form onSubmit={analyze}>
        <label>What do you want to find out?
          <input value={question} onChange={(e) => setQuestion(e.target.value)} required maxLength={300}
            placeholder="How do people decide which bank to open an account with?" />
        </label>
        <label>Transcripts as text files
          <input type="file" accept=".txt,.md,text/plain" multiple onChange={addFiles} />
        </label>
        <label>Or paste one
          <textarea rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)}
            placeholder={"Interviewer: When did you last…\nAna: Yesterday, because…"} />
        </label>
        <button type="button" className="quiet" disabled={!pasted.trim()} onClick={addPasted}>Add this transcript</button>

        {interviews.length > 0 && (
          <ul className="interviews">
            {interviews.map((interview) => (
              <li key={interview.id}>
                <span><strong>{interview.title}</strong>, {interview.turns.length} turns</span>
                <label>Who asks the questions?
                  <select value={interview.interviewer ?? ""} onChange={(e) =>
                    setInterviews((all) => all.map((i) => i.id === interview.id ? { ...i, interviewer: e.target.value || null } : i))}>
                    <option value="">Nobody</option>
                    {speakers(interview.turns).map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
                <button type="button" className="quiet"
                  onClick={() => setInterviews((all) => all.filter((i) => i.id !== interview.id))}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        {problem && <p role="alert" className="error">{problem}</p>}
        <button disabled={busy || !live || interviews.length === 0}>
          {busy ? "Reading the interviews…" : "Find patterns"}
        </button>
        <p className="muted">
          Interviews are sent to the Claude API to be read. Speaker labels are left out, but names inside what people
          said are not, so remove those first. Nothing is stored on the server.
        </p>
      </form>
    </main>
  );
}
