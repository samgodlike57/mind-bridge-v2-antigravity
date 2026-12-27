import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Brain,
  ChevronRight,
  CircleHelp,
  Compass,
  EyeOff,
  FlaskConical,
  Heart,
  LifeBuoy,
  LockKeyhole,
  MessageCircleHeart,
  Moon,
  Palette,
  Presentation,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  Wind,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CalmingPalette } from "@/lib/guest-data";
import { AmbientCosmosCanvas } from "./ambient-cosmos";
import { ExhibitionDock } from "./exhibition-dock";
import { useMindBridge } from "./mindbridge-provider";
import { QuickVeil } from "./quick-veil";
import { SiteGuideDialog } from "./site-guide-dialog";

type MindBridgePage = "home" | "chat" | "check-in" | "pause" | "support" | "account" | "about";

const navigation = [
  { id: "home", to: "/", label: "Home", icon: Brain },
  { id: "chat", to: "/chat", label: "Reflect chat", icon: MessageCircleHeart },
  { id: "check-in", to: "/check-in", label: "Daily check-in", icon: Heart },
  { id: "pause", to: "/pause", label: "Small pause", icon: Wind },
  { id: "support", to: "/support", label: "Get support", icon: LifeBuoy },
  { id: "account", to: "/account", label: "Account", icon: UserCheck },
  { id: "about", to: "/about", label: "About & creators", icon: Sparkles },
] as const;

const PALETTE_ORDER: readonly { id: CalmingPalette; label: string }[] = [
  { id: "sage", label: "Sage Mist" },
  { id: "ocean", label: "Still Water" },
  { id: "oat", label: "Warm Oat" },
];

interface MindBridgeLayoutProps {
  active: MindBridgePage;
  children: ReactNode;
}

