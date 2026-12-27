import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Brain,
  Check,
  Eye,
  Feather,
  Heart,
  MessageCircleHeart,
  Pause,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { MindBridgeLayout } from "@/components/mindbridge/layout";
import { useMindBridge } from "@/components/mindbridge/mindbridge-provider";
import { SosResetStudio } from "@/components/mindbridge/sos-reset-studio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type PauseTabId = "breathe" | "sos" | "grounding" | "untangler" | "wins";
type PauseModeId = "gentle-4-6" | "box-4" | "calm-4-7-8" | "visual-anchor";

interface PausePhase {
  label: string;
  seconds: number;
  scale: number;
}

const PAUSE_MODES: Record<
  PauseModeId,
  { title: string; subtitle: string; phases: PausePhase[]; usesBreath: boolean }
> = {
  "gentle-4-6": {
    title: "Gentle 4–6",
    subtitle: "Longer exhale helps settle a racing pulse.",
    usesBreath: true,
    phases: [
      { label: "Breathe in gently", seconds: 4, scale: 1.22 },
      { label: "Let it out slowly", seconds: 6, scale: 0.88 },
    ],
  },
  "box-4": {
    title: "Box 4–4–4–4",
    subtitle: "Steady four-count rhythm for focus and calm.",
    usesBreath: true,
    phases: [
      { label: "Inhale smoothly", seconds: 4, scale: 1.22 },
      { label: "Rest lightly", seconds: 4, scale: 1.22 },
      { label: "Exhale softly", seconds: 4, scale: 0.88 },
      { label: "Pause gently", seconds: 4, scale: 0.88 },
    ],
  },
  "calm-4-7-8": {
    title: "Rest 4–7–8",
    subtitle: "Slow nighttime wind-down cadence.",
    usesBreath: true,
    phases: [
      { label: "Inhale quietly", seconds: 4, scale: 1.22 },
      { label: "Hold comfortably", seconds: 7, scale: 1.22 },
      { label: "Slow exhale", seconds: 8, scale: 0.88 },
    ],
  },
  "visual-anchor": {
    title: "Visual Anchor (No Breath)",
    subtitle: "Keep your eyes softly resting on the ring—no breath focus needed.",
    usesBreath: false,
    phases: [
      { label: "Notice one calm colour near you", seconds: 6, scale: 1.15 },
      { label: "Let your shoulders drop an inch", seconds: 6, scale: 0.94 },
    ],
  },
};

const GROUNDING_STEPS = [
  { count: 5, sense: "See", prompt: "Name 5 ordinary things you can see around you right now." },
  {
    count: 4,
    sense: "Touch",
    prompt: "Notice 4 textures your hands, clothes, or feet are touching.",
  },
  { count: 3, sense: "Hear", prompt: "Listen for 3 quiet or distant sounds without judging them." },
  {
    count: 2,
    sense: "Smell or Air",
    prompt: "Notice 2 scents, or simply the temperature of the air.",
  },
  {
    count: 1,
    sense: "Kind thought",
    prompt: "Pick 1 gentle reminder you'd offer a close friend today.",
  },
] as const;

const REFLECTION_PROMPTS = {
  en: [
    "What feels most present for you right now—even in just five words?",
    "What is one tiny thing you can put down until tomorrow?",
    "If a friend felt exactly like this today, what kind thing would you tell them?",
    "What helped you get through a hard afternoon earlier this month?",
  ],
  hinglish: [
    "Abhi is moment mein sabse zyada kya chal raha hai—sirf 4–5 words mein likh sakte ho?",
    "Kaunsi ek cheez aap aaj ke liye side mein rakh sakte ho?",
    "Agar aapke close friend ko aisa feel ho raha hota, toh aap unhe kya kehte?",
    "Aaj body ya mind ko thoda halka karne ke liye ek chhota step kya ho sakta hai?",
  ],
} as const;

const REFRAME_LENSES = [
  "Is this a 100% permanent fact, or a loud worried guess while tired?",
  "If a younger sibling or close friend thought this, what gentle truth would I remind them?",
  "Even if things feel messy right now, what is still within my next 30 minutes?",
] as const;

