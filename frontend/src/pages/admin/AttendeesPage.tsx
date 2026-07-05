import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAttendees } from "@/api/reporting";
import { useTemplates } from "@/api/exams";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";

export function AttendeesPage() {
  const [templateId, setTemplateId] = useState<number | undefined>(undefined);
  const { data: templates } = useTemplates();
  const { data, isLoading } = useAttendees(templateId);
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Attendees</h1>
          <p className="text-sm text-[var(--color-text-muted)]">All exam sessions and their outcomes.</p>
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
              <th className="px-5 py-3">Assessee</th>
              <th className="px-5 py-3">Email</th>
              <th className="px-5 py-3">Template</th>
              <th className="px-5 py-3">Score</th>
              <th className="px-5 py-3">Started</th>
              <th className="px-5 py-3">Submitted</th>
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
            {data?.map((row) => (
              <tr
                key={row.session_id}
                onClick={() => navigate(`/admin/attendees/${row.session_id}`)}
                className="cursor-pointer border-b border-[var(--color-border-soft)] last:border-0 hover:bg-[var(--color-surface-raised)]"
              >
                <td className="px-5 py-3 font-medium">{row.username}</td>
                <td className="px-5 py-3 text-[var(--color-text-muted)]">{row.email}</td>
                <td className="px-5 py-3 text-[var(--color-text-muted)]">{row.template}</td>
                <td className="mono-num px-5 py-3">
                  {row.total_score} / {row.max_score} ({row.percentage}%)
                </td>
                <td className="px-5 py-3 text-[var(--color-text-muted)]">
                  {new Date(row.started_at).toLocaleString()}
                </td>
                <td className="px-5 py-3 text-[var(--color-text-muted)]">
                  {row.submitted_at ? new Date(row.submitted_at).toLocaleString() : "—"}
                </td>
                <td className="px-5 py-3">
                  <StatusBadge status={row.status} />
                </td>
              </tr>
            ))}
            {data?.length === 0 && (
              <tr>
                <td className="px-5 py-4 text-[var(--color-text-muted)]" colSpan={7}>
                  No attendees yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
