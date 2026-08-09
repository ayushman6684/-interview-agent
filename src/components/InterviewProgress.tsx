"use client";

export default function InterviewProgress({
  questionNumber,
  minQuestions,
  daysCovered,
  minDays,
  difficulty,
}: {
  questionNumber: number;
  minQuestions: number;
  daysCovered: number[];
  minDays: number;
  difficulty: string;
}) {
  return (
    <div className="border-b border-[var(--panel-border)] bg-[var(--bg-elevated)]/60 backdrop-blur-sm">
      <div className="mx-auto max-w-3xl px-6 py-3 flex items-center gap-6">
        <div className="flex items-center gap-2 shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal)] signal-dot" />
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            Q{questionNumber}
          </span>
        </div>

        <div className="flex-1 flex items-center gap-1.5">
          {Array.from({ length: Math.max(minQuestions, questionNumber) }).map((_, i) => (
            <div
              key={i}
              className="h-1 flex-1 rounded-full transition-colors"
              style={{
                background:
                  i < questionNumber ? "var(--signal)" : "var(--panel-border)",
              }}
            />
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <span className="font-mono text-[11px] text-[var(--ink-faint)]">days</span>
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            {daysCovered.length}/{minDays}+
          </span>
        </div>

        <div className="hidden sm:block shrink-0 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-faint)] border border-[var(--panel-border)] rounded-sm px-1.5 py-0.5">
          {difficulty}
        </div>
      </div>
      {daysCovered.length > 0 && (
        <div className="mx-auto max-w-3xl px-6 pb-2.5 flex flex-wrap gap-1.5">
          {daysCovered.map((d) => (
            <span
              key={d}
              className="font-mono text-[10px] text-[var(--ink-faint)] border border-[var(--panel-border)] rounded-sm px-1.5 py-0.5"
            >
              DAY {d}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
