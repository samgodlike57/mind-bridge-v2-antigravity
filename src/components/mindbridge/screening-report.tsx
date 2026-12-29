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
import { doc, setDoc } from "firebase/firestore";
import {
  answerLabel,
  keyPatterns,
  saveScreeningResult,
  tierForScore,
  type AnswerValue,
  type ScreeningReportData,
  type SymptomTier,
} from "@/data/screeningTests";
import { db } from "@/lib/firebase";
import { ScreeningExportDialog } from "./screening-export-dialog";
import { useFirebaseAuth } from "./firebase-auth-provider";

interface ScreeningReportProps {
  report: ScreeningReportData;
  answers: Record<string, AnswerValue>;
  onTakeAnother: () => void;
  onRetake: () => void;
}

const TIER_BANDS: readonly { tier: SymptomTier; min: number; max: number; meaning: string }[] = [
  { tier: "Minimal", min: 0, max: 25, meaning: "Few symptoms showed up often." },
  { tier: "Mild", min: 26, max: 50, meaning: "Some symptoms appear on several days." },
  { tier: "Moderate", min: 51, max: 75, meaning: "Symptoms may be affecting daily life." },
  { tier: "Elevated", min: 76, max: 100, meaning: "Symptoms are frequent; professional support is recommended." },
];

function TierBadge({ tier }: { tier: SymptomTier }) {
  return <span className={`quiz-tier-badge tier-${tier.toLowerCase()}`}>{tier}</span>;
}

function scrollToId(id: string) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

