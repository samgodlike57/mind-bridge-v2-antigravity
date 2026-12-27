import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Flame,
  Heart,
  MoonStar,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type SosJourneyId = "exam-hall" | "late-night" | "argument-cooldown";

interface SosStep {
  title: string;
  cue: string;
  actionPrompt: string;
  affirmation: string;
}

interface SosJourneyConfig {
  id: SosJourneyId;
  label: string;
  tagline: string;
  steps: [SosStep, SosStep, SosStep];
  reflectionSeed: string;
}

const STEP_DURATION_SECONDS = 60;

const SOS_JOURNEYS: SosJourneyConfig[] = [
  {
    id: "exam-hall",
    label: "Before an Exam Hall",
    tagline: "Steady test nerves & recall clearly",
    reflectionSeed:
      "I just finished the Before an Exam Hall 3-minute reset and want to steady my focus around upcoming exams.",
    steps: [
      {
        title: "Physiological Sigh",
        cue: "Two quick inhales through the nose, then one long slow exhale through the mouth.",
        actionPrompt: "Do 4 gentle double-sighs while dropping both shoulders away from your ears.",
        affirmation: "My heart rate can slow down right now; I am safe in this seat.",
      },
      {
        title: "Shrink the Paper",
        cue: "You do not have to solve the entire exam in minute one.",
        actionPrompt: "Picture opening only to the easiest question first to let memory warm up.",
        affirmation: "One clear question at a time is how steady marks are built.",
      },
      {
        title: "Lock Your Starting Anchor",
        cue: "Unclench your jaw, press both feet gently onto the floor, and roll your wrists once.",
        actionPrompt: "Repeat the anchor line once silently before turning the page.",
        affirmation: "I know enough to begin calmly and work step by step.",
      },
    ],
  },
  {
    id: "late-night",
    label: "2 AM Overthinking",
    tagline: "Quiet spiraling night thoughts",
    reflectionSeed:
      "I just used the 2 AM Overthinking 3-minute reset because my mind kept racing late at night.",
    steps: [
      {
        title: "Soften Eyes & Exhale",
        cue: "Look away from bright text and let your exhale run 2 seconds longer than your inhale.",
        actionPrompt: "Relax your forehead and eyelids while breathing gently for this minute.",
        affirmation: "My body needs rest, not another round of problem-solving tonight.",
      },
      {
        title: "Mental Parking Lot",
        cue: "Night silence amplifies worries without giving you daytime tools to act on them.",
        actionPrompt: "Name the loud thought and consciously schedule it for 10 AM tomorrow.",
        affirmation: "I can set this thought down until morning without forgetting it.",
      },
      {
        title: "Feel Gravity & Warmth",
        cue: "Notice the mattress, pillow, or chair holding 100% of your body weight right now.",
        actionPrompt: "Let your shoulders sink down on each slow out-breath.",
        affirmation: "Rest helps tomorrow’s version of me handle what tonight cannot solve.",
      },
    ],
  },
  {
    id: "argument-cooldown",
    label: "After a Heated Argument",
    tagline: "Cool adrenaline before reacting",
    reflectionSeed:
      "I just finished the After a Heated Argument 3-minute reset and want help untangling what happened.",
    steps: [
      {
        title: "Cool the Spike",
        cue: "Conflict floods the body with adrenaline for ~90 seconds — pause before typing or replying.",
        actionPrompt: "Place a hand over your collarbone, uncurl your fingers, and exhale slowly.",
        affirmation: "Pausing is strength; I do not owe an instant reaction.",
      },
      {
        title: "Separate Heat from Need",
        cue: "Notice the difference between winning the argument and protecting what actually matters.",
        actionPrompt: "Ask calmly: Was I feeling unheard, disrespected, or overwhelmed?",
        affirmation: "Understanding my real hurt matters more than landing a comeback.",
      },
      {
        title: "Choose the Next Honest Move",
        cue: "Decide whether you need 20 minutes of space first or one calm 'I felt…' message.",
        actionPrompt: "Picture speaking slowly and protecting both your peace and self-respect.",
        affirmation: "I can step back or speak calmly without losing my boundary.",
      },
    ],
  },
];

function getJourneyIcon(id: SosJourneyId) {
  if (id === "exam-hall") return BookOpen;
  if (id === "late-night") return MoonStar;
  return Flame;
}

