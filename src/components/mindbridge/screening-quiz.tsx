import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ANSWER_OPTIONS,
  QUIZ_DOMAINS,
  QUIZ_QUESTIONS,
  scoreQuiz,
  type AnswerValue,
} from "@/lib/screening-quiz";
import { ScreeningReport } from "./screening-report";

type Phase = "questions" | "analyzing" | "report";

const ANALYZING_DURATION_MS = 1800;

export function ScreeningQuiz() {
  const [phase, setPhase] = useState<Phase>("questions");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasNavigated = useRef(false);

  const total = QUIZ_QUESTIONS.length;
  const question = QUIZ_QUESTIONS[index]!;
  const domain = QUIZ_DOMAINS[question.domain];
  const selected = answers[question.id];
  const answeredCount = Object.keys(answers).length;
  const isLast = index === total - 1;
  const progress = Math.round(((index + (selected !== undefined ? 1 : 0)) / total) * 100);

  const report = useMemo(() => (phase === "report" ? scoreQuiz(answers) : null), [phase, answers]);

  useEffect(() => {
    if (phase !== "analyzing") return;
    const timer = window.setTimeout(() => setPhase("report"), ANALYZING_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "questions" || !hasNavigated.current) return;
    headingRef.current?.focus();
  }, [index, phase]);

  useEffect(() => {
    if (phase === "report") window.scrollTo({ top: 0, behavior: "smooth" });
  }, [phase]);

  function handleSelect(value: AnswerValue) {
    setAnswers((prev) => ({ ...prev, [question.id]: value }));
  }

  function handleNext() {
    if (selected === undefined) return;
    hasNavigated.current = true;
    if (isLast) {
      setPhase("analyzing");
      return;
    }
    setIndex((i) => Math.min(i + 1, total - 1));
  }

  function handleBack() {
    hasNavigated.current = true;
    setIndex((i) => Math.max(i - 1, 0));
  }

  function handleRetake() {
    hasNavigated.current = false;
    setAnswers({});
    setIndex(0);
    setPhase("questions");
    window.scrollTo({ top: 0, behavior: "smooth" });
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
        <span>Looking across focus, anxiety, mood, and stress.</span>
        <div className="quiz-analyzing-bar" aria-hidden="true">
          <span />
        </div>
      </section>
    );
  }

  if (phase === "report" && report) {
    return <ScreeningReport report={report} answers={answers} onRetake={handleRetake} />;
  }

  return (
    <section className="quiz-card glass-panel" aria-labelledby="quiz-question-text">
      <div className="quiz-progress-row">
        <span className="card-kicker">
          QUESTION {index + 1} OF {total}
        </span>
        <span className="quiz-domain-chip">{domain.shortTitle}</span>
      </div>
      <div
        className="quiz-progress-track"
        role="progressbar"
        aria-label="Quiz progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={answeredCount}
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
                onChange={() => handleSelect(option.value)}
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
        <Button type="button" variant="outline" onClick={handleBack} disabled={index === 0}>
          <ArrowLeft size={16} /> Back
        </Button>
        <span className="quiz-nav-hint" aria-live="polite">
          {selected === undefined ? "Choose an answer to continue" : ""}
        </span>
        <Button type="button" onClick={handleNext} disabled={selected === undefined}>
          {isLast ? "See my results" : "Next"} <ArrowRight size={16} />
        </Button>
      </div>
    </section>
  );
}