export function MindBridgeLayout({ active, children }: MindBridgeLayoutProps) {
  const { authUser, demoMode, palette, calmMotion, preferences, setPalette, toggleDemoMode } =
    useMindBridge();
  const [isDark, setIsDark] = useState(false);
  const [veilOpen, setVeilOpen] = useState(false);
  const [exhibitOpen, setExhibitOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const lastEscRef = useRef<number>(0);

  useEffect(() => {
    let savedTheme = false;
    try {
      savedTheme = window.localStorage.getItem("mindbridge:theme:v1") === "dark";
    } catch {
      savedTheme = false;
    }
    setIsDark(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme);

    const resetTheme = () => {
      setIsDark(false);
      document.documentElement.classList.remove("dark");
    };
    const openGuide = () => {
      setGuideOpen(true);
    };
    window.addEventListener("mindbridge:theme-reset", resetTheme);
    window.addEventListener("mindbridge:open-guide", openGuide);
    return () => {
      window.removeEventListener("mindbridge:theme-reset", resetTheme);
      window.removeEventListener("mindbridge:open-guide", openGuide);
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (guideOpen) {
          setGuideOpen(false);
          lastEscRef.current = 0;
          return;
        }
        const now = Date.now();
        if (now - lastEscRef.current < 480) {
          setVeilOpen((open) => !open);
          lastEscRef.current = 0;
        } else {
          lastEscRef.current = now;
        }
        return;
      }

      if (event.shiftKey && event.key.toLowerCase() === "e") {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (tag === "input" || tag === "textarea" || target?.isContentEditable) return;
        event.preventDefault();
        setExhibitOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [guideOpen]);

  useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setScrollProgress(0);
      } else {
        setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
      }
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, []);

  useEffect(() => {
    if (calmMotion) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const el = (event.target as HTMLElement | null)?.closest?.(
          ".glass-panel, .home-option-card",
        ) as HTMLElement | null;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const xPct = ((event.clientX - rect.left) / rect.width) * 100;
        const yPct = ((event.clientY - rect.top) / rect.height) * 100;
        el.style.setProperty("--mx", `${xPct.toFixed(1)}%`);
        el.style.setProperty("--my", `${yPct.toFixed(1)}%`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [calmMotion]);

  function toggleTheme() {
    setIsDark((current) => {
      const next = !current;
      document.documentElement.classList.toggle("dark", next);
      try {
        window.localStorage.setItem("mindbridge:theme:v1", next ? "dark" : "light");
      } catch {
        // The current page can still use the chosen theme when storage is unavailable.
      }
      return next;
    });
  }

  function cyclePalette() {
    const idx = PALETTE_ORDER.findIndex((item) => item.id === palette);
    const next = PALETTE_ORDER[(idx + 1) % PALETTE_ORDER.length] ?? PALETTE_ORDER[0]!;
    setPalette(next.id);
  }

  const currentPaletteLabel =
    PALETTE_ORDER.find((item) => item.id === palette)?.label ?? "Sage Mist";

  const statusLabel = demoMode
    ? "Sample data preview"
    : authUser
      ? preferences.displayAlias
        ? `Synced · ${preferences.displayAlias}`
        : "Signed-in account"
      : "Browser-only guest";

  return (
    <div
      className={`mindbridge-shell${isDark ? " dark" : ""}${calmMotion ? " calm-motion" : ""}`}
      data-palette={palette}
    >
      <div
        className="scroll-progress-bar"
        style={{ width: `${scrollProgress}%` }}
        aria-hidden="true"
      />
      <AmbientCosmosCanvas palette={palette} isDark={isDark} calmMotion={calmMotion} />
      <div className="ambient-orb ambient-orb-one" aria-hidden="true" />
      <div className="ambient-orb ambient-orb-two" aria-hidden="true" />

      <div className="mindbridge-layout">
        <aside className="mindbridge-sidebar glass-panel">
          <Link className="brand-wordmark" to="/" aria-label="MindBridge home">
            mindbridge<span className="brand-period">.</span>
          </Link>
          <p className="sidebar-caption">A softer place to land</p>

          <div className="sidebar-section-label">YOUR SPACE</div>
          <nav className="side-nav" aria-label="Main navigation">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <Link
                  key={item.id}
                  className={`side-nav-link${isActive ? " active" : ""}`}
                  to={item.to}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{item.label}</span>
                  {isActive && <ChevronRight className="side-nav-chevron" size={15} />}
                </Link>
              );
            })}
          </nav>

          <div className="sidebar-note glass-inset">
            <div className="sidebar-note-icon">
              <LockKeyhole size={17} />
            </div>
            <p>
              Your thoughts are yours. Stay browser-only or switch to an optional account anytime.
            </p>
          </div>

          <button
            type="button"
            className={`sidebar-sample-btn${demoMode ? " active" : ""}`}
            aria-pressed={demoMode}
            onClick={() => toggleDemoMode()}
          >
            <FlaskConical size={14} />
            <span>{demoMode ? "Sample preview: On" : "Try sample data"}</span>
          </button>

          <div className="sidebar-bottom">
            <span className={`preview-dot${demoMode ? " demo" : ""}`} /> {statusLabel}
          </div>
        </aside>

        <main className="mindbridge-main">
          <header className="topbar">
            <Link className="mobile-wordmark" to="/" aria-label="MindBridge home">
              mindbridge<span className="brand-period">.</span>
            </Link>
            <div className="preview-tag">
              <span className={`preview-dot${demoMode ? " demo" : ""}`} /> {statusLabel}
            </div>
            <div className="topbar-actions">
              <button
                type="button"
                className="palette-cycle-btn glass-button"
                onClick={cyclePalette}
                aria-label={`Change calming palette (currently ${currentPaletteLabel})`}
                title={`Palette: ${currentPaletteLabel} (click to switch)`}
              >
                <Palette size={15} />
                <span>{currentPaletteLabel}</span>
              </button>
              <button
                type="button"
                className={`guide-toggle-btn glass-button${guideOpen ? " active" : ""}`}
                onClick={() => setGuideOpen((v) => !v)}
                aria-pressed={guideOpen}
                aria-label="Open interactive MindBridge feature guide"
                title="How to use MindBridge"
              >
                <Compass size={15} />
                <span>Guide</span>
              </button>

              <button
                type="button"
                className={`exhibit-toggle-btn glass-button${exhibitOpen ? " active" : ""}`}
                onClick={() => setExhibitOpen((v) => !v)}
                aria-pressed={exhibitOpen}
                aria-label="Toggle Exhibition booth mode (Shift + E)"
                title="Exhibition Mode (Shift + E)"
              >
                <Presentation size={15} />
                <span>Exhibit</span>
              </button>
              <button
                type="button"
                className="glass-button"
                onClick={() => setVeilOpen(true)}
                aria-label="Quick hide screen under study cover (or press Escape twice)"
                title="Quick hide (Esc × 2)"
              >
                <EyeOff size={16} />
              </button>
              <button
                className="theme-toggle glass-button"
                type="button"
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                aria-pressed={isDark}
                onClick={toggleTheme}
              >
                {isDark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <Link
                className="top-help-link"
                to="/support"
                aria-label="Need help? Open support contacts"
              >
                <CircleHelp size={17} />
                <span>Need help?</span>
              </Link>
            </div>
          </header>

          {demoMode && (
            <div className="demo-banner glass-inset" role="status">
              <div className="demo-banner-copy">
                <FlaskConical size={16} />
                <span>
                  <strong>Sample data preview active:</strong> viewing synthetic 14-day entries.
                  Your own check-ins and chats remain untouched.
                </span>
              </div>
              <button type="button" className="demo-exit-btn" onClick={() => toggleDemoMode(false)}>
                <X size={14} /> Exit preview
              </button>
            </div>
          )}

          <div className="page-content-shell">{children}</div>

          <section className="disclaimer glass-inset" aria-label="MindBridge is not medical care">
            <div className="disclaimer-mark">
              <ShieldCheck size={17} />
            </div>
            <p>
              MindBridge is for reflection and organizing observations. It doesn’t diagnose,
              prescribe, or replace care from a qualified professional.
            </p>
          </section>

          <footer className="page-footer">
            <span>
              MindBridge <span className="footer-separator">·</span>{" "}
              <Link to="/about">Built by Samraat Yadav &amp; Atharv Singh Sengar</Link>
            </span>
            <Link to="/support">
              Support is always okay to ask for <ArrowRight size={13} />
            </Link>
          </footer>
        </main>
      </div>

      <QuickVeil open={veilOpen} onClose={() => setVeilOpen(false)} />
      <SiteGuideDialog
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onActivateVeil={() => {
          setGuideOpen(false);
          setVeilOpen(true);
        }}
      />
      <ExhibitionDock
        open={exhibitOpen}
        activeRoute={active}
        onClose={() => setExhibitOpen(false)}
      />
    </div>
  );
}
