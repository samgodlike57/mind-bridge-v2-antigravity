import { Link } from "@tanstack/react-router";
import { Info, LifeBuoy, Phone, Printer, RotateCcw, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { QuizReport, SymptomTier } from "@/lib/screening-quiz";
import { VERIFIED_INDIA_SUPPORT_CONTACTS } from "@/lib/triage";

interface ScreeningReportProps {
  report: QuizReport;
  onRetake: () => void;
}

function TierBadge({ tier }: { tier: SymptomTier }) {
  return <span className={`quiz-tier-badge tier-${tier.toLowerCase()}`}>{tier}</span>;
}

export function ScreeningReport({ report, onRetake }: ScreeningReportProps) {
  const generatedOn = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const suggestionDomains =
    report.topDomains.length > 0 ? report.topDomains : report.domains.slice(0, 1);
  const helplines = VERIFIED_INDIA_SUPPORT_CONTACTS.slice(0, 3);

  return (
    <div className="quiz-report" aria-labelledby="quiz-report-title">
      <section className="quiz-report-summary glass-panel">
        <div className="quiz-report-head">
          <div>
            <div className="card-kicker">YOUR QUICK REPORT · {generatedOn.toUpperCase()}</div>
            <h2 id="quiz-report-title">Overall: {report.overallTier} symptom patterns</h2>
          </div>
          <TierBadge tier={report.overallTier} />
        </div>
        <p className="quiz-report-summary-copy">{report.summary}</p>
        <div className="quiz-overall-meter">
          <div className="quiz-bar-track" aria-hidden="true">
            <span
              className={`tier-${report.overallTier.toLowerCase()}`}
              style={{ width: `${Math.max(report.overallPercent, 2)}%` }}
            />
          </div>
          <span>
            Combined score {report.overallScore} / {report.overallMax}
          </span>
        </div>
      </section>

      <section className="quiz-report-section glass-panel" aria-labelledby="quiz-breakdown-title">
        <div className="card-kicker">4-DOMAIN BREAKDOWN</div>
        <h3 id="quiz-breakdown-title">How each area showed up</h3>
        <ul className="quiz-domain-list">
          {report.domains.map((d) => {
            const isTop = report.topDomains.some((t) => t.domain.id === d.domain.id);
            return (
              <li key={d.domain.id} className={`quiz-domain-row${isTop ? " is-top" : ""}`}>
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
                    {d.score}/{d.max}
                  </span>
                </div>
                {isTop && <p className="quiz-domain-insight">{d.domain.insight[d.tier]}</p>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="quiz-report-section glass-panel" aria-labelledby="quiz-next-steps-title">
        <div className="card-kicker">SELF-CARE &amp; NEXT STEPS</div>
        <h3 id="quiz-next-steps-title">Small steps matched to your top areas</h3>
        <div className="quiz-suggestion-grid">
          {suggestionDomains.map((d) => (
            <div key={d.domain.id} className="quiz-suggestion-card glass-inset">
              <div className="quiz-suggestion-head">
                <Sprout size={16} aria-hidden="true" />
                <strong>{d.domain.shortTitle}</strong>
              </div>
              <ul>
                {d.domain.suggestions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {(report.overallTier === "Moderate" || report.overallTier === "Elevated") && (
          <p className="quiz-next-step-note">
            Consider sharing this report with a parent, school counselor, or doctor. You can also
            open the <Link to="/chat">Reflect chat</Link> to talk it through, or log daily patterns
            in <Link to="/check-in">Daily check-in</Link>.
          </p>
        )}
      </section>

      <section className="quiz-report-section glass-panel" aria-labelledby="quiz-support-title">
        <div className="quiz-support-head">
          <LifeBuoy size={18} aria-hidden="true" />
          <h3 id="quiz-support-title">Support is available anytime</h3>
        </div>
        <p className="quiz-support-copy">
          If you feel unsafe or are thinking about hurting yourself, call <strong>112</strong> or
          tell a trusted adult right now.
        </p>
        <ul className="quiz-helpline-list">
          {helplines.map((c) => (
            <li key={c.id} className="quiz-helpline glass-inset">
              <div>
                <strong>{c.name}</strong>
                <span>{c.availability}</span>
              </div>
              <a href={c.phoneHref} className="quiz-helpline-call">
                <Phone size={14} aria-hidden="true" /> {c.phoneDisplay}
              </a>
            </li>
          ))}
        </ul>
        <Link to="/support" className="home-option-link">
          More support options
        </Link>
      </section>

      <aside className="quiz-disclaimer glass-inset" aria-label="Important disclaimer">
        <Info size={16} aria-hidden="true" />
        <p>
          <strong>This is not a diagnosis.</strong> This self-check is an educational screening tool
          inspired by Mental Health America’s screening approach. It describes symptom patterns from
          your answers over the past two weeks only. Only a qualified health professional can
          diagnose a mental health condition.
        </p>
      </aside>

      <div className="quiz-report-actions">
        <Button type="button" onClick={() => window.print()}>
          <Printer size={16} /> Print / Save Report
        </Button>
        <Button type="button" variant="outline" onClick={onRetake}>
          <RotateCcw size={16} /> Retake Quiz
        </Button>
      </div>
    </div>
  );
}
