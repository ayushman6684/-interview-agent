import curriculumJson from "@/data/curriculum.json";
import candidatesJson from "@/data/candidates.json";
import type { Candidate, Curriculum, CurriculumDay, PlannedTopic } from "./types";

const curriculum = curriculumJson as Curriculum;
const candidates = (candidatesJson as { candidates: Candidate[] }).candidates;

export function getCurriculum(): Curriculum {
  return curriculum;
}

export function getAllCandidates(): Candidate[] {
  return candidates;
}

export function getCandidateById(id: string): Candidate | undefined {
  return candidates.find((c) => c.member.id === id);
}

/** Retrieve a single curriculum day. Lightweight in-memory lookup — no need for a vector DB at this scale. */
export function getCurriculumDay(day: number): CurriculumDay | undefined {
  return curriculum.days.find((d) => d.day === day);
}

export function getModuleForDay(day: number): string | undefined {
  const mod = curriculum.modules.find((m) => day >= m.days[0] && day <= m.days[1]);
  return mod?.title;
}

/**
 * Interview Planner: build a personalized, ranked list of candidate mission days to
 * interview on. Prioritizes days that were completed (candidate can speak to what they
 * built), preferring a mix of strong (first-try pass) and weak (many attempts / low
 * signal) topics, while explicitly flagging skipped topics so the agent never assumes
 * mastery of something the candidate skipped.
 *
 * This is the "retrieval layer" referenced in the brief: rather than sending the entire
 * 31-day curriculum to the model on every turn, we resolve a small, relevant plan once
 * per session and retrieve only the current day's detail on each subsequent turn.
 */
export function buildCandidatePlan(candidate: Candidate): PlannedTopic[] {
  const plan: PlannedTopic[] = [];

  for (const mission of candidate.missions) {
    const day = getCurriculumDay(mission.day);
    if (!day) continue;

    let status: PlannedTopic["status"];
    if (mission.skipped) {
      status = "skipped";
    } else if (mission.passed && (mission.attempts ?? 1) === 1) {
      status = "strong";
    } else if (mission.passed && (mission.attempts ?? 1) >= 3) {
      status = "weak";
    } else {
      status = "attempted";
    }

    plan.push({
      day: day.day,
      title: day.title,
      status,
      objectives: day.objectives,
      tools: day.tools,
    });
  }

  // Rank: strong topics first (best material for a warm-up / opening question),
  // then attempted, then weak (good for probing fundamentals), skipped last
  // (only referenced to confirm the gap, never to pretend mastery).
  const rank: Record<PlannedTopic["status"], number> = {
    strong: 0,
    attempted: 1,
    weak: 2,
    skipped: 3,
  };
  plan.sort((a, b) => rank[a.status] - rank[b.status] || a.day - b.day);

  return plan;
}
