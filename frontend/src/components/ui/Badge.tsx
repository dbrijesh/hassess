import clsx from "clsx";
import type { Difficulty, SessionStatus } from "@/api/types";

const difficultyClasses: Record<Difficulty, string> = {
  EASY: "bg-[var(--color-success)]/10 text-[var(--color-success)] border-[var(--color-success)]/30",
  MEDIUM: "bg-[var(--color-warning)]/10 text-[var(--color-warning)] border-[var(--color-warning)]/30",
  COMPLEX: "bg-[var(--color-danger)]/10 text-[var(--color-danger)] border-[var(--color-danger)]/30",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span
      className={clsx(
        "rounded-full border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide",
        difficultyClasses[difficulty]
      )}
    >
      {difficulty}
    </span>
  );
}

const statusClasses: Record<SessionStatus, string> = {
  IN_PROGRESS: "bg-[var(--color-accent)]/10 text-[var(--color-accent)] border-[var(--color-accent)]/30",
  SUBMITTED: "bg-[var(--color-success)]/10 text-[var(--color-success)] border-[var(--color-success)]/30",
  EXPIRED: "bg-[var(--color-text-faint)]/10 text-[var(--color-text-faint)] border-[var(--color-text-faint)]/30",
};

export function StatusBadge({ status }: { status: SessionStatus }) {
  return (
    <span
      className={clsx(
        "rounded-full border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide",
        statusClasses[status]
      )}
    >
      {status.replace("_", " ")}
    </span>
  );
}
