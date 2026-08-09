"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import ChatBubble from "@/components/ChatBubble";
import InterviewProgress from "@/components/InterviewProgress";
import FeedbackView from "@/components/FeedbackView";
import type { Candidate, FinalFeedback } from "@/lib/types";

const MIN_QUESTIONS = 8;
const MIN_DAYS = 4;

interface Message {
  role: "interviewer" | "candidate";
  text: string;
}

interface Meta {
  questionNumber: number;
  daysCovered: number[];
  topicsCovered: string[];
  difficulty: string;
  state?: string;
}

export default function InterviewPage() {
  const params = useParams<{ candidateId: string }>();
  const candidateId = params.candidateId;

  const sessionIdRef = useRef<string>("");
  const [sessionId, setSessionId] = useState<string>("");

  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [meta, setMeta] = useState<Meta>({
    questionNumber: 0,
    daysCovered: [],
    topicsCovered: [],
    difficulty: "medium",
  });
  const [done, setDone] = useState(false);
  const [feedback, setFeedback] = useState<FinalFeedback | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  // Carries the server's session state snapshot forward across requests. This is what
  // lets the interview survive on serverless platforms where consecutive API calls can
  // land on different, memory-isolated instances — see the comment in
  // src/app/api/interview/route.ts for the full explanation.
  const clientStateRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, done]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const newSessionId = crypto.randomUUID();
    sessionIdRef.current = newSessionId;
    setSessionId(newSessionId);

    async function init() {
      try {
        const res = await fetch("/api/candidates");
        const data = await res.json();
        const found: Candidate | undefined = data.candidates.find(
          (c: Candidate) => c.member.id === candidateId
        );
        if (!found) {
          setError(`Unknown candidate '${candidateId}'.`);
          setStarting(false);
          return;
        }
        setCandidate(found);

        const startRes = await fetch("/api/interview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: sessionIdRef.current, candidate: found }),
        });
        const startData = await startRes.json();
        if (!startRes.ok) {
          setError(startData.error || "Failed to start interview.");
          setStarting(false);
          return;
        }
        setMessages([{ role: "interviewer", text: startData.reply }]);
        if (startData.meta) {
          setMeta(startData.meta);
          clientStateRef.current = startData.meta.state;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to start interview.");
      } finally {
        setStarting(false);
      }
    }

    init();
  }, [candidateId]);

  async function handleSend() {
    const text = input.trim();
    if (!text || sending || done) return;

    setMessages((prev) => [...prev, { role: "candidate", text }]);
    setInput("");
    setSending(true);
    setError(null);

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionIdRef.current,
          message: text,
          clientState: clientStateRef.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        setSending(false);
        return;
      }

      if (data.done) {
        setDone(true);
        setFeedback(data.feedback);
      } else {
        setMessages((prev) => [...prev, { role: "interviewer", text: data.reply }]);
        if (data.meta) {
          setMeta(data.meta);
          clientStateRef.current = data.meta.state;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setSending(false);
    }
  }

  if (done && feedback && candidate) {
    return (
      <main className="flex-1 px-6 py-14">
        <FeedbackView
          candidateName={candidate.member.name}
          feedback={feedback}
          topicsCovered={meta.topicsCovered}
          daysCovered={meta.daysCovered}
          questionCount={meta.questionNumber}
        />
      </main>
    );
  }

  return (
    <main className="flex-1 flex flex-col h-screen">
      <div className="border-b border-[var(--panel-border)] px-6 py-3 flex items-center justify-between shrink-0">
        <Link href="/candidates" className="font-mono text-xs text-[var(--ink-faint)] hover:text-[var(--ink-muted)]">
          ← End session
        </Link>
        <span className="font-display text-sm">
          {candidate ? `Interviewing ${candidate.member.name}` : "Debrief"}
        </span>
        <span className="font-mono text-[10px] text-[var(--ink-faint)] hidden sm:block">
          {sessionId ? sessionId.slice(0, 8) : ""}
        </span>
      </div>

      {!starting && !error && (
        <InterviewProgress
          questionNumber={meta.questionNumber}
          minQuestions={MIN_QUESTIONS}
          daysCovered={meta.daysCovered}
          minDays={MIN_DAYS}
          difficulty={meta.difficulty}
        />
      )}

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-6 py-6 flex flex-col gap-5">
          {starting && (
            <div className="font-mono text-sm text-[var(--ink-faint)]">
              Loading candidate record and preparing the first question…
            </div>
          )}

          {error && (
            <div className="border border-[var(--warn)]/40 bg-[var(--warn)]/10 text-[var(--warn)] rounded-sm p-4 text-sm">
              {error}
            </div>
          )}

          {messages.map((m, i) => (
            <ChatBubble key={i} role={m.role} text={m.text} />
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="font-mono text-xs text-[var(--ink-faint)] px-1">
                Interviewer is thinking…
              </div>
            </div>
          )}

          <div ref={scrollRef} />
        </div>
      </div>

      <div className="border-t border-[var(--panel-border)] px-6 py-4 shrink-0">
        <div className="mx-auto max-w-3xl flex items-end gap-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            disabled={starting || sending || done}
            placeholder="Type your answer…"
            rows={2}
            className="flex-1 resize-none bg-[var(--bg-elevated)] border border-[var(--panel-border)] focus:border-[var(--signal)]/60 rounded-sm px-4 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-faint)] outline-none transition-colors"
          />
          <button
            onClick={handleSend}
            disabled={starting || sending || done || !input.trim()}
            className="bg-[var(--signal)] disabled:opacity-40 disabled:cursor-not-allowed text-[#14161a] font-medium px-5 py-3 rounded-sm hover:bg-[var(--signal-strong)] transition-colors h-fit"
          >
            Send
          </button>
        </div>
      </div>
    </main>
  );
}
