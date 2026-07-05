import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useExamSession, useSubmitAnswer, useSubmitExam } from "@/api/exams";
import { DifficultyBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import clsx from "clsx";

function formatClock(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s]
    .map((v, i) => (i === 0 && v === 0 ? null : String(v).padStart(2, "0")))
    .filter((v) => v !== null)
    .join(":");
}

export function ExamPlayerPage() {
  const { sessionId } = useParams();
  const sid = sessionId ? Number(sessionId) : undefined;
  const navigate = useNavigate();
  const { data, isLoading } = useExamSession(sid);
  const submitAnswer = useSubmitAnswer(sid ?? 0);
  const submitExam = useSubmitExam();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number[]>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [remaining, setRemaining] = useState<number | null>(null);
  const [saving, setSaving] = useState<Record<number, "saving" | "saved">>({});
  const submittedRef = useRef(false);

  useEffect(() => {
    if (data) {
      if (data.session.status !== "IN_PROGRESS") {
        navigate(`/exam/${sid}/result`, { replace: true });
        return;
      }
      setRemaining(data.session.remaining_seconds);
      const initial: Record<number, number[]> = {};
      const initialFlags: Record<number, boolean> = {};
      data.questions.forEach((q) => {
        initial[q.id] = q.selected_option_ids;
        initialFlags[q.id] = q.marked_for_review;
      });
      setAnswers(initial);
      setFlagged(initialFlags);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.session.id]);

  const handleSubmitExam = useMemo(
    () => () => {
      if (!sid || submittedRef.current) return;
      submittedRef.current = true;
      submitExam.mutate(sid, {
        onSuccess: () => navigate(`/exam/${sid}/result`, { replace: true }),
        onError: () => navigate(`/exam/${sid}/result`, { replace: true }),
      });
    },
    [sid, submitExam, navigate]
  );

  useEffect(() => {
    if (remaining === null) return;
    if (remaining <= 0) {
      handleSubmitExam();
      return;
    }
    const t = setInterval(() => {
      setRemaining((r) => {
        if (r === null) return r;
        if (r <= 1) {
          clearInterval(t);
          handleSubmitExam();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [remaining === null, handleSubmitExam]);

  if (isLoading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--color-text-muted)]">
        Loading exam...
      </div>
    );
  }

  const questions = data.questions;
  const current = questions[currentIndex];
  const answeredCount = Object.values(answers).filter((v) => v.length > 0).length;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;

  function toggleOption(questionId: number, optionId: number) {
    setAnswers((prev) => {
      const existing = prev[questionId] ?? [];
      const next = existing.includes(optionId)
        ? existing.filter((id) => id !== optionId)
        : [...existing, optionId];
      const updated = { ...prev, [questionId]: next };
      setSaving((s) => ({ ...s, [questionId]: "saving" }));
      submitAnswer.mutate(
        { examQuestionId: questionId, selectedOptionIds: next, markedForReview: flagged[questionId] },
        { onSuccess: () => setSaving((s) => ({ ...s, [questionId]: "saved" })) }
      );
      return updated;
    });
  }

  function toggleFlag(questionId: number) {
    setFlagged((prev) => {
      const next = !prev[questionId];
      setSaving((s) => ({ ...s, [questionId]: "saving" }));
      submitAnswer.mutate(
        { examQuestionId: questionId, selectedOptionIds: answers[questionId] ?? [], markedForReview: next },
        { onSuccess: () => setSaving((s) => ({ ...s, [questionId]: "saved" })) }
      );
      return { ...prev, [questionId]: next };
    });
  }

  function jumpToNextFlagged() {
    const n = questions.length;
    for (let step = 1; step <= n; step++) {
      const idx = (currentIndex + step) % n;
      if (flagged[questions[idx].id]) {
        setCurrentIndex(idx);
        return;
      }
    }
  }

  const isLow = remaining !== null && remaining <= 300;

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-64 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="border-b border-[var(--color-border-soft)] px-5 py-5">
          <div className="text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
            {data.session.template_name}
          </div>
          <div
            className={clsx(
              "mono-num mt-1 text-2xl font-semibold",
              isLow ? "text-[var(--color-danger)]" : "text-[var(--color-accent)]"
            )}
          >
            {remaining !== null ? formatClock(remaining) : "--:--"}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-text-faint)]">
            <span>
              {answeredCount} / {questions.length} answered
            </span>
            {flaggedCount > 0 && (
              <button
                onClick={jumpToNextFlagged}
                className="rounded-full border border-[var(--color-gold)]/40 bg-[var(--color-gold)]/10 px-2 py-0.5 text-[var(--color-gold)] hover:bg-[var(--color-gold)]/20"
              >
                {flaggedCount} flagged &rarr;
              </button>
            )}
          </div>
        </div>
        <div className="grid flex-1 auto-rows-min grid-cols-5 gap-1.5 overflow-y-auto p-3">
          {questions.map((q, i) => {
            const isAnswered = (answers[q.id]?.length ?? 0) > 0;
            const isFlagged = !!flagged[q.id];
            return (
              <button
                key={q.id}
                onClick={() => setCurrentIndex(i)}
                className={clsx(
                  "mono-num relative aspect-square rounded-lg border text-xs",
                  i === currentIndex
                    ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent-strong)]"
                    : isAnswered
                    ? "border-[var(--color-success)]/30 bg-[var(--color-success)]/5 text-[var(--color-success)]"
                    : "border-[var(--color-border-soft)] text-[var(--color-text-faint)]"
                )}
              >
                {q.order}
                {isFlagged && (
                  <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[var(--color-gold)] shadow-[0_0_4px_var(--color-gold)]" />
                )}
              </button>
            );
          })}
        </div>
        <div className="border-t border-[var(--color-border-soft)] p-3">
          <Button
            className="w-full"
            variant="primary"
            onClick={() => {
              const message =
                flaggedCount > 0
                  ? `You still have ${flaggedCount} question(s) marked for review. Submit the exam now? You cannot make further changes after submitting.`
                  : "Submit the exam now? You cannot make further changes after submitting.";
              if (confirm(message)) {
                handleSubmitExam();
              }
            }}
          >
            Submit Exam
          </Button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-8 py-10">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--color-text-faint)]">
                Question {current.order} of {questions.length}
              </span>
              <DifficultyBadge difficulty={current.difficulty} />
              <span className="text-xs text-[var(--color-text-muted)]">{current.topic_name}</span>
            </div>
            <button
              onClick={() => toggleFlag(current.id)}
              className={clsx(
                "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                flagged[current.id]
                  ? "border-[var(--color-gold)]/50 bg-[var(--color-gold)]/10 text-[var(--color-gold)]"
                  : "border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-gold)]/40 hover:text-[var(--color-gold)]"
              )}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill={flagged[current.id] ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M5 3v18l7-5 7 5V3a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1z" />
              </svg>
              {flagged[current.id] ? "Marked for review" : "Mark for review"}
            </button>
          </div>

          <p className="mb-6 text-lg text-[var(--color-text)]">{current.text}</p>

          <p className="mb-3 text-xs text-[var(--color-text-faint)]">
            Select all that apply (multiple correct answers).
          </p>

          <div className="space-y-2.5">
            {current.options.map((opt) => {
              const selected = (answers[current.id] ?? []).includes(opt.id);
              return (
                <label
                  key={opt.id}
                  className={clsx(
                    "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors",
                    selected
                      ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-text)]"
                      : "border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border)]/80 hover:bg-[var(--color-surface-raised)]"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleOption(current.id, opt.id)}
                    className="h-4 w-4 accent-[var(--color-accent)]"
                  />
                  <span>{opt.text}</span>
                </label>
              );
            })}
          </div>

          <div className="mt-3 h-4 text-xs text-[var(--color-text-faint)]">
            {saving[current.id] === "saving" && "Saving..."}
            {saving[current.id] === "saved" && "Saved"}
          </div>

          <div className="mt-8 flex justify-between">
            <Button
              variant="secondary"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              &larr; Previous
            </Button>
            <Button
              variant="secondary"
              disabled={currentIndex === questions.length - 1}
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
            >
              Next &rarr;
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
