"use client";

import Link from "next/link";
import type { FinalFeedback } from "@/lib/types";

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-xs text-[var(--ink-muted)]">{label}</span>
        <span className="font-mono text-xs text-[var(--ink)]">{value}</span>
      </div>
      <div className="h-1.5 w-full bg-[var(--panel-border)] rounded-full overflow-hidden">
        <div
          className="h-full bg-[var(--signal)] rounded-full transition-all duration-700"
          style={{ width: `${Math.max(2, value)}%` }}
        />
      </div>
    </div>
  );
}

export default function FeedbackView({
  candidateName,
  feedback,
  topicsCovered,
  daysCovered,
  questionCount,
}: {
  candidateName: string;
  feedback: FinalFeedback;
  topicsCovered: string[];
  daysCovered: number[];
  questionCount: number;
}) {
  return (
    <div className="rise-in max-w-3xl mx-auto w-full">
      <div className="text-center mb-10">
        <p className="font-mono text-xs tracking-[0.25em] uppercase text-[var(--signal)] mb-3">
          Interview complete
        </p>
        <h1 className="font-display text-5xl mb-3">{candidateName}</h1>
        <p className="text-[var(--ink-muted)]">
          {questionCount} questions · {daysCovered.length} curriculum days covered
        </p>
      </div>

      <div className="bg-[var(--bg-elevated)] border border-[var(--panel-border)] rounded-sm p-6 mb-6 text-center">
        <div className="font-mono text-xs text-[var(--ink-faint)] uppercase tracking-wider mb-2">
          Overall score
        </div>
        <div className="font-display text-7xl text-[var(--signal-strong)]">
          {feedback.overallScore}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <ScoreBar label="Technical depth" value={feedback.technicalDepth} />
        <ScoreBar label="Conceptual understanding" value={feedback.conceptualUnderstanding} />
        <ScoreBar label="Engineering reasoning" value={feedback.engineeringReasoning} />
        <ScoreBar label="Communication" value={feedback.communication} />
      </div>

      <div className="bg-[var(--bg-elevated)] border border-[var(--panel-border)] rounded-sm p-6 mb-6">
        <p className="text-[var(--ink)] leading-relaxed">{feedback.summary}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="bg-[var(--bg-elevated)] border border-[var(--panel-border)] rounded-sm p-5">
          <h3 className="font-mono text-xs uppercase tracking-wider text-[var(--ok)] mb-3">Strengths</h3>
          <ul className="space-y-2">
            {feedback.strengths.map((s, i) => (
              <li key={i} className="text-sm text-[var(--ink-muted)] leading-relaxed pl-3 border-l-2 border-[var(--ok)]/40">
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-[var(--bg-elevated)] border border-[var(--panel-border)] rounded-sm p-5">
          <h3 className="font-mono text-xs uppercase tracking-wider text-[var(--warn)] mb-3">Gaps</h3>
          <ul className="space-y-2">
            {feedback.gaps.map((s, i) => (
              <li key={i} className="text-sm text-[var(--ink-muted)] leading-relaxed pl-3 border-l-2 border-[var(--warn)]/40">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-[var(--bg-elevated)] border border-[var(--panel-border)] rounded-sm p-5 mb-6">
        <h3 className="font-mono text-xs uppercase tracking-wider text-[var(--signal)] mb-3">
          Recommended study
        </h3>
        <ul className="space-y-2">
          {feedback.next.map((s, i) => (
            <li key={i} className="text-sm text-[var(--ink-muted)] leading-relaxed pl-3 border-l-2 border-[var(--signal)]/40">
              {s}
            </li>
          ))}
        </ul>
      </div>

      {feedback.questionBreakdown.length > 0 && (
        <div className="bg-[var(--bg-elevated)] border border-[var(--panel-border)] rounded-sm p-5 mb-6">
          <h3 className="font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)] mb-4">
            Question breakdown
          </h3>
          <div className="space-y-4">
            {feedback.questionBreakdown.map((q, i) => (
              <div key={i} className="text-sm">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-[10px] text-[var(--ink-faint)] border border-[var(--panel-border)] rounded-sm px-1.5 py-0.5">
                    {q.day ? `DAY ${q.day}` : "—"}
                  </span>
                  <span className="text-xs text-[var(--ink-faint)]">{q.topic}</span>
                </div>
                <p className="text-[var(--ink-muted)] leading-relaxed">{q.assessment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mt-2 pt-4 border-t border-[var(--panel-border)]">
        <div className="flex flex-wrap gap-1.5">
          {topicsCovered.map((t) => (
            <span
              key={t}
              className="font-mono text-[10px] text-[var(--ink-faint)] border border-[var(--panel-border)] rounded-sm px-1.5 py-0.5"
            >
              {t}
            </span>
          ))}
        </div>
        <Link href="/candidates" className="font-mono text-xs text-[var(--signal)] whitespace-nowrap ml-4">
          ← New interview
        </Link>
      </div>
    </div>
  );
}
