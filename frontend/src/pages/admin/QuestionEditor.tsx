import { useEffect, useState } from "react";
import { useSaveQuestion } from "@/api/assessments";
import type { AnswerOption, Difficulty, Question, Topic } from "@/api/types";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";

const EMPTY_OPTIONS: AnswerOption[] = [
  { text: "", is_correct: false, order: 1 },
  { text: "", is_correct: false, order: 2 },
  { text: "", is_correct: false, order: 3 },
  { text: "", is_correct: false, order: 4 },
];

interface Props {
  topics: Topic[];
  question?: Question;
  onDone: () => void;
  onCancel: () => void;
}

export function QuestionEditor({ topics, question, onDone, onCancel }: Props) {
  const saveQuestion = useSaveQuestion();
  const [topicId, setTopicId] = useState<number | undefined>(question?.topic ?? topics[0]?.id);
  const [difficulty, setDifficulty] = useState<Difficulty>(question?.difficulty ?? "MEDIUM");
  const [text, setText] = useState(question?.text ?? "");
  const [options, setOptions] = useState<AnswerOption[]>(
    question?.options?.length ? question.options : EMPTY_OPTIONS
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (question) {
      setTopicId(question.topic);
      setDifficulty(question.difficulty);
      setText(question.text);
      setOptions(question.options);
    }
  }, [question]);

  function updateOption(index: number, patch: Partial<AnswerOption>) {
    setOptions((prev) => prev.map((o, i) => (i === index ? { ...o, ...patch } : o)));
  }

  function addOption() {
    setOptions((prev) => [...prev, { text: "", is_correct: false, order: prev.length + 1 }]);
  }

  function removeOption(index: number) {
    setOptions((prev) => prev.filter((_, i) => i !== index).map((o, i) => ({ ...o, order: i + 1 })));
  }

  const correctCount = options.filter((o) => o.is_correct).length;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!topicId) {
      setError("Select a topic.");
      return;
    }
    if (options.length < 4) {
      setError("At least 4 options are required.");
      return;
    }
    if (options.some((o) => !o.text.trim())) {
      setError("All options must have text.");
      return;
    }
    if (correctCount !== 3) {
      setError(`Exactly 3 options must be marked correct (currently ${correctCount}).`);
      return;
    }
    saveQuestion.mutate(
      { id: question?.id, topic: topicId, difficulty, text, options },
      {
        onSuccess: () => onDone(),
        onError: () => setError("Failed to save question. Check the server logs."),
      }
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{question ? "Edit Question" : "New Question"}</CardTitle>
      </CardHeader>
      <CardBody>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">Topic</label>
              <select
                value={topicId ?? ""}
                onChange={(e) => setTopicId(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-40">
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="COMPLEX">Complex</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
              Question Text
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-[var(--color-text-muted)]">
                Options (mark exactly 3 correct)
              </label>
              <span
                className={
                  "text-xs font-medium " +
                  (correctCount === 3 ? "text-[var(--color-success)]" : "text-[var(--color-warning)]")
                }
              >
                {correctCount} / 3 marked correct
              </span>
            </div>
            <div className="space-y-2">
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={opt.is_correct}
                    onChange={(e) => updateOption(i, { is_correct: e.target.checked })}
                    className="h-4 w-4 accent-[var(--color-accent)]"
                  />
                  <input
                    value={opt.text}
                    onChange={(e) => updateOption(i, { text: e.target.value })}
                    placeholder={`Option ${i + 1}`}
                    className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-sm outline-none focus:border-[var(--color-accent)]"
                  />
                  {options.length > 4 && (
                    <button
                      type="button"
                      onClick={() => removeOption(i)}
                      className="text-xs text-[var(--color-text-faint)] hover:text-[var(--color-danger)]"
                    >
                      remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addOption}
              className="mt-2 text-xs text-[var(--color-accent)] hover:underline"
            >
              + add option
            </button>
          </div>

          {error && <div className="text-xs text-[var(--color-danger)]">{error}</div>}

          <div className="flex gap-2">
            <Button type="submit" disabled={saveQuestion.isPending}>
              {saveQuestion.isPending ? "Saving..." : "Save Question"}
            </Button>
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
