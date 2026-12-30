# Receipts

AI synthesis of user interviews where every insight has to show its evidence. Claude drafts the patterns. Then plain code, with no AI in it, checks each quote against the transcript and tells you which ones are real.

![An insight with a misquote and an invented quote, next to the transcript with the real words highlighted](docs/review.png)

In the screenshot, the draft claims students "would check it every time". The participant said "I would **not** check it every time". One lost word turns a finding upside down, and it reads perfectly well either way.

## The problem

Reading ten interviews takes days, so researchers and product managers paste transcripts into AI tools. The summary that comes back sounds right. It may also contain quotes nobody said, treat the interviewer's own question as an answer, or call something a pattern because one person said it three times. Checking by hand takes nearly as long as doing the work, so people skip it.

Receipts makes checking the default, and quick.

## Try it

You need Node 22.18 or newer.

```sh
npm ci
npm run build
npm start        # http://localhost:3000
```

Choose **Open the sample project**. It works without an API key: the interviews are fictional, and the draft was written by hand to include the mistakes AI can make. To analyze your own transcripts, start the server with `ANTHROPIC_API_KEY` set.

## What gets checked

| The quote | What happens |
|---|---|
| Matches the participant's words | Counts as evidence. If the AI pointed at the wrong place, the citation is corrected. |
| Is close, but words changed | Does not count. You see the real words and can choose to use them. |
| Was said by the interviewer | Does not count. A question is not an answer. |
| Has fewer than three words | Does not count. It would match almost anywhere. |
| Is nowhere in the interviews | Struck out. |

An insight is labelled by how many **people** support it, not how many quotes, and one with no real quote cannot be kept. The exported report contains only words that were really said.

## How it works

```mermaid
flowchart LR
    T[Transcripts] --> P[Split into numbered turns]
    P --> C[Claude drafts insights with citations]
    C --> V[verify.ts checks every quote]
    P --> V
    V --> R[A person keeps, edits or drops]
    R --> M[Markdown report]
```

The heart of it is [`core/verify.ts`](core/verify.ts). It compares words, ignoring case and punctuation. When there is no exact match, it finds the closest passage with Sellers' algorithm: edit distance, except the match can start and end anywhere in the text.

## Decisions worth explaining

| Decision | Why | What it costs |
|---|---|---|
| Check with code, not with a second AI | A checker you can read and test gives the same answer every time. | It proves the words are real, not that they support the insight. That judgment stays with the person. |
| Never accept a near match automatically | "Not" is one word. A similarity score cannot tell a harmless slip from a reversed meaning. | One extra click on harmless slips. |
| Always ask the model for evidence against | It is easy to find support for any claim. Disagreement is often the more useful finding. | Longer answers. |
| Store projects in the browser only | Interviews are private. What the server never keeps, it cannot leak. | No sharing between teammates yet. |
| Structured output from the Claude API | The answer always arrives in the shape the checker expects, or as a clear error. | Tied to a provider that supports it. |

## Tests and evaluation

`npm test` covers the checker, the transcript reader, the API and the failure cases. It uses the real Claude SDK with a fake network, so it costs nothing.

`npm run eval -- 5` runs the live model on the sample interviews five times and reports the share of quotes that were exact, altered or invented, and whether it noticed that the participants disagree. It needs an API key and costs money. **It has not been run yet, so there are no results to report.**

## Known limits

- A real quote can still be used to support the wrong conclusion.
- Participants' names are left out of what is sent to the model only where they label a turn. Names inside the conversation are not removed.
- Transcripts must have a speaker name at the start of each turn.

Built with TypeScript, React, Fastify, Zod, Vitest and the Claude API.

Built by Prana with assistance from Claude Code.