export const Route = createFileRoute("/pause")({
  head: () => ({
    meta: [
      { title: "Small pause studio — MindBridge" },
      {
        name: "description",
        content:
          "Interactive breathing pacer, trauma-informed visual anchor, 5-4-3-2-1 sensory grounding, Thought Untangler, and Small Wins Jar.",
      },
      { property: "og:title", content: "Small pause — MindBridge" },
      {
        property: "og:description",
        content: "Make a little room to settle and notice what is here, at your own pace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PausePage,
});

function playSoftChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(396, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.7);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.75);
  } catch {
    // Web audio is optional; ignore browser restrictions gracefully.
  }
}

function PausePage() {
  const navigate = useNavigate();
  const { smallWins, addSmallWin, deleteSmallWin, addMemoryFact, demoMode } = useMindBridge();

  const [activeTab, setActiveTab] = useState<PauseTabId>("breathe");
  const [modeId, setModeId] = useState<PauseModeId>("gentle-4-6");
  const [isRunning, setIsRunning] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(PAUSE_MODES["gentle-4-6"].phases[0]!.seconds);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [groundingChecked, setGroundingChecked] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [groundingInputs, setGroundingInputs] = useState<string[]>(["", "", "", "", ""]);

  // Thought Untangler state
  const [loudThought, setLoudThought] = useState("");
  const [chosenLens, setChosenLens] = useState<string>(REFRAME_LENSES[0]);
  const [kinderThought, setKinderThought] = useState("");
  const [untangleReleased, setUntangleReleased] = useState(false);
  const [untangleSavedMsg, setUntangleSavedMsg] = useState("");

  // Small Wins Jar state
  const [winDraft, setWinDraft] = useState("");
  const [spotlightWin, setSpotlightWin] = useState<string | null>(null);

  // Reflection prompt studio state
  const [promptLang, setPromptLang] = useState<"en" | "hinglish">("en");
  const [promptIdx, setPromptIdx] = useState(0);
  const [reflectionDraft, setReflectionDraft] = useState("");

  const currentMode = PAUSE_MODES[modeId];
  const currentPhase = currentMode.phases[phaseIndex] ?? currentMode.phases[0]!;
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  useEffect(() => {
    setIsRunning(false);
    setPhaseIndex(0);
    setSecondsLeft(PAUSE_MODES[modeId].phases[0]!.seconds);
  }, [modeId]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIndex((idx) => {
          const nextIdx = (idx + 1) % currentMode.phases.length;
          if (nextIdx === 0) {
            setCyclesCompleted((c) => c + 1);
          }
          if (soundRef.current) {
            playSoftChime();
          }
          const nextPhase = currentMode.phases[nextIdx] ?? currentMode.phases[0]!;
          setSecondsLeft(nextPhase.seconds);
          return nextIdx;
        });
        return 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning, currentMode]);

  const groundingProgress = useMemo(
    () => groundingChecked.filter(Boolean).length,
    [groundingChecked],
  );

  const currentPromptText = REFLECTION_PROMPTS[promptLang][promptIdx] ?? REFLECTION_PROMPTS.en[0];

  function handleResetPacer() {
    setIsRunning(false);
    setPhaseIndex(0);
    setSecondsLeft(currentMode.phases[0]!.seconds);
    setCyclesCompleted(0);
  }

  function handleReleaseThought() {
    setUntangleReleased(true);
    setUntangleSavedMsg("Released — you don't have to keep holding that thought here.");
    setTimeout(() => {
      setLoudThought("");
      setKinderThought("");
      setUntangleReleased(false);
    }, 900);
  }

  function handleSaveWin(e: FormEvent) {
    e.preventDefault();
    if (!winDraft.trim()) return;
    addSmallWin(winDraft);
    setSpotlightWin(winDraft.trim());
    setWinDraft("");
  }

  return (
    <MindBridgeLayout active="pause">
      <section className="page-intro" aria-labelledby="pause-page-title">
        <div className="eyebrow">
          <span /> A MOMENT TO RESET
        </div>
        <h1 id="pause-page-title">A small pause can be enough.</h1>
        <p>
          Pick one quiet tool below—breathing or visual anchor, 3-minute SOS reset, 5-4-3-2-1
          grounding, Thought Untangler, or your Small Wins Jar.
        </p>
      </section>

      <div className="studio-tab-bar glass-panel" role="tablist" aria-label="Pause studio tools">
        {(
          [
            { id: "breathe", label: "Breathing & Anchor", icon: Wind },
            { id: "sos", label: "SOS Reset (3m)", icon: ShieldAlert },
            { id: "grounding", label: "5-4-3-2-1 Grounding", icon: Eye },
            { id: "untangler", label: "Thought Untangler", icon: Feather },
            { id: "wins", label: `Small Wins Jar (${smallWins.length})`, icon: Sun },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`studio-tab-btn${isSelected ? " active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={15} /> <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "sos" && (
        <SosResetStudio
          onReflectInChat={(seedPrompt) => {
            void navigate({
              to: "/chat",
              search: { starter: seedPrompt },
            });
          }}
          onGoCheckIn={() => {
            void navigate({ to: "/check-in" });
          }}
        />
      )}

      {activeTab === "breathe" && (
        <section className="pause-page-card glass-panel" aria-labelledby="pause-guide-title">
          <div className="pause-mode-tabs" role="tablist" aria-label="Choose pause style">
            {(Object.keys(PAUSE_MODES) as PauseModeId[]).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={modeId === id}
                className={`pause-mode-tab${modeId === id ? " active" : ""}`}
                onClick={() => setModeId(id)}
              >
                {PAUSE_MODES[id].title}
              </button>
            ))}
          </div>

          <div
            className="pause-art pause-art-interactive"
            style={{
              transform: isRunning ? `scale(${currentPhase.scale})` : "scale(1)",
              transitionDuration: `${currentPhase.seconds}s`,
            }}
            aria-hidden="true"
          >
            <span className="pause-ring pause-ring-outer" />
            <span className="pause-ring pause-ring-inner" />
            <span className="pause-center">
              {isRunning ? <strong>{secondsLeft}s</strong> : <Wind size={24} />}
            </span>
          </div>

          <div className="card-kicker">{currentMode.title.toUpperCase()}</div>
          <h2 id="pause-guide-title" aria-live="polite">
            {isRunning ? currentPhase.label : currentMode.subtitle}
          </h2>

          <div className="pause-controls-row">
            <Button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="pause-play-btn"
            >
              {isRunning ? (
                <>
                  <Pause size={16} /> Pause
                </>
              ) : (
                <>
                  <Play size={16} /> Start {currentMode.usesBreath ? "pacing" : "anchor"}
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={handleResetPacer}>
              <RefreshCw size={15} /> Reset
            </Button>
            <Button
              type="button"
              variant="ghost"
              aria-pressed={soundEnabled}
              onClick={() => setSoundEnabled((s) => !s)}
              title="Toggle gentle phase chime"
            >
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              <span>{soundEnabled ? "Chime on" : "Muted"}</span>
            </Button>
          </div>

          <div className="pause-stats-strip glass-inset">
            <span>
              Phase: <strong>{currentPhase.label}</strong>
            </span>
            <span>
              Cycles completed: <strong>{cyclesCompleted}</strong>
            </span>
          </div>

          <p className="pause-comfort-note">
            <Eye size={16} /> If focusing on your breath doesn’t feel comfortable, choose{" "}
            <button
              type="button"
              className="inline-text-btn"
              onClick={() => setModeId("visual-anchor")}
            >
              Visual Anchor (No Breath)
            </button>{" "}
            and simply notice one thing you can see.
          </p>
        </section>
      )}

      {activeTab === "grounding" && (
        <section className="grounding-card glass-panel" aria-labelledby="grounding-title">
          <div className="card-heading-row">
            <div>
              <div className="card-kicker">5-4-3-2-1 SENSORY GROUNDING</div>
              <h2 id="grounding-title">Come back into the room slowly</h2>
              <p className="card-subtitle">
                Tap each step as you notice it, or jot a word—nothing here is saved unless you
                choose.
              </p>
            </div>
            <span className="local-only-badge">{groundingProgress} / 5 done</span>
          </div>

          <div className="grounding-progress-track" aria-hidden="true">
            <div
              className="grounding-progress-fill"
              style={{ width: `${(groundingProgress / 5) * 100}%` }}
            />
          </div>

          <div className="grounding-steps-list">
            {GROUNDING_STEPS.map((step, idx) => {
              const checked = groundingChecked[idx] ?? false;
              return (
                <div
                  key={step.sense}
                  className={`grounding-step-item glass-inset${checked ? " done" : ""}`}
                >
                  <button
                    type="button"
                    className="grounding-check-btn"
                    aria-pressed={checked}
                    aria-label={`Mark ${step.count} ${step.sense} complete`}
                    onClick={() =>
                      setGroundingChecked((prev) => prev.map((val, i) => (i === idx ? !val : val)))
                    }
                  >
                    {checked ? <Check size={14} /> : step.count}
                  </button>
                  <div className="grounding-step-copy">
                    <strong>
                      {step.count} · {step.sense}
                    </strong>
                    <p>{step.prompt}</p>
                    <Input
                      value={groundingInputs[idx] ?? ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setGroundingInputs((prev) =>
                          prev.map((item, i) => (i === idx ? val : item)),
                        );
                      }}
                      placeholder="Optional note…"
                      maxLength={120}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {groundingProgress === 5 && (
            <div className="grounding-complete-banner glass-inset" role="status">
              <Heart size={16} />
              <span>
                Nice job taking five quiet steps. You can stay right here or move on gently.
              </span>
              <button
                type="button"
                className="inline-text-btn"
                onClick={() => {
                  setGroundingChecked([false, false, false, false, false]);
                  setGroundingInputs(["", "", "", "", ""]);
                }}
              >
                Clear steps
              </button>
            </div>
          )}
        </section>
      )}

      {activeTab === "untangler" && (
        <section
          className={`untangler-card glass-panel${untangleReleased ? " releasing" : ""}`}
          aria-labelledby="untangler-title"
        >
          <div className="card-heading-row">
            <div>
              <div className="card-kicker">GENTLE CBT-STYLE REFRAMING</div>
              <h2 id="untangler-title">Untangle one looping thought</h2>
              <p className="card-subtitle">
                Put a loud worry down in writing, view it through a gentler lens, and choose whether
                to release it or keep a calmer reminder.
              </p>
            </div>
            <div className="heading-art" aria-hidden="true">
              <Feather size={20} />
            </div>
          </div>

          <label className="checkin-field">
            <span className="field-label">1. What loud thought is repeating right now?</span>
            <Textarea
              value={loudThought}
              onChange={(e) => {
                setLoudThought(e.target.value);
                setUntangleSavedMsg("");
              }}
              placeholder="e.g., If I don't finish everything tonight, everything is ruined…"
              maxLength={350}
              className="checkin-notes"
            />
          </label>

          <div className="checkin-field">
            <span className="field-label">2. Pick a calmer perspective lens</span>
            <div className="untangler-lenses">
              {REFRAME_LENSES.map((lens) => (
                <button
                  key={lens}
                  type="button"
                  className={`untangler-lens-btn glass-inset${chosenLens === lens ? " active" : ""}`}
                  onClick={() => setChosenLens(lens)}
                >
                  {lens}
                </button>
              ))}
            </div>
          </div>

          <label className="checkin-field">
            <span className="field-label">3. A kinder, realistic thought I can hold instead</span>
            <Textarea
              value={kinderThought}
              onChange={(e) => setKinderThought(e.target.value)}
              placeholder="e.g., Doing one small section tonight and resting is enough for today."
              maxLength={300}
              className="checkin-notes"
            />
          </label>

          <div className="reflection-studio-actions">
            <Button
              type="button"
              disabled={!kinderThought.trim() || demoMode}
              onClick={async () => {
                await addMemoryFact(`Gentle reminder: ${kinderThought.trim()}`);
                setUntangleSavedMsg("Saved this kinder reminder to your editable memory.");
              }}
            >
              <Brain size={15} /> Save kinder reminder
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!loudThought.trim() && !kinderThought.trim()}
              onClick={handleReleaseThought}
            >
              <Sparkles size={15} /> Let the worry fade away
            </Button>
          </div>

          {untangleSavedMsg && (
            <p className="home-pulse-feedback" role="status">
              <Check size={14} /> {untangleSavedMsg}
            </p>
          )}
        </section>
      )}

      {activeTab === "wins" && (
        <section className="wins-studio-card glass-panel" aria-labelledby="wins-title">
          <div className="card-heading-row">
            <div>
              <div className="card-kicker">GRATITUDE &amp; SMALL WINS JAR</div>
              <h2 id="wins-title">Collect small moments that helped</h2>
              <p className="card-subtitle">
                Tiny moments count—drinking water, finishing one email, smiling at a pet, or asking
                for help.
              </p>
            </div>
            {smallWins.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const pick = smallWins[Math.floor(Math.random() * smallWins.length)];
                  if (pick) setSpotlightWin(pick.text);
                }}
              >
                <Shuffle size={14} /> Draw a reminder
              </Button>
            )}
          </div>

          {spotlightWin && (
            <div className="wins-spotlight glass-inset" role="status">
              <Sun size={18} />
              <div>
                <span className="card-kicker">FROM YOUR JAR</span>
                <p>&ldquo;{spotlightWin}&rdquo;</p>
              </div>
            </div>
          )}

          <form className="memory-add-form" onSubmit={handleSaveWin}>
            <Input
              value={winDraft}
              onChange={(e) => setWinDraft(e.target.value)}
              placeholder="Add one small win or soothing moment from today…"
              maxLength={220}
            />
            <Button type="submit" disabled={!winDraft.trim()}>
              <Plus size={15} /> Add to jar
            </Button>
          </form>

          {smallWins.length === 0 ? (
            <p className="memory-empty">Your Small Wins Jar is empty—add one small moment above.</p>
          ) : (
            <ul className="memory-list">
              {smallWins.map((win) => (
                <li key={win.id} className="memory-item">
                  <div>
                    <span>{win.text}</span>
                    <div className="win-date-sub">
                      {new Date(win.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="chat-thread-delete"
                    aria-label="Remove small win"
                    onClick={() => deleteSmallWin(win.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section
        className="pause-reflection-studio glass-panel"
        aria-labelledby="reflection-studio-title"
      >
        <div className="reflection-studio-header">
          <div>
            <div className="card-kicker">QUIET REFLECTION PROMPT</div>
            <h2 id="reflection-studio-title">{currentPromptText}</h2>
          </div>
          <div className="reflection-studio-controls">
            <div className="lang-switch" role="group" aria-label="Prompt language">
              <button
                type="button"
                className={promptLang === "en" ? "active" : ""}
                onClick={() => setPromptLang("en")}
              >
                English
              </button>
              <button
                type="button"
                className={promptLang === "hinglish" ? "active" : ""}
                onClick={() => setPromptLang("hinglish")}
              >
                Hinglish
              </button>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setPromptIdx((idx) => (idx + 1) % REFLECTION_PROMPTS[promptLang].length)
              }
            >
              <Shuffle size={14} /> Another prompt
            </Button>
          </div>
        </div>

        <Textarea
          value={reflectionDraft}
          onChange={(e) => setReflectionDraft(e.target.value)}
          placeholder="Jot down whatever comes up—or leave it blank and simply read the prompt…"
          maxLength={600}
          className="checkin-notes"
        />

        <div className="reflection-studio-actions">
          <Button
            type="button"
            disabled={reflectionDraft.trim().length === 0}
            onClick={() => {
              void navigate({
                to: "/chat",
                search: { starter: reflectionDraft.trim() },
              });
            }}
          >
            <MessageCircleHeart size={15} /> Talk about this in Reflect chat
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={reflectionDraft.trim().length === 0}
            onClick={() => setReflectionDraft("")}
          >
            Let it go (clear)
          </Button>
        </div>
      </section>

      <div className="pause-page-links">
        <Link to="/check-in">
          Write a daily check-in <ArrowRight size={15} />
        </Link>
        <Link to="/support">
          I need some support <ArrowRight size={15} />
        </Link>
      </div>
    </MindBridgeLayout>
  );
}
