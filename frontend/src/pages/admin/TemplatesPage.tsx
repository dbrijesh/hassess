import { useEffect, useState } from "react";
import { useSaveTemplate, useTemplates } from "@/api/exams";
import { useTopics } from "@/api/assessments";
import type { AssessmentTemplate, DifficultyMix, ScoringRules } from "@/api/types";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";

const DEFAULT_MIX: Required<DifficultyMix> = { COMPLEX: 30, MEDIUM: 30, EASY: 40 };
const DEFAULT_SCORING: ScoringRules = { "0": 0, "1": 0.3, "2": 0.6, "3": 1.0 };

function emptyForm(): Partial<AssessmentTemplate> {
  return {
    name: "",
    topics: [],
    total_questions: 60,
    min_topics: 8,
    duration_minutes: 90,
    difficulty_mix: { ...DEFAULT_MIX },
    scoring_rules: { ...DEFAULT_SCORING },
    is_active: true,
  };
}

export function TemplatesPage() {
  const { data: templates } = useTemplates();
  const { data: topics } = useTopics();
  const saveTemplate = useSaveTemplate();
  const [form, setForm] = useState<Partial<AssessmentTemplate>>(emptyForm());
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const mix = form.difficulty_mix ?? DEFAULT_MIX;
  const mixTotal = (mix.COMPLEX ?? 0) + (mix.MEDIUM ?? 0) + (mix.EASY ?? 0);

  useEffect(() => {
    if (saved) {
      const t = setTimeout(() => setSaved(false), 2000);
      return () => clearTimeout(t);
    }
  }, [saved]);

  function updateMix(key: keyof DifficultyMix, value: number) {
    setForm((f) => ({ ...f, difficulty_mix: { ...(f.difficulty_mix ?? DEFAULT_MIX), [key]: value } }));
  }

  function updateScoring(key: keyof ScoringRules, value: number) {
    setForm((f) => ({
      ...f,
      scoring_rules: { ...(f.scoring_rules ?? DEFAULT_SCORING), [key]: value },
    }));
  }

  function toggleTopic(id: number) {
    setForm((f) => {
      const current = f.topics ?? [];
      return {
        ...f,
        topics: current.includes(id) ? current.filter((t) => t !== id) : [...current, id],
      };
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mixTotal !== 100) {
      setError(`Difficulty mix must sum to 100 (currently ${mixTotal}).`);
      return;
    }
    saveTemplate.mutate(form, {
      onSuccess: () => {
        setSaved(true);
        setForm(emptyForm());
      },
      onError: () => setError("Failed to save template — check topic scope and constraints."),
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Assessment Templates</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Configure question count, topic spread, duration, difficulty mix, and scoring.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.3fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Existing Templates</CardTitle>
          </CardHeader>
          <CardBody className="space-y-2">
            {templates?.map((t) => (
              <button
                key={t.id}
                onClick={() => setForm(t)}
                className="block w-full rounded-lg border border-[var(--color-border-soft)] px-3 py-2 text-left text-sm hover:border-[var(--color-accent)]"
              >
                <div className="font-medium">{t.name}</div>
                <div className="text-xs text-[var(--color-text-muted)]">
                  {t.total_questions} questions &middot; {t.min_topics}+ topics &middot; {t.duration_minutes}min
                </div>
              </button>
            ))}
            {templates?.length === 0 && (
              <p className="text-sm text-[var(--color-text-muted)]">No templates yet.</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{form.id ? `Edit: ${form.name}` : "New Template"}</CardTitle>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                  Template Name
                </label>
                <input
                  value={form.name ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                    Total Questions
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.total_questions ?? 60}
                    onChange={(e) => setForm((f) => ({ ...f, total_questions: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                    Min Topics
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.min_topics ?? 8}
                    onChange={(e) => setForm((f) => ({ ...f, min_topics: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.duration_minutes ?? 90}
                    onChange={(e) => setForm((f) => ({ ...f, duration_minutes: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-[var(--color-text-muted)]">Difficulty Mix</label>
                  <span
                    className={
                      "text-xs font-medium " +
                      (mixTotal === 100 ? "text-[var(--color-success)]" : "text-[var(--color-warning)]")
                    }
                  >
                    {mixTotal} / 100
                  </span>
                </div>
                <div className="space-y-2">
                  {(["COMPLEX", "MEDIUM", "EASY"] as const).map((key) => (
                    <div key={key} className="flex items-center gap-3">
                      <span className="w-20 text-xs text-[var(--color-text-muted)]">{key}</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={mix[key] ?? 0}
                        onChange={(e) => updateMix(key, Number(e.target.value))}
                        className="flex-1 accent-[var(--color-accent)]"
                      />
                      <span className="mono-num w-10 text-right text-sm">{mix[key] ?? 0}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                  Scoring Rules (points by correct-of-3 selected)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(["0", "1", "2", "3"] as const).map((key) => (
                    <div key={key}>
                      <span className="text-xs text-[var(--color-text-faint)]">{key} correct</span>
                      <input
                        type="number"
                        step={0.1}
                        min={0}
                        value={form.scoring_rules?.[key] ?? DEFAULT_SCORING[key]}
                        onChange={(e) => updateScoring(key, Number(e.target.value))}
                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                  Topic Scope (empty = all active topics)
                </label>
                <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-[var(--color-border-soft)] p-2">
                  {topics?.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => toggleTopic(t.id)}
                      className={
                        "rounded-full border px-2.5 py-1 text-xs " +
                        ((form.topics ?? []).includes(t.id)
                          ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent-strong)]"
                          : "border-[var(--color-border-soft)] text-[var(--color-text-muted)]")
                      }
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              {error && <div className="text-xs text-[var(--color-danger)]">{error}</div>}
              {saved && <div className="text-xs text-[var(--color-success)]">Template saved.</div>}

              <div className="flex gap-2">
                <Button type="submit" disabled={saveTemplate.isPending}>
                  {saveTemplate.isPending ? "Saving..." : "Save Template"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => setForm(emptyForm())}>
                  New / Clear
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
