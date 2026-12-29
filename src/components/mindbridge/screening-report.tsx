import { Link } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  HeartHandshake,
  Info,
  LifeBuoy,
  MessageSquareText,
  Phone,
  Sprout,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import {
  actionPlan,
  answersByDomain,
  domainInterpretation,
  isCrisisLevel,
  keySymptomPatterns,
  primaryDomain,
  saveScreeningResult,
  TIER_BANDS,
  type AnswerValue,
  type QuizReport,
  type SymptomTier,
} from "@/lib/screening-quiz";
import { ScreeningExportDialog } from "./screening-export-dialog";

interface ScreeningReportProps {
  report: QuizReport;
  answers: Record<string, AnswerValue>;
  onRetake: () => void;
}

function TierBadge({ tier }: { tier: SymptomTier }) {
  return <span className={`quiz-tier-badge tier-${tier.toLowerCase()}`}>{tier}</span>;
}

function scrollToId(id: string) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

export function ScreeningReport({ report, answers, onRetake }: ScreeningReportProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const [answersOpen, setAnswersOpen] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const answersHeadingRef = useRef<HTMLHeadingElement>(null);

  const primary = useMemo(() => primaryDomain(report), [report]);
  const crisis = useMemo(() => isCrisisLevel(report, answers), [report, answers]);
  const patterns = useMemo(() => keySymptomPatterns(answers), [answers]);
  const steps = useMemo(() => actionPlan(report), [report]);
  const grouped = useMemo(() => answersByDomain(answers), [answers]);

  const markerPercent = Math.min(100, (report.overallScore / report.overallMax) * 100);

  function handleShowAnswers() {
    setAnswersOpen(true);
    window.requestAnimationFrame(() => {
      scrollToId("quiz-answers");
      answersHeadingRef.current?.focus({ preventScroll: true });
    });
  }

  function handleSave() {
    try {
      const snapshot = saveScreeningResult(report, answers);
      setSaveError(false);
      setSavedAt(
        new Date(snapshot.savedAt).toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    } catch {
      setSaveError(true);
    }
  }

  return (
    <div className="quiz-report" aria-labelledby="quiz-report-title">
      <section className="quiz-hero">
        <p className="quiz-hero-kicker">Your Results — Mental Health Self-Check:</p>
        <h2 id="quiz-report-title" className="quiz-hero-title">
          {report.overallTier} Symptom Patterns
        </h2>
        <p className="quiz-hero-tag">
          {primary
            ? `Primary area noted: ${primary.domain.shortTitle}`
            : "No single area stood out in your answers"}
        </p>
      </section>

      <nav className="quiz-pill-grid" aria-label="Results actions">
        <button type="button" className="quiz-pill" onClick={() => scrollToId("quiz-about-score")}>
          About your score: {report.overallScore} / {report.overallMax}
        </button>
        <button type="button" className="quiz-pill" onClick={() => setExportOpen(true)}>
          Email / export results
        </button>
        <button
          type="button"
          className="quiz-pill"
          onClick={handleShowAnswers}
          aria-controls="quiz-answers-panel"
          aria-expanded={answersOpen}
        >
          Your answers
        </button>
        <button type="button" className="quiz-pill" onClick={onRetake}>
          Take quiz again
        </button>
        <button
          type="button"
          className={`quiz-pill quiz-pill-solid${savedAt ? " is-saved" : ""}`}
          onClick={handleSave}
        >
          {savedAt ? (
            <>
              <Check size={16} aria-hidden="true" /> Saved to your device
            </>
          ) : (
            "Save results"
          )}
        </button>
        <p className="quiz-pill-status" role="status" aria-live="polite">
          {saveError
            ? "Couldn’t save—your browser may be blocking storage."
            : savedAt
              ? `Saved at ${savedAt}. Only this browser can see it.`
              : "Saves a private snapshot to this browser only."}
        </p>
      </nav>

      {crisis ? (
        <section className="quiz-alert is-crisis" aria-labelledby="quiz-alert-title">
          <div className="quiz-alert-head">
            <LifeBuoy size={20} aria-hidden="true" />
            <h3 id="quiz-alert-title">You don’t have to carry this alone</h3>
          </div>
          <p>
            Some of your answers suggest you’re going through a lot right now. If you are thinking
            about hurting yourself or feel unsafe, please reach out right now—these lines are free
            and confidential.
          </p>
          <div className="quiz-alert-grid">
            <div className="quiz-alert-region">
              <strong>India</strong>
              <ul>
                <li>
                  Tele-MANAS (24/7 Govt Helpline): <a href="tel:14416">14416</a> or{" "}
                  <a href="tel:18008914416">1-800-891-4416</a>
                </li>
                <li>
                  Kiran Mental Health Helpline: <a href="tel:18005990019">1800-599-0019</a>
                </li>
                <li>
                  Emergency: <a href="tel:112">112</a>
                </li>
              </ul>
            </div>
            <div className="quiz-alert-region">
              <strong>International / US</strong>
              <ul>
                <li>
                  988 Suicide &amp; Crisis Lifeline: call or text <a href="tel:988">988</a> ·{" "}
                  <a href="https://988lifeline.org" target="_blank" rel="noreferrer">
                    988lifeline.org
                  </a>
                </li>
                <li>
                  Crisis Text Line: text <a href="sms:741741?&body=MHA">“MHA” to 741741</a>
                </li>
              </ul>
            </div>
          </div>
        </section>
      ) : (
        <section className="quiz-alert is-calm" aria-labelledby="quiz-alert-title">
          <div className="quiz-alert-head">
            <HeartHandshake size={20} aria-hidden="true" />
            <h3 id="quiz-alert-title">Keep looking after yourself</h3>
          </div>
          <p>
            Your answers don’t point to urgent concerns right now. Small, steady habits help keep it
            that way. Consider talking to a counselor if symptoms last more than a few weeks, start
            affecting school, work, or relationships, or if you simply want someone to talk to.
          </p>
          <ul className="quiz-alert-links">
            <li>
              <Link to="/pause">Small pause &amp; breathing tools</Link>
            </li>
            <li>
              <Link to="/check-in">Track mood &amp; sleep in Daily check-in</Link>
            </li>
            <li>
              <Link to="/chat">Talk it through in Reflect chat</Link>
            </li>
            <li>
              Need to talk? Tele-MANAS <a href="tel:14416">14416</a> (24/7, free)
            </li>
          </ul>
        </section>
      )}

      <section
        id="quiz-about-score"
        className="quiz-report-section glass-panel"
        aria-labelledby="quiz-score-title"
      >
        <div className="card-kicker">SECTION A · ABOUT YOUR SCORE</div>
        <h3 id="quiz-score-title">
          Your score: {report.overallScore} / {report.overallMax}
        </h3>
        <p className="quiz-report-summary-copy">{report.summary}</p>

        <div className="quiz-scale" aria-hidden="true">
          <div className="quiz-scale-track">
            {TIER_BANDS.map((band) => (
              <span
                key={band.tier}
                className={`quiz-scale-seg tier-${band.tier.toLowerCase()}${
                  band.tier === report.overallTier ? " is-current" : ""
                }`}
                style={{ flexGrow: band.max - band.min + 1 }}
              />
            ))}
            <span className="quiz-scale-marker" style={{ left: `${markerPercent}%` }} />
          </div>
          <div className="quiz-scale-labels">
            {TIER_BANDS.map((band) => (
              <span key={band.tier} style={{ flexGrow: band.max - band.min + 1 }}>
                {band.tier}
                <small>
                  {band.min}–{band.max}
                </small>
              </span>
            ))}
          </div>
        </div>
        <p className="sr-only">
          Score scale: Minimal 0–17, Mild 18–32, Moderate 33–48, Elevated 49–72. Your score of{" "}
          {report.overallScore} is in the {report.overallTier} range.
        </p>
        <p className="quiz-band-meaning">
          <strong>{report.overallTier} range:</strong>{" "}
          {TIER_BANDS.find((b) => b.tier === report.overallTier)?.meaning}
        </p>

        <ul className="quiz-domain-grid">
          {report.domains.map((d) => (
            <li key={d.domain.id} className="quiz-domain-card glass-inset">
              <div className="quiz-domain-row-head">
                <strong>{d.domain.title}</strong>
                <TierBadge tier={d.tier} />
              </div>
              <div className="quiz-domain-bar-row">
                <div
                  className="quiz-bar-track"
                  role="meter"
                  aria-label={`${d.domain.title} score`}
                  aria-valuemin={0}
                  aria-valuemax={d.max}
                  aria-valuenow={d.score}
                >
                  <span
                    className={`tier-${d.tier.toLowerCase()}`}
                    style={{ width: `${Math.max(d.percent, 2)}%` }}
                  />
                </div>
                <span className="quiz-domain-score">
                  {d.score} / {d.max} · {d.percent}%
                </span>
              </div>
              <p className="quiz-domain-copy">{domainInterpretation(d, answers)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="quiz-report-section glass-panel" aria-labelledby="quiz-patterns-title">
        <div className="card-kicker">SECTION B · KEY SYMPTOM PATTERNS NOTED</div>
        <h3 id="quiz-patterns-title">What showed up most often</h3>
        {patterns.length === 0 ? (
          <p className="quiz-report-summary-copy">
            None of your answers were marked “more than half the days” or “nearly every day.” That’s
            a good sign—symptoms appear to be infrequent right now. Keep protecting the sleep,
            movement, and connection habits that help you feel steady.
          </p>
        ) : (
          <>
            <p className="quiz-report-summary-copy">
              These are the experiences you marked as happening more than half the days or nearly
              every day, along with how patterns like these commonly affect daily life. This is
              insight, not a diagnosis.
            </p>
            <div className="quiz-pattern-groups">
              {patterns.map((group) => (
                <div key={group.domain.id} className="quiz-pattern-group">
                  <h4>
                    {group.domain.shortTitle}
                    <span>
                      {group.items.length} {group.items.length === 1 ? "item" : "items"}
                    </span>
                  </h4>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item.question.id} className="quiz-pattern-item glass-inset">
                        <div className="quiz-pattern-item-head">
                          <strong>{item.question.text}</strong>
                          <span className={`quiz-answer-badge v${item.value}`}>{item.label}</span>
                        </div>
                        <p>{item.impact}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="quiz-report-section glass-panel" aria-labelledby="quiz-plan-title">
        <div className="card-kicker">SECTION C · PERSONALIZED NEXT STEPS</div>
        <h3 id="quiz-plan-title">Your action plan</h3>
        <ol className="quiz-plan-list">
          {steps.map((step) => (
            <li key={step.text}>
              <Sprout size={16} aria-hidden="true" />
              <div>
                <span className="quiz-plan-tag">{step.domainTitle}</span>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="quiz-next-step-note">
          Want to talk it over? Open <Link to="/chat">Reflect chat</Link> or log patterns in{" "}
          <Link to="/check-in">Daily check-in</Link>.{" "}
          <Link to="/support">More support options</Link>.
        </p>
        <aside className="quiz-disclaimer glass-inset" aria-label="Important disclaimer">
          <Info size={16} aria-hidden="true" />
          <p>
            <strong>This is not a diagnosis.</strong> This self-check is for educational
            self-reflection and is inspired by Mental Health America’s screening approach. It only
            reflects your answers about the past two weeks. It’s a helpful starting point to share
            with a qualified mental health professional, who can give you a proper assessment.
          </p>
        </aside>
      </section>

      <section
        id="quiz-answers"
        className="quiz-report-section glass-panel quiz-answers-section"
        aria-labelledby="quiz-answers-title"
      >
        <button
          type="button"
          className="quiz-answers-toggle"
          onClick={() => setAnswersOpen((o) => !o)}
          aria-expanded={answersOpen}
          aria-controls="quiz-answers-panel"
        >
          <span>
            <span className="card-kicker">SECTION D · YOUR ANSWERS</span>
            <h3 id="quiz-answers-title" ref={answersHeadingRef} tabIndex={-1}>
              Question-by-question review
            </h3>
          </span>
          <ChevronDown
            size={20}
            aria-hidden="true"
            className={`quiz-answers-chevron${answersOpen ? " is-open" : ""}`}
          />
        </button>
        <div
          id="quiz-answers-panel"
          className={`quiz-answers-panel${answersOpen ? " is-open" : ""}`}
        >
          {grouped.map((group) => (
            <div key={group.domain.id} className="quiz-answer-group">
              <h4>{group.domain.title}</h4>
              <ul>
                {group.items.map((item) => (
                  <li key={item.question.id} className={`quiz-answer-row v${item.value}`}>
                    <span className="quiz-answer-q">{item.question.text}</span>
                    <span className={`quiz-answer-badge v${item.value}`}>
                      {item.label}
                      <b>{item.value}</b>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <p className="quiz-report-footnote">
        <MessageSquareText size={14} aria-hidden="true" />
        Your answers stay on this device unless you choose to export or email them.
        <Phone size={14} aria-hidden="true" />
        Emergency: <a href="tel:112">112</a>
      </p>

      <ScreeningExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        report={report}
        answers={answers}
        onBeforePrint={() => setAnswersOpen(true)}
      />
    </div>
  );
}
