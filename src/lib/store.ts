import type { InterviewState } from "./types";

/**
 * Interview State Manager
 *
 * A hackathon MVP does not need persistent accounts or a database — the spec only
 * requires state to be threaded through a `sessionId`. We keep sessions in a
 * process-wide in-memory map. This is intentionally simple and reliable; it is not
 * meant to survive server restarts or scale across multiple instances, which is fine
 * for a demo / single-instance deployment.
 *
 * Stored on `globalThis` so state survives Next.js dev-server hot reloads, which would
 * otherwise re-evaluate this module and wipe the map on every file change.
 */

declare global {
  var __interviewSessions: Map<string, InterviewState> | undefined;
}

function getSessionMap(): Map<string, InterviewState> {
  if (!globalThis.__interviewSessions) {
    globalThis.__interviewSessions = new Map();
  }
  return globalThis.__interviewSessions;
}

export function getSession(sessionId: string): InterviewState | undefined {
  return getSessionMap().get(sessionId);
}

export function saveSession(state: InterviewState): void {
  state.updatedAt = new Date().toISOString();
  getSessionMap().set(state.sessionId, state);
}

export function deleteSession(sessionId: string): void {
  getSessionMap().delete(sessionId);
}
