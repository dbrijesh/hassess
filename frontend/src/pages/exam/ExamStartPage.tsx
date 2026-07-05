import { useNavigate } from "react-router-dom";
import { useAvailableTemplates, useStartExam } from "@/api/exams";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";

export function ExamStartPage() {
  const { data: templates, isLoading } = useAvailableTemplates();
  const startExam = useStartExam();
  const navigate = useNavigate();

  function handleStart(templateId: number) {
    startExam.mutate(templateId, {
      onSuccess: (session) => navigate(`/exam/${session.id}`),
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Available Assessments</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Once started, the timer cannot be paused. Make sure you have uninterrupted time.
        </p>
      </div>

      {isLoading && <div className="text-sm text-[var(--color-text-muted)]">Loading...</div>}

      <div className="flex flex-wrap justify-center gap-4">
        {templates?.map((t) => (
          <Card key={t.id} className="w-full sm:w-80">
            <CardHeader>
              <CardTitle>{t.name}</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center text-xs text-[var(--color-text-muted)]">
                <div>
                  <div className="mono-num text-lg text-[var(--color-text)]">{t.total_questions}</div>
                  questions
                </div>
                <div>
                  <div className="mono-num text-lg text-[var(--color-text)]">{t.min_topics}+</div>
                  topics
                </div>
                <div>
                  <div className="mono-num text-lg text-[var(--color-text)]">{t.duration_minutes}</div>
                  minutes
                </div>
              </div>
              <div className="flex gap-2 text-xs text-[var(--color-text-faint)]">
                {Object.entries(t.difficulty_mix).map(([k, v]) => (
                  <span key={k}>
                    {k}: {v}%
                  </span>
                ))}
              </div>
              <Button
                className="w-full"
                disabled={startExam.isPending}
                onClick={() => handleStart(t.id)}
              >
                Start Assessment
              </Button>
            </CardBody>
          </Card>
        ))}
      </div>
      {templates?.length === 0 && (
        <p className="text-center text-sm text-[var(--color-text-muted)]">
          No assessments are currently available.
        </p>
      )}
    </div>
  );
}
