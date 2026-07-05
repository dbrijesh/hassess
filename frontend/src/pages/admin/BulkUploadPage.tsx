import { useRef, useState } from "react";
import { bulkUploadQuestions, downloadBulkUploadTemplate } from "@/api/assessments";
import type { BulkUploadResponse } from "@/api/types";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";

export function BulkUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<BulkUploadResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleValidate() {
    if (!file) return;
    setBusy(true);
    try {
      const result = await bulkUploadQuestions(file, true);
      setReport(result);
    } finally {
      setBusy(false);
    }
  }

  async function handleCommit() {
    if (!file) return;
    setBusy(true);
    try {
      const result = await bulkUploadQuestions(file, false);
      setReport(result);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Bulk Upload</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Upload an .xlsx file to add questions in bulk. Validate first, then commit.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload File</CardTitle>
        </CardHeader>
        <CardBody className="space-y-4">
          <button
            onClick={() => downloadBulkUploadTemplate()}
            className="text-xs text-[var(--color-accent)] hover:underline"
          >
            Download template (.xlsx)
          </button>
          <div>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setReport(null);
              }}
              className="block w-full text-sm text-[var(--color-text-muted)] file:mr-3 file:rounded-lg file:border file:border-[var(--color-border)] file:bg-[var(--color-surface-raised)] file:px-3 file:py-1.5 file:text-sm file:text-[var(--color-text)]"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={!file || busy} onClick={handleValidate}>
              {busy ? "Working..." : "Validate (dry run)"}
            </Button>
            <Button
              disabled={!file || busy || !report || report.summary.valid_rows === 0}
              onClick={handleCommit}
            >
              Commit Valid Rows
            </Button>
          </div>
        </CardBody>
      </Card>

      {report && (
        <Card>
          <CardHeader>
            <CardTitle>{report.dry_run ? "Validation Report" : "Commit Result"}</CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="flex gap-6 text-sm">
              <span className="text-[var(--color-text-muted)]">
                Total rows: <span className="mono-num text-[var(--color-text)]">{report.summary.total_rows}</span>
              </span>
              <span className="text-[var(--color-success)]">
                Valid: <span className="mono-num">{report.summary.valid_rows}</span>
              </span>
              <span className="text-[var(--color-danger)]">
                Invalid: <span className="mono-num">{report.summary.invalid_rows}</span>
              </span>
              {report.result && (
                <>
                  <span className="text-[var(--color-accent)]">
                    Created questions:{" "}
                    <span className="mono-num">{report.result.created_questions}</span>
                  </span>
                  <span className="text-[var(--color-gold)]">
                    New topics: <span className="mono-num">{report.result.created_topics}</span>
                  </span>
                </>
              )}
            </div>

            {report.rows.some((r) => !r.valid) && (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border-soft)] text-left text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                    <th className="py-2 pr-4">Row</th>
                    <th className="py-2">Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows
                    .filter((r) => !r.valid)
                    .map((r) => (
                      <tr key={r.row} className="border-b border-[var(--color-border-soft)] last:border-0">
                        <td className="mono-num py-2 pr-4 text-[var(--color-text-faint)]">{r.row}</td>
                        <td className="py-2 text-[var(--color-danger)]">{r.errors.join("; ")}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
