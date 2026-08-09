# Debrief — The AI Cohort Interview Agent

**Build the interviewer, not the interview.**

Debrief is a live, adaptive technical interviewer for graduates of The AI Cohort — a
31-day enterprise AI engineering program covering RAG, vector databases, prompt
engineering, agentic AI, MCP, deployment, and production AI systems. It conducts a real
conversational interview, personalized to each candidate's actual mission history, and
produces structured, actionable feedback at the end.

---

## Problem

After 31 days of building real systems, a cohort graduate should be able to *defend*
their engineering decisions out loud — not just recognize the right answer on a quiz.
Static question banks and multiple-choice quizzes can't test that. Someone needs to sit
across from the candidate, listen to what they say, and push back.

## Solution

Debrief loads a candidate's real cohort record — completed missions, attempts, skipped
topics, and engagement signals — and uses that record to plan and conduct a genuine
technical interview. It asks an opening question grounded in something the candidate
actually built, evaluates the answer along five dimensions, and decides in real time
whether to go deeper, challenge an assumption, ask for a comparison, or move to a new
topic. It never pretends the candidate mastered something they skipped, and it never
repeats a question. At the end, it produces a feedback report tied to what was actually
discussed — not a generic template.

## Key Features

- **Conversational, not scripted.** One question at a time; no multiple choice, no fixed
  list. The agent decides its next move after every answer.
- **Personalization engine.** Interview plan is built from the candidate's own
  `missions` and `signals` — first-try passes, multi-attempt struggles, and skipped
  topics all shape what gets asked and how.
- **Adaptive follow-ups.** Every follow-up question references the candidate's previous
  answer. Difficulty moves up when a candidate demonstrates strength and down when they
  struggle.
- **Minimum coverage guarantees.** The agent will not conclude the interview until at
  least 8 questions have been asked across at least 4 distinct curriculum days — this is
  enforced in code, not just prompted for.
- **Structured, validated AI outputs.** Every model call that feeds application logic
  (question generation, answer evaluation, feedback) is JSON-only and validated against
  a Zod schema, with an automatic repair retry on the first failure.
- **Exact API contract compliance.** A single `POST /api/interview` endpoint implements
  the request/response shapes defined in the Technical Specification exactly.

## Architecture

```
Candidate Context Loader   -> loads candidate.json data for the session
Curriculum Retriever       -> resolves only the relevant day's detail per turn
                               (never sends the full 31-day curriculum to the model)
Interview Planner          -> ranks the candidate's mission days into an interview plan
Question Generator         -> produces the next single question + metadata
Answer Evaluator           -> scores each answer (correctness, depth, clarity,
                               practical understanding, engineering reasoning)
Follow-up Decision Engine  -> chooses FOLLOW_UP / CLARIFY / CHALLENGE / CONTRAST /
                               MOVE_TOPIC / DIFFICULTY_UP / DIFFICULTY_DOWN / CONCLUDE
Interview State Manager    -> explicit structured state per sessionId (in-memory)
Feedback Generator         -> produces the final structured feedback report
```

All of the above lives in `src/lib/engine.ts`, orchestrated from the single API route in
`src/app/api/interview/route.ts`.

### Why no vector database

The curriculum is 31 short, well-structured JSON records — small enough that a simple
in-memory lookup (`src/lib/data.ts`) is faster and more reliable than adding embedding
infrastructure for a hackathon MVP. The "retrieval" that matters here is *behavioral*:
on every turn we resolve just the current topic's detail and a short rolling window of
recent Q&A, rather than dumping the entire curriculum into the prompt.

## AI Agent Flow

1. **Start** — candidate JSON arrives with a `sessionId`. The planner ranks the
   candidate's completed missions (strong -> attempted -> weak -> skipped) into an
   interview plan. The first question is generated from the top-ranked topic.
2. **Each turn** — the candidate's answer is recorded, then evaluated by the Answer
   Evaluator into a structured score (0-100 across five dimensions, plus missing
   concepts / misconceptions / recommended next action).
3. **Decision** — the Follow-up Decision Engine reads that evaluation plus the running
   interview state (topics covered, days covered, difficulty, follow-up count on the
   current topic) and either stays on the current topic for a deeper probe or moves to
   a new plan topic.
4. **Conclusion check** — before ending, the engine verifies `questions >= 8` and
   `distinct days >= 4`. If not met, the interview continues regardless of what the
   model would otherwise prefer.
5. **Feedback** — once concluded, the Feedback Generator is given the full transcript
   plus every internal evaluation and produces the final structured report.

## Personalization Strategy