export function SosResetStudio({
  onReflectInChat,
  onGoCheckIn,
}: {
  onReflectInChat: (seedPrompt: string) => void;
  onGoCheckIn: () => void;
}) {
  const [journeyId, setJourneyId] = useState<SosJourneyId>("exam-hall");
  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(STEP_DURATION_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const activeJourney = SOS_JOURNEYS.find((j) => j.id === journeyId) ?? SOS_JOURNEYS[0]!;
  const currentStep = activeJourney.steps[stepIndex] ?? activeJourney.steps[0];

  useEffect(() => {
    if (!isRunning || isCompleted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        if (stepIndex < 2) {
          setStepIndex((idx) => Math.min(2, idx + 1));
          return STEP_DURATION_SECONDS;
        }
        setIsRunning(false);
        setIsCompleted(true);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, isCompleted, stepIndex]);

  function selectJourney(id: SosJourneyId) {
    setJourneyId(id);
    setStepIndex(0);
    setSecondsLeft(STEP_DURATION_SECONDS);
    setIsRunning(false);
    setIsCompleted(false);
  }

  function handleNextStep() {
    if (stepIndex < 2) {
      setStepIndex((idx) => idx + 1);
      setSecondsLeft(STEP_DURATION_SECONDS);
    } else {
      setIsRunning(false);
      setSecondsLeft(0);
      setIsCompleted(true);
    }
  }

  function handleReset() {
    setStepIndex(0);
    setSecondsLeft(STEP_DURATION_SECONDS);
    setIsRunning(false);
    setIsCompleted(false);
  }

  const totalRemaining = isCompleted ? 0 : secondsLeft + (2 - stepIndex) * STEP_DURATION_SECONDS;
  const elapsedFraction =
    (3 * STEP_DURATION_SECONDS - totalRemaining) / (3 * STEP_DURATION_SECONDS);
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <section
      className="sos-journey-card glass-panel reveal"
      aria-label="3-minute SOS reset journeys"
    >
      <div className="sos-head">
        <div>
          <span className="eyebrow">
            <ShieldAlert size={13} /> 3-MINUTE SOS RESET JOURNEYS
          </span>
          <h2>Guided relief for high-pressure moments.</h2>
          <p className="muted-copy">
            Pick what matches your moment right now. Three calm 60-second steps walk your body and
            mind down together.
          </p>
        </div>
        <div className="sos-timer-badge" aria-live="polite">
          <strong>
            {mins}:{secs}
          </strong>
          <span>{isCompleted ? "Reset complete" : `Step ${stepIndex + 1} of 3`}</span>
        </div>
      </div>

      <div className="sos-scenario-grid" role="group" aria-label="Choose an SOS scenario">
        {SOS_JOURNEYS.map((item) => {
          const Icon = getJourneyIcon(item.id);
          const selected = item.id === journeyId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectJourney(item.id)}
              className={`sos-scenario-btn glass-inset${selected ? " active" : ""}`}
              aria-pressed={selected}
            >
              <div className="sos-scenario-icon">
                <Icon size={16} />
              </div>
              <div>
                <strong>{item.label}</strong>
                <span>{item.tagline}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="sos-progress-track" aria-hidden="true">
        <div
          className="sos-progress-fill"
          style={{ width: `${Math.round(Math.min(1, Math.max(0, elapsedFraction)) * 100)}%` }}
        />
      </div>

      <div className="sos-step-pills" role="tablist" aria-label="Journey steps">
        {activeJourney.steps.map((step, idx) => {
          const isCurrent = !isCompleted && idx === stepIndex;
          const isDone = isCompleted || idx < stepIndex;
          return (
            <button
              key={step.title}
              type="button"
              onClick={() => {
                setIsCompleted(false);
                setStepIndex(idx);
                setSecondsLeft(STEP_DURATION_SECONDS);
              }}
              className={`sos-step-pill${isCurrent ? " active" : ""}${isDone ? " done" : ""}`}
            >
              <span>0{idx + 1}</span>
              <span>{step.title}</span>
            </button>
          );
        })}
      </div>

      {isCompleted ? (
        <div className="sos-complete-box glass-inset">
          <div className="sos-complete-badge">
            <Sparkles size={15} />
            <span>3-Minute Reset Finished</span>
          </div>
          <h3>You gave yourself three real minutes of steadiness.</h3>
          <p className="muted-copy">
            Notice if your shoulders feel even 10% lighter. Want to unpack this further in chat, log
            how you feel now, or run another minute?
          </p>
          <div className="sos-controls">
            <Button type="button" onClick={() => onReflectInChat(activeJourney.reflectionSeed)}>
              Unpack in Reflect Chat <ArrowRight size={15} />
            </Button>
            <Button type="button" variant="secondary" onClick={onGoCheckIn}>
              <Heart size={15} /> Log mood in Check-In
            </Button>
            <Button type="button" variant="ghost" onClick={handleReset}>
              <RefreshCw size={15} /> Restart 3m
            </Button>
          </div>
        </div>
      ) : (
        <div className="sos-active-stage glass-inset">
          <span className="sos-stage-tag">
            STEP {stepIndex + 1} OF 3 · {activeJourney.label.toUpperCase()}
          </span>
          <h3>{currentStep.title}</h3>
          <p className="sos-stage-cue">{currentStep.cue}</p>
          <div className="sos-stage-prompt">
            <strong>Do this now:</strong> {currentStep.actionPrompt}
          </div>
          <blockquote className="sos-affirmation">“{currentStep.affirmation}”</blockquote>

          <div className="sos-controls">
            <Button type="button" onClick={() => setIsRunning((running) => !running)}>
              {isRunning ? <Pause size={15} /> : <Play size={15} />}
              {isRunning
                ? "Pause timer"
                : secondsLeft === STEP_DURATION_SECONDS
                  ? "Start 60s step"
                  : "Resume"}
            </Button>
            <Button type="button" variant="secondary" onClick={handleNextStep}>
              {stepIndex < 2 ? "Next step" : "Finish reset"} <ArrowRight size={15} />
            </Button>
            <Button type="button" variant="ghost" onClick={handleReset}>
              <RefreshCw size={15} /> Reset
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
