# AI Usage Log

This project was built with Claude (Anthropic) as the primary coding agent, working from
a detailed hackathon brief plus three source files (`curriculum.json`, `candidates.json`,
`technical-spec.md`). This log records the prompts and decisions that shaped the build,
in chronological order.

---

## 1. Initial build prompt

The build started from a long, structured brief (paraphrased below) that specified:

- The problem: an AI interview agent for "The AI Cohort," a 31-day AI engineering program
- Hard requirements: conversational interview, ≥8 questions, ≥4 curriculum days, adaptive
  follow-ups, structured feedback, exact compliance with a provided HTTP API contract
- An explicit 8-component agent architecture (context loader, curriculum retriever,
  interview planner, question generator, answer evaluator, follow-up decision engine,
  state manager, feedback generator)
- Instructions to inspect all provided resources first, design the architecture, flag
  ambiguities, and confirm a plan before implementing at scale

Claude's process, driven by this prompt:

1. Inspected `curriculum.json`, `candidates.json`, and `technical-spec.md` directly
   (structure, fields, the exact request/response contract).
2. Summarized the structures and confirmed the plan back to the user.
3. Scaffolded a Next.js 16 (App Router) + TypeScript + Tailwind project.
4. Implemented the full agent pipeline in `src/lib/engine.ts`, `src/lib/data.ts`,
   `src/lib/ai.ts`, and `src/lib/schemas.ts` — mapping directly onto the 8 components
   named in the brief.
5. Implemented `POST /api/interview` to match the Technical Specification's request/
   response shapes exactly, plus a `GET /api/candidates` helper endpoint (explicitly
   outside the required contract, for the frontend's candidate picker).
6. Built the frontend: landing page, candidate selection, live interview chat screen,
   and a structured feedback report screen.
7. Verified with `tsc --noEmit`, `eslint`, and `npm run build` before delivering.

## 2. Provider swap: Anthropic → Gemini

Prompt: *"i want to use gemini api key"*

Claude rewrote `src/lib/ai.ts` to call Google's Gemini API via `@google/genai` instead of
`@anthropic-ai/sdk`, keeping the same `generateStructured` / `generateText` interface so
no other file needed to change. Updated `.env.local.example` and `README.md` to match.

## 3. Reliability hardening: schema-validation failures

Symptom reported: `AI reliability error: AI response failed schema validation after
retry` — the model occasionally returned JSON missing required fields.

Fix: switched from "ask nicely in the prompt for JSON" to Gemini's native
`responseJsonSchema` constraint, generated directly from the same Zod schema used for
validation (via `z.toJSONSchema()`), so the model is structurally forced into the
correct shape rather than merely instructed.

## 4. Model availability and quota issues

Two real-world issues surfaced during testing against the live API:

- `gemini-2.5-flash` returned `404 ... no longer available to new users` — swapped to
  the `gemini-flash-latest` alias.
- `gemini-flash-latest` resolved to `gemini-3.6-flash`, whose free tier allows only 20
  requests/day — far too low for an interview that makes 2+ calls per turn. Swapped the
  default to `gemini-flash-lite-latest`, which carries a much larger free daily quota.
- Added retry-with-backoff for transient `429 RESOURCE_EXHAUSTED` responses in
  `callModel()` so brief rate-limit bursts don't fail a turn outright.

## 5. Local environment debugging (no code changes)

A significant part of the session was spent debugging the user's local Windows/VS Code
setup rather than the application itself: a stray `.git` repo at the home directory
confusing VS Code, a nested nested `interview-agent\interview-agent` folder from zip
extraction causing repeated wrong-directory `npm`/`git` errors, `.env.local` not being
recreated in the correct folder, and a duplicate `npm run dev` process holding the old
environment on port 3000. None of these required code changes — they were resolved by
confirming the correct working directory, fully restarting the dev server, and (once)
revoking and rotating an API key the user had accidentally pasted in plaintext into the
chat.

## 6. Deployment: session persistence on serverless (Vercel)

Symptom reported live in production: `Unknown or expired sessionId` errors mid-interview
on the deployed Vercel site, despite working correctly in local development.

Root cause: the interview session store (`src/lib/store.ts`) was an in-memory
`Map`, scoped to a single running Node process. That's correct for local `next dev`
(one long-lived process) but not for Vercel's serverless functions, where consecutive
requests for the same session are not guaranteed to land on the same execution
instance — a "start interview" request and the following "answer this question" request
can be handled by two different, memory-isolated instances, so the second one has no
record of the session the first one created.

Fix: rather than adding external infrastructure (Redis/KV) under deadline, made each API
response carry a serialized snapshot of the full `InterviewState` in an additive
`meta.state` field, and had the frontend echo it back as an optional `clientState` field
on each subsequent turn. The server now falls back to rehydrating state from that
snapshot whenever the in-memory store doesn't have the session. This keeps the required
Technical Specification contract ({sessionId, message} in, {reply, done, feedback} out)
completely unchanged — the resilience mechanism rides entirely in additive fields — while
making the API self-healing regardless of which serverless instance handles a given
request. Changed files: `src/app/api/interview/route.ts` (added `tryRehydrateState()` and
the `meta.state` field) and `src/app/interview/[candidateId]/page.tsx` (carries and
echoes `clientState` via a ref).

## 7. Deployment debugging (no further code changes)

The remainder of the deployment process surfaced environment/tooling issues rather than
application bugs: a `.gitignore` pattern that accidentally excluded `.env.local.example`
(fixed to list `.env`, `.env.local`, `.env*.local` on separate lines instead of one
combined pattern); a stray git repository rooted at the user's Windows home directory
that silently took over `git status`/`git add` for the project folder until a repo was
initialized directly inside the project directory instead; a real API key that briefly
ended up committed in `.env.local.example` and was caught by GitHub's push-protection
secret scanner before it reached the remote (key was rotated as a precaution); and
repeated Key/Value field mix-ups when entering environment variables in the Vercel
dashboard UI, resolved by screenshot-verifying each field before saving. None of these
required changes to the application code.

## Verification performed by Claude at each stage

- `npx tsc --noEmit` — no type errors
- `npx eslint .` — no lint errors
- `npm run build` — production build succeeds
- Manual `curl` smoke tests of `/api/interview` error paths (malformed body, unknown
  `sessionId`, missing API key) to confirm controlled error responses
- Two full live interview runs performed by the user end-to-end: a deliberately weak
  answer set (scored 5/100 overall, correctly identified as non-substantive) and a
  deliberately strong answer set (scored 91/100 overall), confirming the adaptive
  scoring and feedback generation behave as intended at both ends of the range.
- A third full interview run performed by the user on the live Vercel deployment
  (post session-persistence fix), scoring 91.2/100 across 12 questions and 6 curriculum
  days with no session errors — confirming the fix in section 6 holds under real
  serverless conditions, not just in theory.

## What Claude did not have access to

Claude's sandboxed environment could not reach `generativelanguage.googleapis.com`, so
no live Gemini API call was ever made or tested from Claude's side — all live-API
behavior, including every error in sections 3, 4, and 6 above, was discovered and
reported by the user (running locally, then live on Vercel), and diagnosed and fixed by
Claude from error messages and screenshots alone. The final working state — both a full
local run and a full live run on Vercel, including two end-to-end interviews with
different score profiles — was confirmed by the user, not by Claude directly.