export function ScreeningReport({
  report,
  answers,
  onTakeAnother,
  onRetake,
}: ScreeningReportProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const [answersOpen, setAnswersOpen] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [savedScope, setSavedScope] = useState<"account" | "guest" | null>(null);
  const { user } = useFirebaseAuth();
  const answersHeadingRef = useRef<HTMLHeadingElement>(null);
  const patterns = useMemo(
    () => keyPatterns(report.test, report.mode, answers),
    [report.test, report.mode, answers],
  );
  const modeName = report.mode === "quick" ? "Quick Check-In" : "Comprehensive Screening";
  const crisis = report.overallTier === "Elevated";

  const reportText = useMemo(() => {
    const lines = [
      `MindBridge — ${report.test.name}`,
      `${modeName} · ${report.overallScore} / ${report.overallMax}`,
      `Overall: ${report.overallTier} symptom patterns`,
      "",
      "Domain breakdown:",
      ...report.domains.map((item) => `- ${item.domain.title}: ${item.score} / ${item.max}`),
      "",
      "Key symptom patterns:",
      ...(patterns.length
        ? patterns.map((item) => `- ${item.question.text} — ${item.label}`)
        : ["- None reported at high frequency."]),
      "",
      "Recommended next steps:",
      ...report.test.recommendations.map((item) => `- ${item}`),
      "",
      "All answers:",
      ...report.test.domains.flatMap((domain) =>
        report.test.domains
          .filter((item) => item.id === domain.id)
          .flatMap(() => {
            const items = report.test
              ? (report.mode === "quick"
                  ? report.test.quickQuestions
                  : report.test.comprehensiveQuestions
                ).filter((item) => item.domainId === domain.id)
              : [];
            return [
              domain.title,
              ...items.map((item) => `- ${item.text} — ${answerLabel(answers[item.id] ?? 0)}`),
            ];
          }),
      ),
      "",
      "This is an educational self-check, not a diagnosis.",
    ];
    return lines.join("\n");
  }, [report, answers, patterns, modeName]);

  function handleShowAnswers() {
    setAnswersOpen(true);
    window.requestAnimationFrame(() => {
      scrollToId("quiz-answers");
      answersHeadingRef.current?.focus({ preventScroll: true });
    });
  }

  async function handleSave() {
    try {
      const snapshot = saveScreeningResult(report, answers);
      if (user) {
        if (!db) throw new Error("Firebase database is unavailable.");
        await setDoc(
          doc(db, "users", user.uid, "quizResults", `result-${Date.now()}`),
          { ...snapshot, uid: user.uid },
        );
        setSavedScope("account");
      } else {
        setSavedScope("guest");
      }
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

  const markerPercent = report.overallPercent;

  return (
    <div className="quiz-report" aria-labelledby="quiz-report-title">
      <section className="quiz-hero">
        <p className="quiz-hero-kicker">
          Your Results — {report.test.name} ({modeName})
        </p>
        <h2 id="quiz-report-title" className="quiz-hero-title">
          {report.overallTier} Symptom Patterns
        </h2>
        <p className="quiz-hero-tag">
          {report.topDomains[0]
            ? `Primary area noted: ${report.topDomains[0].domain.shortTitle}`
            : "No single area stood out"}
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
        <button type="button" className="quiz-pill" onClick={onTakeAnother}>
          Take another mental health test
        </button>
        <button
          type="button"
          className={`quiz-pill quiz-pill-solid${savedAt ? " is-saved" : ""}`}
          onClick={handleSave}
        >
          {savedAt ? (
            <>
              <Check size={16} aria-hidden="true" /> Saved
            </>
          ) : (
            "Save results"
          )}
        </button>
        <p className="quiz-pill-status" role="status" aria-live="polite">
          {saveError
            ? "Couldn’t save—your browser may be blocking storage."
            : savedAt
              ? savedScope === "account"
                ? `Saved at ${savedAt} to your account.`
                : `Saved at ${savedAt} in this browser.`
              : "Saves test, mode, score, date, and answers."}
        </p>
      </nav>

      {crisis ? (
        <section className="quiz-alert is-crisis" aria-labelledby="quiz-alert-title">
          <div className="quiz-alert-head">
            <LifeBuoy size={20} aria-hidden="true" />
            <h3 id="quiz-alert-title">You don’t have to carry this alone</h3>
          </div>
          <p>
            Your answers suggest elevated symptom patterns. If you feel unsafe or are thinking
            about hurting yourself, please reach out now. These services are free and
            confidential.
          </p>
          <div className="quiz-alert-grid">
            <div className="quiz-alert-region">
              <strong>India</strong>
              <ul>
                <li>Tele-MANAS: <a href="tel:14416">14416</a></li>
                <li>Kiran: <a href="tel:18005990019">1800-599-0019</a></li>
              </ul>
            </div>
            <div className="quiz-alert-region">
              <strong>United States</strong>
              <ul>
                <li>988 Suicide &amp; Crisis Lifeline: <a href="tel:988">988</a></li>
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
            Your answers do not point to urgent concerns right now. If symptoms persist or begin
            affecting school, work, relationships, or sleep, consider talking with a trusted person
            or qualified professional.
          </p>
          <ul className="quiz-alert-links">
            <li><Link to="/pause">Small pause &amp; breathing tools</Link></li>
            <li><Link to="/check-in">Track mood &amp; sleep in Daily check-in</Link></li>
            <li><Link to="/chat">Talk it through in Reflect chat</Link></li>
          </ul>
        </section>
      )}

      <section
        id="quiz-about-score"
        className="quiz-report-section glass-panel"
        aria-labelledby="quiz-score-title"
      >
        <div className="card-kicker">SECTION A · ABOUT YOUR SCORE</div>
        <h3 id="quiz-score-title">Your score: {report.overallScore} / {report.overallMax}</h3>
        <p className="quiz-report-summary-copy">{report.summary}</p>
        <div className="quiz-scale" aria-hidden="true">
          <div className="quiz-scale-track">
            {TIER_BANDS.map((band) => (
              <span
                key={band.tier}
                className={`quiz-scale-seg tier-${band.tier.toLowerCase()}${band.tier === report.overallTier ? " is-current" : ""}`}
                style={{ flexGrow: band.max - band.min + 1 }}
              />
            ))}
            <span className="quiz-scale-marker" style={{ left: `${markerPercent}%` }} />
          </div>
          <div className="quiz-scale-labels">
            {TIER_BANDS.map((band) => (
              <span key={band.tier} style={{ flexGrow: band.max - band.min + 1 }}>
                {band.tier}<small>{band.min}–{band.max}%</small>
              </span>
            ))}
          </div>
        </div>
        <p className="quiz-band-meaning">
          <strong>{report.overallTier} range:</strong>{" "}
          {TIER_BANDS.find((band) => band.tier === report.overallTier)?.meaning}
        </p>
        <ul className="quiz-domain-grid">
          {report.domains.map((domain) => (
            <li key={domain.domain.id} className="quiz-domain-card glass-inset">
              <div className="quiz-domain-row-head">
                <strong>{domain.domain.title}</strong>
                <TierBadge tier={domain.tier} />
              </div>
              <div className="quiz-domain-bar-row">
                <div
                  className="quiz-bar-track"
                  role="meter"
                  aria-label={`${domain.domain.title} score`}
                  aria-valuemin={0}
                  aria-valuemax={domain.max}
                  aria-valuenow={domain.score}
                >
                  <span
                    className={`tier-${domain.tier.toLowerCase()}`}
                    style={{ width: `${Math.max(domain.percent, 2)}%` }}
                  />
                </div>
                <span className="quiz-domain-score">
                  {domain.score} / {domain.max} · {domain.percent}%
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="quiz-report-section glass-panel" aria-labelledby="quiz-patterns-title">
        <div className="card-kicker">SECTION B · KEY SYMPTOM PATTERNS NOTED</div>
        <h3 id="quiz-patterns-title">What showed up most often</h3>
        {patterns.length === 0 ? (
          <p className="quiz-report-summary-copy">
            None of your answers were marked “more than half the days” or “nearly every day.”
          </p>
        ) : (
          <div className="quiz-pattern-groups">
            {patterns.map((item) => (
              <div key={item.question.id} className="quiz-pattern-item glass-inset">
                <div className="quiz-pattern-item-head">
                  <strong>{item.question.text}</strong>
                  <span className={`quiz-answer-badge v${item.value}`}>{item.label}</span>
                </div>
                <p>{item.question.impact}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="quiz-report-section glass-panel" aria-labelledby="quiz-plan-title">
        <div className="card-kicker">SECTION C · PERSONALIZED NEXT STEPS</div>
        <h3 id="quiz-plan-title">Your action plan</h3>
        <ol className="quiz-plan-list">
          {report.test.recommendations.map((text) => (
            <li key={text}>
              <Sprout size={16} aria-hidden="true" />
              <div><span className="quiz-plan-tag">{report.test.name}</span><p>{text}</p></div>
            </li>
          ))}
        </ol>
        <p className="quiz-next-step-note">
          Want to talk it over? Open <Link to="/chat">Reflect chat</Link> or log patterns in{" "}
          <Link to="/check-in">Daily check-in</Link>.
        </p>
        <aside className="quiz-disclaimer glass-inset" aria-label="Important disclaimer">
          <Info size={16} aria-hidden="true" />
          <p>
            <strong>This is not a diagnosis.</strong> This self-check is for educational
            self-reflection and is inspired by Mental Health America’s screening approach.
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
          onClick={() => setAnswersOpen((open) => !open)}
          aria-expanded={answersOpen}
          aria-controls="quiz-answers-panel"
        >
          <span>
            <span className="card-kicker">SECTION D · YOUR ANSWERS</span>
            <h3 id="quiz-answers-title" ref={answersHeadingRef} tabIndex={-1}>
              Question-by-question review
            </h3>
          </span>
          <ChevronDown size={20} aria-hidden="true" className={`quiz-answers-chevron${answersOpen ? " is-open" : ""}`} />
        </button>
        <div
          id="quiz-answers-panel"
          className={`quiz-answers-panel${answersOpen ? " is-open" : ""}`}
        >
          {(report.mode === "quick" ? report.test.quickQuestions : report.test.comprehensiveQuestions).map(
            (item) => (
              <div key={item.id} className={`quiz-answer-row v${answers[item.id] ?? 0}`}>
                <span className="quiz-answer-q">{item.text}</span>
                <span className={`quiz-answer-badge v${answers[item.id] ?? 0}`}>
                  {answerLabel(answers[item.id] ?? 0)}
                  <b>{answers[item.id] ?? 0}</b>
                </span>
              </div>
            ),
          )}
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
        reportText={reportText}
        answerCount={report.mode === "quick" ? 7 : 24}
        onBeforePrint={() => setAnswersOpen(true)}
        onRetake={onRetake}
      />
    </div>
  );
}
