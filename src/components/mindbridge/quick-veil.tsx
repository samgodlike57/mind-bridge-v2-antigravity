import { BookOpen, Eye, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

interface QuickVeilProps {
  open: boolean;
  onClose: () => void;
}

export function QuickVeil({ open, onClose }: QuickVeilProps) {
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!open || !running) return;
    const timer = setInterval(() => {
      setSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [open, running]);

  if (!open) return null;

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <div
      className="quick-veil-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Study focus cover screen"
    >
      <div className="quick-veil-card glass-panel">
        <div className="quick-veil-top">
          <span className="quick-veil-brand">
            <BookOpen size={16} /> Focus Timer &amp; Reading Scratchpad
          </span>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            <Eye size={14} /> Return to MindBridge
          </Button>
        </div>

        <div className="quick-veil-timer">
          <span className="card-kicker">QUIET STUDY BLOCK</span>
          <strong>
            {mins}:{secs}
          </strong>
          <div className="quick-veil-controls">
            <Button type="button" size="sm" onClick={() => setRunning((r) => !r)}>
              {running ? (
                <>
                  <Pause size={14} /> Pause
                </>
              ) : (
                <>
                  <Play size={14} /> Start 25m focus
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setRunning(false);
                setSeconds(25 * 60);
              }}
            >
              <RotateCcw size={14} /> Reset
            </Button>
          </div>
        </div>

        <div className="quick-veil-notes glass-inset">
          <strong>Daily Study Checklist</strong>
          <ul>
            <li>Review today&apos;s main chapter notes for 20 minutes</li>
            <li>Write down 3 key takeaways or open questions</li>
            <li>Drink water and stretch shoulders between blocks</li>
          </ul>
        </div>

        <p className="quick-veil-hint">
          Privacy cover active — your MindBridge entries remain untouched underneath. Press{" "}
          <code>Esc</code> twice anytime to toggle.
        </p>
      </div>
    </div>
  );
}
