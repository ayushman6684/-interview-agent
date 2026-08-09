import type { Candidate } from "./types";

export function candidateStats(candidate: Candidate) {
  const total = candidate.missions.length;
  const passed = candidate.missions.filter((m) => m.passed).length;
  const skipped = candidate.missions.filter((m) => m.skipped).length;
  const firstTry = candidate.signals.missionsFirstTry;
  const days = candidate.missions.map((m) => m.day).sort((a, b) => a - b);

  return { total, passed, skipped, firstTry, dayRange: days.length ? `Day ${days[0]}–${days[days.length - 1]}` : "—" };
}
