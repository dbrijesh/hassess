import { useState } from "react";
import { useLeaderboard } from "@/api/reporting";
import { useTemplates } from "@/api/exams";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";

function formatDuration(seconds: number | null) {
  if (seconds == null) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

export function LeaderboardPage() {
  const [templateId, setTemplateId] = useState<number | undefined>(undefined);
  const { data: templates } = useTemplates();
  const { data, isLoading } = useLeaderboard(templateId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Leaderboard</h1>
          <p className="text-sm text-[var(--color-text-muted)]">Ranked by score across submitted exams.</p>
        </div>
        <select
          value={templateId ?? ""}
          onChange={(e) => setTemplateId(e.target.value ? Number(e.target.value) : undefined)}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm"
        >
          <option value="">All templates</option>
          {templates?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border-soft)] text-left text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
              <th className="px-5 py-3">Rank</th>
              <th className="px-5 py-3">Assessee</th>
              <th className="px-5 py-3">Template</th>
              <th className="px-5 py-3">Score</th>
              <th className="px-5 py-3">Percentage</th>
              <th className="px-5 py-3">Time Taken</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td className="px-5 py-4 text-[var(--color-text-muted)]" colSpan={7}>
                  Loading...
                </td>
              </tr>
            )}
            {data?.map((entry, i) => (
              <tr key={entry.session_id} className="border-b border-[var(--color-border-soft)] last:border-0">
                <td className="mono-num px-5 py-3 text-[var(--color-text-faint)]">
                  {i === 0 ? (
                    <span className="text-[var(--color-gold)]">#1</span>
                  ) : (
                    `#${i + 1}`
                  )}
                </td>
                <td className="px-5 py-3 font-medium">{entry.username}</td>
                <td className="px-5 py-3 text-[var(--color-text-muted)]">{entry.template}</td>
                <td className="mono-num px-5 py-3">
                  {entry.total_score} / {entry.max_score}
                </td>
                <td className="mono-num px-5 py-3 text-[var(--color-accent)]">{entry.percentage}%</td>
                <td className="mono-num px-5 py-3 text-[var(--color-text-muted)]">
                  {formatDuration(entry.time_taken_seconds)}
                </td>
                <td className="px-5 py-3">
                  <StatusBadge status={entry.status} />
                </td>
              </tr>
            ))}
            {data?.length === 0 && (
              <tr>
                <td className="px-5 py-4 text-[var(--color-text-muted)]" colSpan={7}>
                  No submissions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