| Signal in `candidates.json` | Effect on the interview |
|---|---|
| Mission passed, 1 attempt | Ranked as a "strong" topic — used for confident opening/deeper questions |
| Mission passed, 3+ attempts | Ranked as a "weak" topic — used to probe fundamentals |
| Mission skipped | Never referenced as if completed; only used to confirm the gap exists |
| `signals.missionsFirstTry` / `commitDays` | Included in every prompt as engagement context |

## API

Single endpoint, per the Technical Specification:

```
POST /api/interview
```

**Start a session**
```json
{ "sessionId": "abc-123", "candidate": { ...candidate.json shape... } }
-> { "reply": "Welcome. Let's begin your interview.", "done": false }
```

**Conversation turn**
```json
{ "sessionId": "abc-123", "message": "..." }
-> { "reply": "...", "done": false }
```

**Completion**
```json
-> {
  "reply": "Interview completed.",
  "done": true,
  "feedback": { "summary": "...", "strengths": [...], "gaps": [...], "next": [...] }
}
```

Responses also include a small additive `meta` object (`questionNumber`, `daysCovered`,
`topicsCovered`, `difficulty`) used only by the frontend progress bar — it is not part
of, and never replaces, the required contract fields above.

A secondary helper endpoint, `GET /api/candidates`, lists the synthetic candidate roster
for the selection screen. It is not part of the required contract.

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS 4
- **Backend:** Next.js API routes (same project, same deploy)
- **AI:** Google Gemini API via `@google/genai`, model configurable through env vars
- **Validation:** Zod, for both the HTTP request bodies and every structured AI output
- **State:** In-memory session map, keyed by `sessionId` (no database required)

## Setup

```bash
npm install
cp .env.local.example .env.local
# edit .env.local and set AI_API_KEY
npm run dev
```

Open http://localhost:3000.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `AI_API_KEY` | Yes | Google Gemini API key. Server-side only, never sent to the client. Get one at [aistudio.google.com/apikey](https://aistudio.google.com/apikey). `GEMINI_API_KEY` also works as a fallback name. |
| `AI_MODEL` | No | Model string to use. Defaults to `gemini-2.5-flash`. |
| `AI_MAX_TOKENS` | No | Max output tokens per model call. Defaults to `1500`. |

## Running Locally

```bash
npm run dev       # http://localhost:3000
npm run build     # production build
npm run start     # run the production build
```

## Deployment

Deploys as a standard Next.js app (Vercel, or any Node host). Set `AI_API_KEY` (and
optionally `AI_MODEL`) in the deployment environment's variables. No database,
authentication, or additional infrastructure is required.

> Note: the in-memory session store is per-process. On a serverless platform that spins
> up multiple isolated instances, a session could in principle land on a different
> instance between requests. For a single-instance deployment or a hackathon demo this
> is not an issue; a production deployment behind a multi-instance autoscaler would swap
> `src/lib/store.ts` for a shared store (e.g. Redis) without changing any other code —
> it's the only file that would need to change.

## Hackathon Requirements Checklist

- [x] Conversational interview (one question at a time, no scripted list)
- [x] Minimum 8 questions (enforced in `shouldConclude()`, not just prompted)
- [x] 4+ curriculum days covered (enforced in `shouldConclude()`)
- [x] Adaptive follow-ups referencing previous answers
- [x] Conversation context maintained via explicit `InterviewState`
- [x] Structured feedback matching the required `{ summary, strengths, gaps, next }` shape
- [x] Required HTTP endpoint (`POST /api/interview`) with exact request/response contract
- [x] Personalization from missions, attempts, skips, and signals
- [x] No invented API contract — the spec's shapes are implemented exactly
- [x] Schema-validated AI outputs with retry/repair, never raw free-form JSON parsing
- [x] No hidden evaluation scores, reasoning, or system prompts exposed to the candidate

## Demo Flow (2-3 minutes)

1. Land on `/` -> **Start an interview**.
2. Select a candidate on `/candidates` — note their mission stats on the card (passed /
   first-try / skipped).
3. Interview opens with a question grounded in their strongest completed mission.
4. Give a deliberately thin answer -> watch the next question probe the specific gap.
5. Give a strong, detailed answer -> the next question visibly steps up in difficulty.
6. After a few exchanges, the interviewer naturally transitions to a different
   curriculum day (visible in the day chips in the progress header).
7. Continue until the interview concludes on its own (>=8 questions, >=4 days).
8. Land on the feedback screen: overall score, four sub-scores, strengths, gaps,
   recommended study, and a per-question breakdown.
