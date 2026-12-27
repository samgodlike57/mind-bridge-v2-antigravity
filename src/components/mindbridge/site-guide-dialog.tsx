import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Compass,
  EyeOff,
  FileHeart,
  FlaskConical,
  HeartPulse,
  MessageCircleHeart,
  Mic,
  PhoneCall,
  ShieldAlert,
  X,
} from "lucide-react";

import { useMindBridge } from "@/components/mindbridge/mindbridge-provider";

interface SiteGuideDialogProps {
  open: boolean;
  onClose: () => void;
  onActivateVeil: () => void;
}

const FLOW_STEPS = [
  {
    num: "01",
    title: "Name the feeling",
    detail: "Tap the 2D Mood Map (Energy × Pleasantness) in Check-In when words feel blurry.",
  },
  {
    num: "02",
    title: "Reset in 3 minutes",
    detail: "Open Pause Studio for exam, 2 AM overthinking, or post-argument SOS journeys.",
  },
  {
    num: "03",
    title: "Speak or chat freely",
    detail:
      "Use the Reflect Voice Mic or keyboard in English or Hinglish with gentle CBT/DBT prompts.",
  },
  {
    num: "04",
    title: "Track & protect privacy",
    detail: "Explore your 28-day Mood Mosaic, export a Doctor PDF, or double-tap Esc to Veil fast.",
  },
];

export function SiteGuideDialog({ open, onClose, onActivateVeil }: SiteGuideDialogProps) {
  const navigate = useNavigate();
  const { demoMode, toggleDemoMode } = useMindBridge();

  if (!open) return null;

  function goTo(to: "/" | "/chat" | "/check-in" | "/pause" | "/support") {
    onClose();
    void navigate({ to });
  }

  return (
    <div
      className="quick-veil-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="site-guide-dialog glass-panel">
        <div className="site-guide-head">
          <div>
            <span className="eyebrow">
              <Compass size={13} /> INTERACTIVE FEATURE GUIDE
            </span>
            <h2 id="site-guide-title">How to use MindBridge</h2>
            <p className="muted-copy">
              Every tool stays private in your browser by default. Jump to any feature below or turn
              on realistic sample data to preview trends immediately.
            </p>
          </div>
          <button
            type="button"
            className="glass-button"
            onClick={onClose}
            aria-label="Close feature guide"
          >
            <X size={16} />
          </button>
        </div>

        <div className="site-guide-sample-bar glass-inset">
          <div>
            <strong>
              {demoMode ? "Sample preview mode is ON" : "Testing for the first time or presenting?"}
            </strong>
            <span>
              {demoMode
                ? "Showing 7 sample check-ins, threads, and wins so every graph and mosaic is populated."
                : "Populate realistic sample moods, wins, and chats in 1 click without touching personal notes."}
            </span>
          </div>
          <button
            type="button"
            className={`guide-sample-btn${demoMode ? " active" : ""}`}
            onClick={() => toggleDemoMode()}
          >
            <FlaskConical size={14} />
            {demoMode ? "Exit sample preview" : "Load sample data"}
          </button>
        </div>

        <div className="site-guide-flow">
          {FLOW_STEPS.map((step) => (
            <div key={step.num} className="site-guide-flow-card glass-inset">
              <span>STEP {step.num}</span>
              <strong>{step.title}</strong>
              <p>{step.detail}</p>
            </div>
          ))}
        </div>

        <div className="site-guide-cards">
          <button
            type="button"
            className="site-guide-action glass-inset"
            onClick={() => goTo("/pause")}
          >
            <div className="site-guide-action-top">
              <ShieldAlert size={17} />
              <span className="guide-pill">Pause Studio</span>
            </div>
            <strong>Calm down in 3 minutes (SOS Reset)</strong>
            <p>
              Guided steps for Before an Exam Hall, 2 AM Overthinking, After an Argument, plus 4-7-8
              breathing & Small Wins Jar.
            </p>
            <span className="guide-go">
              Open Pause Studio <ArrowRight size={14} />
            </span>
          </button>

          <button
            type="button"
            className="site-guide-action glass-inset"
            onClick={() => goTo("/check-in")}
          >
            <div className="site-guide-action-top">
              <HeartPulse size={17} />
              <span className="guide-pill">Check-In & Trends</span>
            </div>
            <strong>2D Emotion Map & 28-Day Mood Mosaic</strong>
            <p>
              Pick exact feelings across Energy × Pleasantness, view your 4-week color calendar, and
              compare sleep vs mood.
            </p>
            <span className="guide-go">
              Open Daily Check-In <ArrowRight size={14} />
            </span>
          </button>

          <button
            type="button"
            className="site-guide-action glass-inset"
            onClick={() => goTo("/chat")}
          >
            <div className="site-guide-action-top">
              <Mic size={17} />
              <span className="guide-pill">Reflect Chat</span>
            </div>
            <strong>Talk or use the Voice Mic (EN / Hinglish)</strong>
            <p>
              Type or tap Speak to dictate hands-free. Uses paced CBT/DBT reflection loops and
              safety grounding if distress appears.
            </p>
            <span className="guide-go">
              Start a conversation <ArrowRight size={14} />
            </span>
          </button>

          <button
            type="button"
            className="site-guide-action glass-inset"
            onClick={() => goTo("/check-in")}
          >
            <div className="site-guide-action-top">
              <FileHeart size={17} />
              <span className="guide-pill">Counselor Prep</span>
            </div>
            <strong>Print-ready Doctor / Therapist Summary</strong>
            <p>
              Generate a structured mood, sleep, and reflection PDF inside Check-In so you never
              blank out during an appointment.
            </p>
            <span className="guide-go">
              Prepare summary <ArrowRight size={14} />
            </span>
          </button>

          <button
            type="button"
            className="site-guide-action glass-inset"
            onClick={() => goTo("/support")}
          >
            <div className="site-guide-action-top">
              <PhoneCall size={17} />
              <span className="guide-pill">24/7 Support</span>
            </div>
            <strong>Verified India Helplines & Grounding</strong>
            <p>
              Direct Tele-MANAS (14416), CHILDLINE 1098, and Vandrevala Foundation details — always
              free with zero login required.
            </p>
            <span className="guide-go">
              Open Support Hub <ArrowRight size={14} />
            </span>
          </button>

          <button type="button" className="site-guide-action glass-inset" onClick={onActivateVeil}>
            <div className="site-guide-action-top">
              <EyeOff size={17} />
              <span className="guide-pill">Shortcut: Esc × 2</span>
            </div>
            <strong>Instant Quick Veil privacy screen</strong>
            <p>
              In a busy room or hostel? Press Escape twice anywhere on the site (or tap the eye
              button) to switch to a calm neutral cover immediately.
            </p>
            <span className="guide-go">
              Preview Veil now <MessageCircleHeart size={14} />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
