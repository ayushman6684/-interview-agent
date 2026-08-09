import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCandidateById } from "@/lib/data";
import { continueInterview, startInterview } from "@/lib/engine";
import { getSession, saveSession } from "@/lib/store";
import { AiConfigError, AiResponseError } from "@/lib/ai";
import type { Candidate, InterviewState } from "@/lib/types";

export const runtime = "nodejs";

/**
 * Additive UI metadata, beyond the required `reply`/`done`/`feedback` contract fields.
 * Purely informational for the frontend — never required by, and never a substitute
 * for, the fields defined in the Technical Specification.
 *
 * `state` carries the full serialized InterviewState back to the client. This is what
 * makes the API resilient on serverless platforms (e.g. Vercel), where consecutive
 * requests for the same session are not guaranteed to hit the same running process: the
 * in-memory session store (`src/lib/store.ts`) is process-local, so a "conversation
 * turn" request that lands on a different instance than the one that handled "start"
 * would otherwise see an unknown sessionId. By having the client echo `state` back on
 * each turn, the server can transparently rehydrate the session from the request itself
 * whenever the in-memory store doesn't have it, with no change to the required
 * sessionId/message/reply/done/feedback contract.
 */
function buildMeta(state: InterviewState) {
  return {
    questionNumber: state.questionNumber,
    daysCovered: state.daysCovered,
    topicsCovered: state.topicsCovered,
    difficulty: state.difficulty,
    state: JSON.stringify(state),
  };
}

/**
 * Best-effort rehydration of an InterviewState from a client-supplied snapshot. Only
 * used as a fallback when the in-memory store doesn't have the session (i.e. the
 * request landed on a different serverless instance than the one that last held it).
 * Lightly validated — this is session/UI state, not an auth boundary — but we still
 * confirm it looks like our own shape and matches the sessionId being requested before
 * trusting it.
 */
function tryRehydrateState(raw: unknown, expectedSessionId: string): InterviewState | null {
  if (typeof raw !== "string" || raw.length === 0) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<InterviewState>;
    if (
      parsed &&
      typeof parsed === "object" &&
      parsed.sessionId === expectedSessionId &&
      typeof parsed.candidateId === "string" &&
      Array.isArray(parsed.questionsAsked) &&
      Array.isArray(parsed.candidatePlan)
    ) {
      return parsed as InterviewState;
    }
  } catch {
    // Not valid JSON, or didn't match the shape — fall through to null.
  }
  return null;
}

// ---------------------------------------------------------------------------
// Request validation
// ---------------------------------------------------------------------------

const candidateMissionSchema = z.object({
  day: z.number(),
  title: z.string(),
  passed: z.boolean().optional(),
  skipped: z.boolean().optional(),
  attempts: z.number().optional(),
});

const candidateSchema = z.object({
  member: z.object({
    id: z.string(),
    name: z.string(),
    jobRole: z.string(),
    yearsExperience: z.number(),
    education: z.string(),
    status: z.string(),
  }),
  missions: z.array(candidateMissionSchema),
  signals: z.object({
    commitDays: z.number(),
    missionsCompleted: z.number(),
    missionsFirstTry: z.number(),
  }),
});

const startRequestSchema = z.object({
  sessionId: z.string().min(1),
  candidate: candidateSchema,
});

const turnRequestSchema = z.object({
  sessionId: z.string().min(1),
  message: z.string(),
  // Additive, optional: echoes back the `meta.state` from a prior response so the
  // session can be rehydrated if the in-memory store doesn't have it. Absent entirely
  // for any client that only implements the required { sessionId, message } contract.
  clientState: z.string().optional(),
});

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Malformed request: body must be valid JSON." },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null || !("sessionId" in body)) {
    return NextResponse.json(
      { error: "Malformed request: 'sessionId' is required." },
      { status: 400 }
    );
  }

  try {
    // --- Start Interview -----------------------------------------------
    if ("candidate" in body) {
      const parsed = startRequestSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Malformed start request.", details: parsed.error.issues },
          { status: 400 }
        );
      }
      const { sessionId, candidate } = parsed.data;

      const existing = getSession(sessionId);
      if (existing) {
        // Duplicate start request for an existing session — return current state
        // instead of silently restarting the interview.
        const lastQuestion = existing.questionsAsked[existing.questionsAsked.length - 1];
        return NextResponse.json({
          reply: existing.interviewComplete
            ? "Interview completed. Thank you for your time — here is your structured feedback."
            : lastQuestion?.text ?? "Welcome back. Let's continue your interview.",
          done: existing.interviewComplete,
          ...(existing.interviewComplete ? { feedback: existing.feedback } : { meta: buildMeta(existing) }),
        });
      }

      // Validate candidate against known synthetic candidates when possible; otherwise
      // trust the payload (spec allows any object following candidate.json schema).
      const known = getCandidateById(candidate.member.id);
      const resolvedCandidate: Candidate = known ?? candidate;

      const { state, reply } = await startInterview(sessionId, resolvedCandidate);
      saveSession(state);

      return NextResponse.json({ reply, done: false, meta: buildMeta(state) });
    }

    // --- Conversation Turn / End -----------------------------------------
    const parsed = turnRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Malformed request: expected { sessionId, message }.", details: parsed.error.issues },
        { status: 400 }
      );
    }
    const { sessionId, message, clientState } = parsed.data;

    const state = getSession(sessionId) ?? tryRehydrateState(clientState, sessionId);
    if (!state) {
      return NextResponse.json(
        { error: `Unknown or expired sessionId: '${sessionId}'. Start a new interview first.` },
        { status: 404 }
      );
    }

    if (state.interviewComplete) {
      return NextResponse.json({
        reply: "Interview completed. Thank you for your time — here is your structured feedback.",
        done: true,
        feedback: state.feedback,
      });
    }

    const candidate = getCandidateById(state.candidateId);
    if (!candidate) {
      return NextResponse.json(
        { error: `Internal error: candidate '${state.candidateId}' for this session could not be resolved.` },
        { status: 500 }
      );
    }

    const result = await continueInterview(state, candidate, message);
    saveSession(state);

    if (result.done) {
      return NextResponse.json({
        reply: result.reply,
        done: true,
        feedback: result.feedback,
      });
    }

    return NextResponse.json({ reply: result.reply, done: false, meta: buildMeta(state) });
  } catch (err) {
    if (err instanceof AiConfigError) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
    if (err instanceof AiResponseError) {
      return NextResponse.json(
        { error: `AI reliability error: ${err.message}` },
        { status: 502 }
      );
    }
    console.error("Unhandled /api/interview error:", err);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
