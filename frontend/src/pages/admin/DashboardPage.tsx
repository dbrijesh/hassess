import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDashboard } from "@/api/reporting";
import { useTemplates } from "@/api/exams";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";

const DIFFICULTY_COLOR: Record<string, string> = {
  EASY: "#4ade80",
  MEDIUM: "#fbbf24",
  COMPLEX: "#f87171",
};

export function DashboardPage() {
  const [templateId, setTemplateId] = useState<number | undefined>(undefined);
  const { data: templates } = useTemplates();
  const { data, isLoading } = useDashboard(templateId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Dashboard</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Assessment performance across all attendees.
          </p>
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

      {isLoading || !data ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatTile label="Attendees" value={data.total_attendees} />
            <StatTile label="Total Sessions" value={data.total_sessions} />
            <StatTile
              label="Completion Rate"
              value={`${data.completion_rate}%`}
              hint={`${data.finalized_sessions} finalized`}
            />
            <StatTile
              label="Avg Score"
              value={`${data.avg_percentage}%`}
              hint={`${data.avg_score} pts avg`}
              accent
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Accuracy by Topic</CardTitle>
              </CardHeader>
              <CardBody className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.topic_accuracy} layout="vertical" margin={{ left: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-soft)" horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 1]}
                      tickFormatter={(v) => `${Math.round(v * 100)}%`}
                      stroke="var(--color-text-faint)"
                      fontSize={11}
                    />
                    <YAxis
                      type="category"
                      dataKey="topic"
                      width={110}
                      stroke="var(--color-text-faint)"
                      fontSize={11}
                    />
                    <Tooltip
                      formatter={(v) => `${Math.round(Number(v) * 100)}%`}
                      contentStyle={{
                        background: "var(--color-surface-raised)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="avg_points" fill="var(--color-accent)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Accuracy by Difficulty</CardTitle>
              </CardHeader>
              <CardBody className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.difficulty_accuracy}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-soft)" vertical={false} />
                    <XAxis dataKey="difficulty" stroke="var(--color-text-faint)" fontSize={11} />
                    <YAxis
                      domain={[0, 1]}
                      tickFormatter={(v) => `${Math.round(v * 100)}%`}
                      stroke="var(--color-text-faint)"
                      fontSize={11}
                    />
                    <Tooltip
                      formatter={(v) => `${Math.round(Number(v) * 100)}%`}
                      contentStyle={{
                        background: "var(--color-surface-raised)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="avg_points" radius={[4, 4, 0, 0]}>
                      {data.difficulty_accuracy.map((entry) => (
                        <Cell key={entry.difficulty} fill={DIFFICULTY_COLOR[entry.difficulty]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Score Distribution</CardTitle>
            </CardHeader>
            <CardBody className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={Object.entries(data.score_distribution).map(([bucket, count]) => ({
                    bucket,
                    count,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-soft)" vertical={false} />
                  <XAxis dataKey="bucket" stroke="var(--color-text-faint)" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="var(--color-text-faint)" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-surface-raised)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="var(--color-gold)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
