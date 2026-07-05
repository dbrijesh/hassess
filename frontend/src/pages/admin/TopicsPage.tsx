import { useState } from "react";
import { useSaveTopic, useTopics } from "@/api/assessments";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export function TopicsPage() {
  const { data: topics, isLoading } = useTopics();
  const saveTopic = useSaveTopic();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    saveTopic.mutate(
      { name, description },
      {
        onSuccess: () => {
          setName("");
          setDescription("");
        },
      }
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Topics</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Question dimensions/categories used to tag and scope the question bank.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add Topic</CardTitle>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[180px]">
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
              />
            </div>
            <div className="flex-[2] min-w-[240px]">
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                Description
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
              />
            </div>
            <Button type="submit" disabled={saveTopic.isPending}>
              Add
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border-soft)] text-left text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Description</th>
              <th className="px-5 py-3">Questions</th>
              <th className="px-5 py-3">Active</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td className="px-5 py-4 text-[var(--color-text-muted)]" colSpan={4}>
                  Loading...
                </td>
              </tr>
            )}
            {topics?.map((topic) => (
              <tr key={topic.id} className="border-b border-[var(--color-border-soft)] last:border-0">
                <td className="px-5 py-3 font-medium">{topic.name}</td>
                <td className="px-5 py-3 text-[var(--color-text-muted)]">{topic.description || "—"}</td>
                <td className="mono-num px-5 py-3">{topic.question_count}</td>
                <td className="px-5 py-3">
                  <span
                    className={
                      topic.is_active ? "text-[var(--color-success)]" : "text-[var(--color-text-faint)]"
                    }
                  >
                    {topic.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
