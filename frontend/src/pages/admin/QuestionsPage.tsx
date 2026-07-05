import { useState } from "react";
import { useDeleteQuestion, useQuestions, useTopics } from "@/api/assessments";
import type { Question } from "@/api/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DifficultyBadge } from "@/components/ui/Badge";
import { QuestionEditor } from "@/pages/admin/QuestionEditor";

export function QuestionsPage() {
  const [topicFilter, setTopicFilter] = useState<number | undefined>(undefined);
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Question | null | undefined>(undefined);

  const { data: topics } = useTopics();
  const { data, isLoading } = useQuestions({
    topic: topicFilter,
    difficulty: difficultyFilter || undefined,
    search: search || undefined,
  });
  const deleteQuestion = useDeleteQuestion();

  if (editing !== undefined) {
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-semibold">{editing ? "Edit Question" : "New Question"}</h1>
        <QuestionEditor
          topics={topics ?? []}
          question={editing ?? undefined}
          onDone={() => setEditing(undefined)}
          onCancel={() => setEditing(undefined)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Questions</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            {data?.count ?? 0} questions in the bank.
          </p>
        </div>
        <Button onClick={() => setEditing(null)}>+ New Question</Button>
      </div>

      <Card className="flex flex-wrap gap-3 p-4">
        <select
          value={topicFilter ?? ""}
          onChange={(e) => setTopicFilter(e.target.value ? Number(e.target.value) : undefined)}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
        >
          <option value="">All topics</option>
          {topics?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
        >
          <option value="">All difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="COMPLEX">Complex</option>
        </select>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search question text..."
          className="min-w-[220px] flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
        />
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border-soft)] text-left text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
              <th className="px-5 py-3">Question</th>
              <th className="px-5 py-3">Topic</th>
              <th className="px-5 py-3">Difficulty</th>
              <th className="px-5 py-3">Options</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td className="px-5 py-4 text-[var(--color-text-muted)]" colSpan={5}>
                  Loading...
                </td>
              </tr>
            )}
            {data?.results.map((q) => (
              <tr key={q.id} className="border-b border-[var(--color-border-soft)] last:border-0">
                <td className="max-w-md truncate px-5 py-3">{q.text}</td>
                <td className="px-5 py-3 text-[var(--color-text-muted)]">{q.topic_name}</td>
                <td className="px-5 py-3">
                  <DifficultyBadge difficulty={q.difficulty} />
                </td>
                <td className="mono-num px-5 py-3">{q.options.length}</td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => setEditing(q)}
                    className="mr-3 text-xs text-[var(--color-accent)] hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Delete this question?")) deleteQuestion.mutate(q.id);
                    }}
                    className="text-xs text-[var(--color-text-faint)] hover:text-[var(--color-danger)]"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {data?.results.length === 0 && (
              <tr>
                <td className="px-5 py-4 text-[var(--color-text-muted)]" colSpan={5}>
                  No questions match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
