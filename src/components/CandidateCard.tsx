"use client";

import type { Candidate } from "@/lib/types";
import { candidateStats } from "@/lib/candidate-stats";

export default function CandidateCard({
  candidate,
  onSelect,
}: {
  candidate: Candidate;
  onSelect: (candidate: Candidate) => void;
}) {
  const stats = candidateStats(candidate);

  return (
    <button
      onClick={() => onSelect(candidate)}
      className="group text-left bg-[var(--bg-elevated)] border border-[var(--panel-border)] hover:border-[var(--signal)]/60 rounded-sm p-5 transition-colors flex flex-col gap-4"
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="font-display text-xl leading-tight">{candidate.member.name}</div>
          <div className="text-xs text-[var(--ink-muted)] mt-0.5">{candidate.member.jobRole}</div>
        </div>
        <span className="font-mono text-[10px] tracking-wider uppercase text-[var(--ink-faint)] border border-[var(--panel-border)] rounded-sm px-1.5 py-0.5">
          {candidate.member.id}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
        <div className="border border-[var(--panel-border)] rounded-sm px-2 py-1.5">
          <div className="text-[var(--ink-faint)]">missions</div>
          <div className="text-[var(--ink)] text-sm">
            {stats.passed}/{stats.total}
          </div>
        </div>
        <div className="border border-[var(--panel-border)] rounded-sm px-2 py-1.5">
          <div className="text-[var(--ink-faint)]">first-try</div>
          <div className="text-[var(--ink)] text-sm">{stats.firstTry}</div>
        </div>
        <div className="border border-[var(--panel-border)] rounded-sm px-2 py-1.5">
          <div className="text-[var(--ink-faint)]">skipped</div>
          <div className={stats.skipped > 0 ? "text-[var(--warn)] text-sm" : "text-[var(--ink)] text-sm"}>
            {stats.skipped}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-auto pt-1">
        <span className="text-xs text-[var(--ink-faint)]">
          {candidate.member.yearsExperience} yrs · {candidate.member.education}
        </span>
        <span className="font-mono text-xs text-[var(--signal)] opacity-0 group-hover:opacity-100 transition-opacity">
          interview →
        </span>
      </div>
    </button>
  );
}
