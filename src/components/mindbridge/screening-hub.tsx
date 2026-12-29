import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Check,
  HeartPulse,
  MoonStar,
  Sparkles,
  Target,
  Waves,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  getQuestions,
  scoreScreening,
  SCREENING_TESTS,
  type AnswerValue,
  type ScreeningMode,
  type ScreeningTest,
} from "@/data/screeningTests";
import { ANSWER_OPTIONS } from "@/lib/screening-quiz";
import { ScreeningReport } from "./screening-report";

interface ScreeningHubProps {
  mode: ScreeningMode;
}

type Phase = "catalog" | "questions" | "analyzing" | "report";

const TEST_ICONS = {
  heart: HeartPulse,
  anxiety: Waves,
  focus: Target,
  stress: MoonStar,
  wellness: Brain,
};

export function ScreeningHub({ mode }: ScreeningHubProps) {
  const [phase, setPhase] = useState<Phase>("catalog");
  const [test, setTest] = useState<ScreeningTest | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);

  const questions = useMemo(() => (test ? getQuestions(test, mode) : []), [test, mode]);
  const question = questions[index];
  const selected = question ? answers[question.id] : undefined;
  const isLast = index === questions.length - 1;
  const report = useMemo(
    () => (phase === "report" && test ? scoreScreening(test, mode, answers) : null),
    [phase, test, mode, answers],
  );

  useEffect(() => {
    if (phase !== "analyzing") return;
    const timer = window.setTimeout(() => setPhase("report"), 1500);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === "questions") headingRef.current?.focus();
  }, [index, phase]);

  useEffect(() => {
    if (phase === "report") window.scrollTo({ top: 0, behavior: "smooth" });
  }, [phase]);

  function startTest(nextTest: ScreeningTest) {
    setTest(nextTest);
    setIndex(0);
    setAnswers({});
    setPhase("questions");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function backToCatalog() {
    setTest(null);
    setIndex(0);
    setAnswers({});
    setPhase("catalog");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function selectAnswer(value: AnswerValue) {
    if (!question) return;
    setAnswers((current) => ({ ...current, [question.id]: value }));
  }

  function nextQuestion() {
    if (selected === undefined) return;
    if (isLast) setPhase("analyzing");
    else setIndex((current) => current + 1);
  }

  if (phase === "catalog") {
    return (
      <div className="screening-catalog">
        <section className="page-intro screening-catalog-intro">
          <div className="eyebrow">
            <span /> MENTAL HEALTH SCREENING CATALOG
          </div>
          <h1>Choose a screening</h1>
          <p>
            Each screening focuses on a different area of mental wellness. Pick what feels most
            relevant today.
          </p>
        </section>

        <nav className="screening-mode-toggle" aria-label="Screening depth">
          <Link
            to="/quiz/quick"
            aria-current={mode === "quick" ? "page" : undefined}
            className={mode === "quick" ? "active" : ""}
          >
            Quick Check-In <span>7 Qs</span>
          </Link>
          <Link
            to="/quiz/comprehensive"
            aria-current={mode === "comprehensive" ? "page" : undefined}
            className={mode === "comprehensive" ? "active" : ""}
          >
            Comprehensive Screening <span>24 Qs</span>
          </Link>
        </nav>

        <section className="screening-test-grid" aria-label="Available mental health screenings">
          {SCREENING_TESTS.map((item) => {
            const Icon = TEST_ICONS[item.icon];
            return (
              <article key={item.id} className="screening-test-card glass-panel">
                <div className="screening-test-icon" aria-hidden="true">
                  <Icon size={22} />
                </div>
                <span className="screening-test-count">
                  {mode === "quick" ? "7 Questions" : "24 Questions"}
                </span>
                <h2>{item.name}</h2>
                <p>{item.description}</p>
                <button type="button" onClick={() => startTest(item)}>
                  Start Screening <ArrowRight size={16} />
                </button>
              </article>
            );
          })}
        </section>
        <p className="screening-hub-reassurance">
          Educational self-reflection only—not a diagnosis or emergency service.
        </p>
      </div>
    );
  }

  if (phase === "analyzing") {
    return (
      <section
        className="quiz-analyzing glass-panel"
        role="status"
        aria-live="polite"
        aria-label="Analyzing your answers"
      >
        <div className="quiz-analyzing-pulse" aria-hidden="true">
          <Sparkles size={22} />
        </div>
        <strong>Analyzing your symptom patterns…</strong>
        <span>Looking across the patterns you shared.</span>
        <div className="quiz-analyzing-bar" aria-hidden="true">
          <span />
        </div>
      </section>
    );
  }

  if (phase === "report" && report) {
    return (
      <ScreeningReport
        report={report}
        answers={answers}
        onTakeAnother={backToCatalog}
        onRetake={() => test && startTest(test)}
      />
    );
  }

  if (!test || !question) return null;

  const progress = Math.round(((index + (selected !== undefined ? 1 : 0)) / questions.length) * 100);
  const domain = test.domains.find((item) => item.id === question.domainId);

  return (
    <section className="quiz-card glass-panel" aria-labelledby="quiz-question-text">
      <button type="button" className="screening-back-link" onClick={backToCatalog}>
        <ArrowLeft size={15} /> Back to screenings
      </button>
      <div className="quiz-progress-row">
        <span className="card-kicker">
          QUESTION {index + 1} OF {questions.length}
        </span>
        <span className="quiz-domain-chip">{domain?.shortTitle}</span>
      </div>
      <div
        className="quiz-progress-track"
        role="progressbar"
        aria-label="Quiz progress"
        aria-valuemin={0}
        aria-valuemax={questions.length}
        aria-valuenow={Object.keys(answers).length}
      >
        <span style={{ width: `${progress}%` }} />
      </div>

      <p className="quiz-timeframe">Over the past 2 weeks, how often have you…</p>
      <h2 id="quiz-question-text" ref={headingRef} tabIndex={-1} className="quiz-question">
        {question.text}
      </h2>

      <fieldset className="quiz-options">
        <legend className="sr-only">{question.text}</legend>
        {ANSWER_OPTIONS.map((option) => {
          const isSelected = selected === option.value;
          return (
            <label
              key={option.value}
              className={`quiz-option glass-inset${isSelected ? " selected" : ""}`}
            >
              <input
                type="radio"
                name={question.id}
                value={option.value}
                checked={isSelected}
                onChange={() => selectAnswer(option.value)}
                className="sr-only"
              />
              <span className="quiz-option-indicator" aria-hidden="true">
                {isSelected && <Check size={13} />}
              </span>
              <span className="quiz-option-label">{option.label}</span>
            </label>
          );
        })}
      </fieldset>

      <div className="quiz-nav-row">
        <Button
          type="button"
          variant="outline"
          onClick={() => setIndex((current) => Math.max(0, current - 1))}
          disabled={index === 0}
        >
          <ArrowLeft size={16} /> Back
        </Button>
        <span className="quiz-nav-hint" aria-live="polite">
          {selected === undefined ? "Choose an answer to continue" : ""}
        </span>
        <Button type="button" onClick={nextQuestion} disabled={selected === undefined}>
          {isLast ? "See my results" : "Next"} <ArrowRight size={16} />
        </Button>
      </div>
    </section>
  );
}
