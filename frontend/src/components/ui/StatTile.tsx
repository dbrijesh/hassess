import { Card } from "@/components/ui/Card";

interface StatTileProps {
  label: string;
  value: string | number;
  hint?: string;
  accent?: boolean;
}

export function StatTile({ label, value, hint, accent }: StatTileProps) {
  return (
    <Card className="px-5 py-4">
      <div className="text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
        {label}
      </div>
      <div
        className="mono-num mt-2 text-3xl font-semibold"
        style={{ color: accent ? "var(--color-accent)" : "var(--color-text)" }}
      >
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-[var(--color-text-faint)]">{hint}</div>}
    </Card>
  );
}
