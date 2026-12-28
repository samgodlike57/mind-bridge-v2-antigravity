import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Brain,
  Check,
  Compass,
  FlaskConical,
  Heart,
  LifeBuoy,
  LockKeyhole,
  MessageCircleHeart,
  Plus,
  Send,
  Sparkles,
  Sun,
  Wind,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { GuardianGate } from "@/components/mindbridge/guardian-gate";
import { MindBridgeLayout } from "@/components/mindbridge/layout";
import { useMindBridge } from "@/components/mindbridge/mindbridge-provider";
import { ResonanceOrb } from "@/components/mindbridge/resonance-orb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { summarizeCheckInPatterns } from "@/lib/triage";

const MOODS = [
  { value: 1, label: "Heavy", face: "😔" },
  { value: 2, label: "Low", face: "😟" },
  { value: 3, label: "Okay", face: "😐" },
  { value: 4, label: "Good", face: "🙂" },
  { value: 5, label: "Bright", face: "😊" },
] as const;

const HOME_PROMPTS = [
  "Exams and deadlines feel overwhelming today",
  "Neend nahi aa rahi, mind keeps racing",
  "I want a quiet place to organize my thoughts",
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MindBridge — a gentle space to check in" },
      {
        name: "description",
        content:
          "A calm, private-first space to talk things out, log daily mood & sleep, take a grounding pause, and find trusted support.",
      },
      { property: "og:title", content: "MindBridge — a gentle space to check in" },
      {
        property: "og:description",
        content: "Take a breath, check in with yourself, and reflect at your own pace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const {
    isReady,
    demoMode,
    palette,
    calmMotion,
    checkIns,
    threads,
    smallWins,
    consentSatisfied,
    saveCheckIn,
    sendMessageToThread,
    addSmallWin,
    toggleDemoMode,
  } = useMindBridge();

  const [chatInput, setChatInput] = useState("");
  const [quickMood, setQuickMood] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [quickNote, setQuickNote] = useState("");
  const [quickSavedText, setQuickSavedText] = useState("");
  const [winInput, setWinInput] = useState("");
  const [drawnWin, setDrawnWin] = useState<string | null>(null);
  const [showConsentInline, setShowConsentInline] = useState(false);
  const [pendingStarter, setPendingStarter] = useState<string | null>(null);
  const [isStartingChat, setIsStartingChat] = useState(false);

  const summary = useMemo(() => summarizeCheckInPatterns(checkIns), [checkIns]);
  const latestEntry = checkIns[0] ?? null;

  const launchChat = useCallback(
    async (text: string) => {
      if (!text || isStartingChat) return;
      setIsStartingChat(true);
      setPendingStarter(null);
      setShowConsentInline(false);
      setChatInput("");
      try {
        if (consentSatisfied) {
          await navigate({
            to: "/chat",
            search: { starter: text },
          });
          return;
        }
        const thread = await sendMessageToThread(null, text);
        if (thread) {
          await navigate({
            to: "/chat/$threadId",
            params: { threadId: thread.id },
          });
        }
      } finally {
        setIsStartingChat(false);
      }
    },
    [consentSatisfied, isStartingChat, navigate, sendMessageToThread],
  );

  async function handleStartChat(promptText?: string) {
    const text = (promptText ?? chatInput).trim();
    if (!text || isStartingChat) return;
    if (!consentSatisfied && !demoMode) {
      setPendingStarter(text);
      setShowConsentInline(true);
      return;
    }
    await launchChat(text);
  }

  useEffect(() => {
    if (!pendingStarter) return;
    if (!consentSatisfied && !demoMode) return;
    void launchChat(pendingStarter);
  }, [consentSatisfied, demoMode, launchChat, pendingStarter]);

  async function handleQuickCheckIn(event: FormEvent) {
    event.preventDefault();
    if (quickMood === null || !isReady) return;
    if (!consentSatisfied && !demoMode) {
      setShowConsentInline(true);
      return;
    }
    await saveCheckIn({
      mood: quickMood,
      sleepHours: null,
      note: quickNote,
      triggerTags: [],
      durationNote: null,
    });
    setQuickSavedText(`Saved ${quickMood}/5 mood check-in to your timeline.`);
    setQuickMood(null);
    setQuickNote("");
  }

  function handleSaveWin(event: FormEvent) {
    event.preventDefault();
    if (!winInput.trim()) return;
    addSmallWin(winInput);
    setDrawnWin(winInput.trim());
    setWinInput("");
  }

  function handleDrawRandomWin() {
    if (smallWins.length === 0) return;
    const pick = smallWins[Math.floor(Math.random() * smallWins.length)];
    if (pick) setDrawnWin(pick.text);
  }

  return (
    <MindBridgeLayout active="home">
      <section
        className="welcome-section home-hero-card glass-panel"
        aria-labelledby="welcome-title"
      >
        <div className="home-hero-grid">
          <div className="home-hero-copy-col">
            <div className="home-hero-top-row">
              <div className="eyebrow">
                <span /> A CALM SPACE FOR YOU
              </div>
              <div className="home-hero-links-group">
                <button
                  type="button"
                  className="home-demo-link home-guide-link"
                  onClick={() => window.dispatchEvent(new CustomEvent("mindbridge:open-guide"))}
                >
                  <Compass size={13} /> How to use
                </button>
                <button type="button" className="home-demo-link" onClick={() => toggleDemoMode()}>
                  <FlaskConical size={13} />{" "}
                  {demoMode ? "Exit sample preview" : "Preview with sample data"}
                </button>
              </div>
            </div>

            <h1 id="welcome-title">You don’t have to carry it all at once.</h1>
            <p>
              Talk through what’s on your mind, check in with a 10-second mood pulse, take a guided
              pause, or prepare a doctor-ready summary—private by default.
            </p>

            <form
              className="home-chat-launcher glass-inset"
              onSubmit={(e) => {
                e.preventDefault();
                void handleStartChat();
              }}
            >
              <div className="home-chat-input-row">
                <MessageCircleHeart size={18} className="home-chat-icon" />
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="What’s on your mind? (EN or Hinglish)…"
                  aria-label="Start a reflection conversation"
                  maxLength={400}
                />
                <Button
                  type="submit"
                  disabled={!isReady || chatInput.trim().length === 0 || isStartingChat}
                >
                  <Send size={15} /> {isStartingChat ? "Opening chat…" : "Talk it out"}
                </Button>
              </div>
              <div className="home-starter-pills">
                {HOME_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="home-starter-pill"
                    disabled={isStartingChat}
                    onClick={() => void handleStartChat(prompt)}
                  >
                    <Sparkles size={12} /> {prompt}
                  </button>
                ))}
              </div>
            </form>

            <div className="welcome-detail">
              <LockKeyhole size={14} />
              <span>
                Browser-only by default · Tap <strong>Hide</strong> or press <code>Esc×2</code>{" "}
                anytime to veil
                <span className="desktop-only-inline">
                  {" "}
                  · <code>Shift+E</code> booth tour
                </span>
              </span>
            </div>
          </div>

          <div className="home-hero-orb-col">
            <ResonanceOrb palette={palette} calmMotion={calmMotion} />
          </div>
        </div>
      </section>

      {showConsentInline && !consentSatisfied && !demoMode && (
        <div
          className="quick-veil-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Age and privacy safety check"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowConsentInline(false);
              setPendingStarter(null);
            }
          }}
        >
          <div className="consent-modal-card glass-panel">
            <div className="consent-modal-head">
              <span className="card-kicker">One quick step before opening chat</span>
              <button
                type="button"
                className="glass-button"
                aria-label="Close safety check"
                onClick={() => {
                  setShowConsentInline(false);
                  setPendingStarter(null);
                }}
              >
                <X size={16} />
              </button>
            </div>
            <GuardianGate featureName="saving check-ins or starting a private chat" />
          </div>
        </div>
      )}

      <div className="home-duo-grid">
        <section className="home-pulse-strip glass-panel" aria-label="Quick mood pulse">
          <div className="home-pulse-header">
            <div>
              <div className="card-kicker">10-SECOND PULSE</div>
              <strong>How does right now feel?</strong>
            </div>
            <span>
              {latestEntry
                ? `Last: ${latestEntry.mood}/5 · ${new Date(latestEntry.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
                : "No pressure"}
            </span>
          </div>
          <div className="home-pulse-buttons" role="group" aria-label="Select mood from 1 to 5">
            {MOODS.map((m) => (
              <button
                key={m.value}
                type="button"
                className={`home-pulse-btn${quickMood === m.value ? " selected" : ""}`}
                aria-pressed={quickMood === m.value}
                onClick={() => {
                  setQuickMood(m.value);
                  setQuickSavedText("");
                }}
              >
                <span aria-hidden="true">{m.face}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>
          {quickMood !== null && (
            <form className="home-pulse-save-row" onSubmit={handleQuickCheckIn}>
              <Input
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                placeholder="Optional one-line note…"
                maxLength={240}
              />
              <Button type="submit" size="sm">
                <Check size={14} /> Save
              </Button>
            </form>
          )}
          {quickSavedText && (
            <p className="home-pulse-feedback" role="status">
              <Check size={14} /> {quickSavedText}{" "}
              <Link to="/check-in">View trends &amp; PDF →</Link>
            </p>
          )}
        </section>

        <section className="home-wins-card glass-panel" aria-label="Small wins and comfort jar">
          <div className="home-pulse-header">
            <div>
              <div className="card-kicker">SMALL WINS JAR</div>
              <strong>One tiny steady moment today</strong>
            </div>
            {smallWins.length > 0 && (
              <button type="button" className="inline-text-btn" onClick={handleDrawRandomWin}>
                Remind me ({smallWins.length})
              </button>
            )}
          </div>
          <form className="home-pulse-save-row" onSubmit={handleSaveWin}>
            <Input
              value={winInput}
              onChange={(e) => setWinInput(e.target.value)}
              placeholder="e.g., Took a walk, drank water"
              maxLength={180}
            />
            <Button type="submit" variant="outline" size="sm" disabled={!winInput.trim()}>
              <Plus size={14} /> Keep
            </Button>
          </form>
          {drawnWin ? (
            <div className="home-drawn-win glass-inset" role="status">
              <Sun size={14} /> <span>&ldquo;{drawnWin}&rdquo;</span>
            </div>
          ) : (
            <p className="home-wins-hint">
              Save small steadying wins here so future-you can draw one on harder days.
            </p>
          )}
        </section>
      </div>

      {threads.length > 0 && (
        <section className="home-recent-threads glass-panel" aria-label="Recent conversations">
          <div className="home-recent-head">
            <div>
              <div className="card-kicker">PICK UP WHERE YOU LEFT OFF</div>
              <h2>Recent conversations</h2>
            </div>
            <Link to="/chat" className="home-option-link">
              All threads <ArrowRight size={14} />
            </Link>
          </div>
          <div className="home-thread-chips">
            {threads.slice(0, 3).map((thread) => (
              <Link
                key={thread.id}
                to="/chat/$threadId"
                params={{ threadId: thread.id }}
                className="home-thread-card glass-inset"
              >
                <strong>{thread.title}</strong>
                <span>
                  {thread.messages.length} message{thread.messages.length === 1 ? "" : "s"} ·{" "}
                  {new Date(thread.updatedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="home-option-grid" aria-label="Choose a MindBridge space">
        <Link className="home-option-card glass-panel" to="/check-in">
          <span className="home-option-icon">
            <Heart size={20} />
          </span>
          <span className="card-kicker">
            {checkIns.length > 0
              ? `${checkIns.length} LOGGED · AVG ${summary.averageMood?.toFixed(1)}/5`
              : "NOTICE HOW YOU FEEL"}
          </span>
          <strong>Daily check-in &amp; PDF</strong>
          <span className="home-option-copy">
            Use the Feelings Explorer, track mood &amp; sleep trends, and export a doctor-ready PDF.
          </span>
          <span className="home-option-link">
            Open check-in <ArrowRight size={15} />
          </span>
        </Link>

        <Link className="home-option-card glass-panel" to="/pause">
          <span className="home-option-icon home-option-icon-lilac">
            <Wind size={20} />
          </span>
          <span className="card-kicker">INTERACTIVE CALM STUDIO</span>
          <strong>Small pause &amp; untangler</strong>
          <span className="home-option-copy">
            Guided breathing pacer, 5-4-3-2-1 grounding, Thought Untangler, and Small Wins Jar.
          </span>
          <span className="home-option-link">
            Take a pause <ArrowRight size={15} />
          </span>
        </Link>

        <Link className="home-option-card glass-panel" to="/support">
          <span className="home-option-icon home-option-icon-warm">
            <LifeBuoy size={20} />
          </span>
          <span className="card-kicker">ALWAYS AVAILABLE</span>
          <strong>Get support</strong>
          <span className="home-option-copy">
            Verified India helplines (Tele-MANAS 14416, CHILDLINE 1098), reach-out scripts &amp;
            safety plan.
          </span>
          <span className="home-option-link">
            Find support <ArrowRight size={15} />
          </span>
        </Link>
      </section>

      <section className="home-privacy-note glass-inset">
        <Brain size={18} />
        <p>
          Want to customize color themes, low-stimulation mode, editable memory notes, or optional
          cloud sync?
        </p>
        <Link to="/account">
          Account &amp; themes <ArrowRight size={14} />
        </Link>
      </section>
    </MindBridgeLayout>
  );
}
