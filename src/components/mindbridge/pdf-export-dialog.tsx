import { Download, FileText, LockKeyhole, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { generateDoctorSummaryPdfBlob } from "@/lib/pdf-report";
import { summarizeCheckInPatterns } from "@/lib/triage";
import { useMindBridge } from "./mindbridge-provider";

interface PdfExportDialogProps {
  triggerLabel?: string;
}

export function PdfExportDialog({ triggerLabel = "Doctor-ready PDF" }: PdfExportDialogProps) {
  const { checkIns, memoryFacts, preferences, demoMode } = useMindBridge();
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<"7d" | "30d" | "all">("30d");
  const [includeMemory, setIncludeMemory] = useState(false);
  const [aliasInput, setAliasInput] = useState(preferences.displayAlias);
  const [feedback, setFeedback] = useState("");

  const filteredCheckIns = useMemo(() => {
    if (range === "all") return checkIns;
    const days = range === "7d" ? 7 : 30;
    const cutoff = Date.now() - days * 86_400_000;
    return checkIns.filter((item) => Date.parse(item.createdAt) >= cutoff);
  }, [checkIns, range]);

  const summary = useMemo(() => summarizeCheckInPatterns(filteredCheckIns), [filteredCheckIns]);

  function handleDownloadPdf() {
    const rangeLabel =
      range === "7d" ? "Last 7 days" : range === "30d" ? "Last 30 days" : "All saved check-ins";

    const blob = generateDoctorSummaryPdfBlob({
      checkIns: filteredCheckIns,
      memoryFacts,
      includeMemoryFacts: includeMemory,
      displayAlias: aliasInput || preferences.displayAlias,
      rangeLabel,
      isDemoData: demoMode,
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `mindbridge-summary-${stamp}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback(
      `Downloaded mindbridge-summary-${stamp}.pdf (${Math.max(1, Math.round(blob.size / 1024))} KB).`,
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setAliasInput(preferences.displayAlias);
          setFeedback("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="pdf-export-trigger">
          <FileText size={15} /> {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="wipe-dialog pdf-dialog">
        <DialogHeader>
          <DialogTitle>Download doctor-ready reflection summary (PDF)</DialogTitle>
          <DialogDescription>
            Generated directly inside your browser so private reflections are not uploaded anywhere
            to build the file.
          </DialogDescription>
        </DialogHeader>

        <div className="pdf-options-body">
          {demoMode && (
            <div className="pdf-demo-notice">
              Sample preview is active — the PDF will be clearly watermarked as synthetic demo data.
            </div>
          )}

          <div className="pdf-range-row" role="group" aria-label="Timeframe to include">
            {(
              [
                { id: "7d", label: "Last 7 days" },
                { id: "30d", label: "Last 30 days" },
                { id: "all", label: "All entries" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pdf-range-pill${range === opt.id ? " active" : ""}`}
                onClick={() => setRange(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="checkin-field">
            <span className="field-label">
              Name or alias on report <span>optional</span>
            </span>
            <Input
              value={aliasInput}
              onChange={(e) => setAliasInput(e.target.value)}
              placeholder="Leave blank for anonymous report"
              maxLength={40}
            />
          </label>

          {memoryFacts.length > 0 && (
            <label className="consent-checkbox-row">
              <input
                type="checkbox"
                checked={includeMemory}
                onChange={(e) => setIncludeMemory(e.target.checked)}
              />
              <span>Include my {memoryFacts.length} editable context note(s) in the PDF</span>
            </label>
          )}

          <div className="pdf-preview-summary glass-inset">
            <div>
              <strong>Included in this PDF:</strong>
              <ul>
                <li>
                  {filteredCheckIns.length} check-in{filteredCheckIns.length === 1 ? "" : "s"} &amp;
                  mood/sleep timeline chart
                </li>
                <li>
                  {summary.topTriggers.length > 0
                    ? `Reported contexts: ${summary.topTriggers.map((t) => t.tag).join(", ")}`
                    : "Observed mood & sleep notes"}
                </li>
                <li>
                  {summary.psychiatristQuestions.length} non-diagnostic questions for a psychiatrist
                  or counselor
                </li>
              </ul>
            </div>
            <p className="pdf-nondiagnostic-note">
              <ShieldCheck size={14} /> Non-diagnostic observation summary only — no medical scores
              or medication advice.
            </p>
          </div>

          {feedback && (
            <p className="pdf-success-feedback" role="status">
              <LockKeyhole size={14} /> {feedback}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
          <Button
            type="button"
            onClick={handleDownloadPdf}
            disabled={filteredCheckIns.length === 0}
          >
            <Download size={15} /> Download PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
