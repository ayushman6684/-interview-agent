"use client";

export default function ChatBubble({
  role,
  text,
}: {
  role: "interviewer" | "candidate";
  text: string;
}) {
  const isInterviewer = role === "interviewer";
  return (
    <div className={`rise-in flex ${isInterviewer ? "justify-start" : "justify-end"}`}>
      <div className={`max-w-[85%] sm:max-w-[75%] ${isInterviewer ? "" : "text-right"}`}>
        <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-faint)] mb-1.5 px-1">
          {isInterviewer ? "Interviewer" : "You"}
        </div>
        <div
          className={
            isInterviewer
              ? "bg-[var(--bg-elevated)] border border-[var(--panel-border)] rounded-sm rounded-tl-none px-4 py-3 text-[var(--ink)] leading-relaxed"
              : "bg-[var(--signal)]/10 border border-[var(--signal)]/30 rounded-sm rounded-tr-none px-4 py-3 text-[var(--ink)] leading-relaxed"
          }
        >
          {text}
        </div>
      </div>
    </div>
  );
}
