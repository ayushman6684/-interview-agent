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

## What Claude did not have access to

Claude's sandboxed environment could not reach `generativelanguage.googleapis.com`, so
no live Gemini API call was ever made or tested from Claude's side — all live-API
behavior (including the errors in sections 3 and 4 above) was discovered and reported by
the user running the app locally, then diagnosed and fixed by Claude from the error
messages alone.
