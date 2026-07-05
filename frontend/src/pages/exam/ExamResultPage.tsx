import { useNavigate, useParams } from "react-router-dom";
import { useExamReview } from "@/api/exams";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { DifficultyBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { StatTile } from "@/components/ui/StatTile";

export function ExamResultPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useExamReview(sessionId ? Number(sessionId) : undefined);

  if (isLoading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--color-text-muted)]">
        Loading results...
      </div>
    );
  }

  const { session, questions } = data;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-8 py-10">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="h-2 w-2 rounded-full bg-[var(--color-accent)] shadow-[0_0_8px_var(--color-accent)]" />
        <h1 className="text-xl font-semibold">{session.template_name} — Results</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Submitted {session.submitted_at ? new Date(session.submitted_at).toLocaleString() : "—"}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatTile label="Score" value={`${session.total_score} / ${session.max_score}`} accent />
        <StatTile label="Percentage" value={`${session.percentage}%`} />
        <StatTile label="Status" value={session.status.replace("_", " ")} />
      </div>

      <div className="space-y-3">
        {questions.map((q) => (
          <Card key={q.id}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--color-text-faint)]">Q{q.order}</span>
                <DifficultyBadge difficulty={q.difficulty} />
                <span className="text-xs text-[var(--color-text-muted)]">{q.topic_name}</span>
              </div>
              <span className="mono-num text-sm text-[var(--color-accent)]">
                {q.points_earned.toFixed(1)} pts
              </span>
            </CardHeader>
            <CardBody className="space-y-2">
              <p className="text-sm text-[var(--color-text)]">{q.text}</p>
              <ul className="space-y-1.5">
                {q.options.map((opt) => (
                  <li
                    key={opt.id}
                    className={
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm " +
                      (opt.is_correct
                        ? "border-[var(--color-success)]/40 bg-[var(--color-success)]/5"
                        : opt.was_selected
                        ? "border-[var(--color-danger)]/40 bg-[var(--color-danger)]/5"
                        : "border-[var(--color-border-soft)]")
                    }
                  >
                    <span className="text-xs text-[var(--color-text-faint)]">
                      {opt.was_selected ? "☑" : "☐"}
                    </span>
                    <span className="flex-1">{opt.text}</span>
                    {opt.is_correct && (
                      <span className="text-xs font-medium text-[var(--color-success)]">correct</span>
                    )}
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="flex justify-center pb-6">
        <Button variant="secondary" onClick={() => navigate("/exam/start")}>
          Back to Assessments
        </Button>
      </div>
    </div>
  );
}
