"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import CandidateCard from "@/components/CandidateCard";
import type { Candidate } from "@/lib/types";

export default function CandidatesPage() {
  const router = useRouter();
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/candidates")
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load candidates (${res.status})`);
        return res.json();
      })
      .then((data) => setCandidates(data.candidates))
      .catch((err) => setError(err.message));
  }, []);

  function handleSelect(candidate: Candidate) {
    router.push(`/interview/${candidate.member.id}`);
  }

  return (
    <main className="flex-1 mx-auto w-full max-w-5xl px-6 py-10">
      <header className="flex items-center justify-between mb-10">
        <div>
          <Link href="/" className="font-mono text-xs text-[var(--ink-faint)] hover:text-[var(--ink-muted)]">
            ← Debrief
          </Link>
          <h1 className="font-display text-4xl mt-3">Select a candidate</h1>
          <p className="text-[var(--ink-muted)] mt-2 max-w-xl">
            Each profile is a synthetic AI Cohort graduate with a real mission history —
            passes, attempts, and skips. The interview is built from their record.
          </p>
        </div>
      </header>

      {error && (
        <div className="border border-[var(--warn)]/40 bg-[var(--warn)]/10 text-[var(--warn)] rounded-sm p-4 text-sm">
          {error}
        </div>
      )}

      {!candidates && !error && (
        <div className="font-mono text-sm text-[var(--ink-faint)]">Loading candidate roster…</div>
      )}

      {candidates && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {candidates.map((c) => (
            <CandidateCard key={c.member.id} candidate={c} onSelect={handleSelect} />
          ))}
        </div>
      )}
    </main>
  );
}
