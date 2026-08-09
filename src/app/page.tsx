import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="flex-1 flex flex-col">
      <div className="relative overflow-hidden flex-1 flex flex-col">
        {/* mission-log grid backdrop */}
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(var(--panel-border) 1px, transparent 1px), linear-gradient(90deg, var(--panel-border) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />

        <div className="relative mx-auto w-full max-w-5xl px-6 pt-10 pb-16 flex-1 flex flex-col">
          <header className="flex items-center justify-between rise-in">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[var(--signal)] signal-dot" />
              <span className="font-mono text-xs tracking-[0.2em] uppercase text-[var(--ink-muted)]">
                Debrief · AI Cohort
              </span>
            </div>
            <span className="font-mono text-xs text-[var(--ink-faint)]">
              31-day cohort · 8 modules
            </span>
          </header>

          <div className="flex-1 flex flex-col justify-center max-w-3xl">
            <p
              className="rise-in font-mono text-xs tracking-[0.25em] uppercase text-[var(--signal)] mb-6"
              style={{ animationDelay: "60ms" }}
            >
              Build the interviewer, not the interview
            </p>

            <h1
              className="rise-in font-display text-6xl sm:text-7xl leading-[1.02] mb-8"
              style={{ animationDelay: "120ms" }}
            >
              Every cohort
              <br />
              deserves a real
              <br />
              <span className="text-[var(--signal-strong)]">debrief.</span>
            </h1>

            <p
              className="rise-in text-lg text-[var(--ink-muted)] max-w-xl leading-relaxed mb-10"
              style={{ animationDelay: "180ms" }}
            >
              Debrief is a technical interviewer that actually read your cohort record —
              the missions you passed on the first try, the ones that took five attempts,
              the ones you skipped. It asks what a senior engineer would ask, listens to
              what you say, and pushes back when it matters.
            </p>

            <div
              className="rise-in flex items-center gap-4"
              style={{ animationDelay: "240ms" }}
            >
              <Link
                href="/candidates"
                className="inline-flex items-center gap-2 bg-[var(--signal)] text-[#14161a] font-medium px-6 py-3.5 rounded-sm hover:bg-[var(--signal-strong)] transition-colors"
              >
                Start an interview
                <span aria-hidden>→</span>
              </Link>
              <span className="font-mono text-xs text-[var(--ink-faint)]">
                No sign-up · synthetic candidate data
              </span>
            </div>
          </div>

          <div
            className="rise-in grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--panel-border)] border border-[var(--panel-border)] mt-auto"
            style={{ animationDelay: "300ms" }}
          >
            {[
              ["01", "Reads the record", "Missions, attempts, skips, signals — before it asks a thing."],
              ["02", "Follows the thread", "Every follow-up references what you actually said."],
              ["03", "Adjusts on the fly", "Struggling candidates get fundamentals. Strong ones get pushed."],
              ["04", "Ships real feedback", "Specific, actionable, tied to what was covered — not a template."],
            ].map(([n, title, body]) => (
              <div key={n} className="bg-[var(--bg-elevated)] p-5">
                <div className="font-mono text-xs text-[var(--signal)] mb-2">{n}</div>
                <div className="font-medium text-sm mb-1.5">{title}</div>
                <div className="text-xs text-[var(--ink-muted)] leading-relaxed">{body}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
