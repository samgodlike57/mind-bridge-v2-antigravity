import { useNavigate } from "@tanstack/react-router";
import { Pause, Play, Presentation, SkipForward, X } from "lucide-react";
import { useEffect, useState } from "react";

interface ExhibitionDockProps {
  open: boolean;
  activeRoute: string;
  onClose: () => void;
}

const TOUR_STOPS = [
  { id: "home", to: "/", label: "Home & 3D Orb" },
  { id: "chat", to: "/chat", label: "Therapy Chat" },
  { id: "check-in", to: "/check-in", label: "Check-in & PDF" },
  { id: "pause", to: "/pause", label: "Calm Studio" },
  { id: "support", to: "/support", label: "24×7 Support" },
  { id: "about", to: "/about", label: "Creators & School" },
] as const;

export function ExhibitionDock({ open, activeRoute, onClose }: ExhibitionDockProps) {
  const navigate = useNavigate();
  const [autoTour, setAutoTour] = useState(false);
  const [countdown, setCountdown] = useState(14);

  useEffect(() => {
    if (!open || !autoTour) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          const currentIndex = TOUR_STOPS.findIndex((s) => s.id === activeRoute);
          const next = TOUR_STOPS[(currentIndex + 1) % TOUR_STOPS.length] ?? TOUR_STOPS[0];
          void navigate({ to: next.to });
          return 14;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, autoTour, activeRoute, navigate]);

  if (!open) return null;

  function handleNextStop() {
    const currentIndex = TOUR_STOPS.findIndex((s) => s.id === activeRoute);
    const next = TOUR_STOPS[(currentIndex + 1) % TOUR_STOPS.length] ?? TOUR_STOPS[0];
    setCountdown(14);
    void navigate({ to: next.to });
  }

  return (
    <aside
      className="exhibition-dock glass-panel"
      role="region"
      aria-label="Exhibition kiosk showcase controls"
    >
      <div className="exhibition-dock-head">
        <span className="exhibition-live-pill">
          <Presentation size={13} /> EXHIBITION MODE · SHIFT+E
        </span>
        <span className="exhibition-status">
          {autoTour ? `AUTO-TOUR · NEXT IN ${countdown}S` : "GUIDED BOOTH NAVIGATION"}
        </span>
        <div className="exhibition-head-actions">
          <button
            type="button"
            className={`exhibit-ctrl-btn${autoTour ? " active" : ""}`}
            onClick={() => {
              setCountdown(14);
              setAutoTour((v) => !v);
            }}
          >
            {autoTour ? <Pause size={12} /> : <Play size={12} />}
            <span>{autoTour ? "Pause Tour" : "Auto-Tour"}</span>
          </button>
          <button type="button" className="exhibit-ctrl-btn" onClick={handleNextStop}>
            <SkipForward size={12} />
            <span>Next</span>
          </button>
          <button
            type="button"
            className="exhibit-ctrl-btn"
            onClick={onClose}
            aria-label="Exit exhibition mode"
          >
            <X size={12} />
            <span>Exit</span>
          </button>
        </div>
      </div>

      <div className="exhibition-stops-row">
        {TOUR_STOPS.map((stop) => (
          <button
            key={stop.id}
            type="button"
            className={`exhibit-stop-pill${activeRoute === stop.id ? " active" : ""}`}
            onClick={() => {
              setCountdown(14);
              void navigate({ to: stop.to });
            }}
          >
            {stop.label}
          </button>
        ))}
      </div>
    </aside>
  );
}
