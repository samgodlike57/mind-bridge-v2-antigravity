import { Check, Copy, Mail, Printer } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
interface ScreeningExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportText: string;
  answerCount: number;
  onBeforePrint: () => void;
  onRetake: () => void;
}

export function ScreeningExportDialog({
  open,
  onOpenChange,
  reportText,
  answerCount,
  onBeforePrint,
  onRetake,
}: ScreeningExportDialogProps) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  function handlePrint() {
    onBeforePrint();
    onOpenChange(false);
    window.setTimeout(() => window.print(), 250);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    "My MindBridge mental wellness screening results",
  )}&body=${encodeURIComponent(reportText)}`;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setCopyState("idle");
        onOpenChange(next);
      }}
    >
      <DialogContent className="quiz-export-dialog">
        <DialogHeader>
          <DialogTitle>Email or export your results</DialogTitle>
          <DialogDescription>
            Share your report with a counselor or doctor, or keep a copy for yourself. Nothing is
            sent anywhere unless you choose to.
          </DialogDescription>
        </DialogHeader>
        <div className="quiz-export-options">
          <button type="button" className="quiz-export-option" onClick={handlePrint}>
            <Printer size={18} aria-hidden="true" />
            <span>
              <strong>Print / Save as PDF</strong>
              <small>Opens your browser’s print dialog with a clean report layout.</small>
            </span>
          </button>
          <button type="button" className="quiz-export-option" onClick={handleCopy}>
            {copyState === "copied" ? (
              <Check size={18} aria-hidden="true" />
            ) : (
              <Copy size={18} aria-hidden="true" />
            )}
            <span>
              <strong>
                {copyState === "copied" ? "Copied to clipboard" : "Copy text summary"}
              </strong>
              <small>
                {copyState === "error"
                  ? "Copy was blocked by your browser. Try Print instead."
                  : `Scores, key patterns, next steps, and all ${answerCount} answers.`}
              </small>
            </span>
          </button>
          <a className="quiz-export-option" href={mailtoHref}>
            <Mail size={18} aria-hidden="true" />
            <span>
              <strong>Email my results</strong>
              <small>Opens your email app with a pre-filled summary.</small>
            </span>
          </a>
          <button type="button" className="quiz-export-option" onClick={onRetake}>
            <Check size={18} aria-hidden="true" />
            <span>
              <strong>Retake this screening</strong>
              <small>Start the same test again with fresh answers.</small>
            </span>
          </button>
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {copyState === "copied" ? "Summary copied to clipboard" : ""}
        </span>
      </DialogContent>
    </Dialog>
  );
}
