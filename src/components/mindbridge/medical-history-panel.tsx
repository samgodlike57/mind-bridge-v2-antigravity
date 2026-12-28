import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Check,
  ClipboardCopy,
  Download,
  FileHeart,
  MessageSquareText,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { MedicalHistoryReport } from "@/lib/medical-history";
import { generateMedicalHistoryPdfBlob } from "@/lib/pdf-report";

interface MedicalHistoryPanelProps {
  report: MedicalHistoryReport;
  displayAlias?: string;
  isDemoData?: boolean;
  isRefreshing: boolean;
  onRefresh: () => Promise<void>;
  onBackToChat: () => void;
  onStartNewChat: () => void;
}

function formatMonitoringStageLabel(stage: MedicalHistoryReport["monitoringStage"]): string {
  if (stage === "sustained-patterns") return "Repeated Patterns";
  if (stage === "watching-patterns") return "Monitoring Over Time";
  return "Gathering Baseline";
}

function formatMedicalHistoryPlainText(report: MedicalHistoryReport): string {
  const lines: string[] = [
    "MINDBRIDGE — LONGITUDINAL OBSERVATION & MEDICAL HISTORY SUMMARY (NON-DIAGNOSTIC)",
    `Updated: ${new Date(report.updatedAt).toLocaleString()} | Status: ${formatMonitoringStageLabel(report.monitoringStage)} | Chats: ${report.analyzedThreadCount} | Messages: ${report.analyzedMessageCount} | Days: ${report.distinctDayCount}`,
    "",
    "MONITORING STATUS:",
    report.monitoringSummary,
    "",
    "OVERVIEW:",
    report.chiefPresentation,
  ];

  if (report.alternativeExplanations.length > 0) {
    lines.push("", "OTHER POSSIBLE EVERYDAY / NON-ILLNESS REASONS:");
    for (const alt of report.alternativeExplanations) {
      lines.push(`- ${alt}`);
    }
  }

  if (report.symptoms.length > 0) {
    lines.push("", "TRACKED SIGNALS & SEVERITY:");
    for (const s of report.symptoms) {
      lines.push(
        `- [${s.severity}] ${s.label} (${s.category}, ${s.mentions}x) — "${s.latestEvidence}"`,
      );
    }
  }

  if (report.eventsAndTriggers.length > 0) {
    lines.push("", "REPORTED EVENTS, CONTEXT & TRIGGERS:");
    for (const ev of report.eventsAndTriggers) {
      lines.push(`- ${ev.title}: ${ev.behavioralImpact} ("${ev.evidence}")`);
    }
  }

  if (report.behavioralChanges.length > 0) {
    lines.push("", "OBSERVED CHANGES OVER TIME:");
    for (const b of report.behavioralChanges) {
      lines.push(`- ${b}`);
    }
  }

  if (report.clinicalConsiderations.length > 0) {
    lines.push("", "DIFFERENTIAL SCREENING CONSIDERATIONS (FOR CLINICIAN EVALUATION):");
    for (const c of report.clinicalConsiderations) {
      lines.push(`- [${c.evidenceBasis} · ${c.priority} Priority] ${c.title}: ${c.rationale}`);
    }
  }

  if (report.clinicianTakeaways.length > 0) {
    lines.push("", "DISCUSSION TAKEAWAYS:");
    for (const t of report.clinicianTakeaways) {
      lines.push(`- ${t}`);
    }
  }

  return lines.join("\n");
}

export function MedicalHistoryPanel({
  report,
  displayAlias,
  isDemoData,
  isRefreshing,
  onRefresh,
  onBackToChat,
  onStartNewChat,
}: MedicalHistoryPanelProps) {
  const [copied, setCopied] = useState(false);

  function handleDownloadPdf() {
    const blob = generateMedicalHistoryPdfBlob({
      report,
      ...(displayAlias ? { displayAlias } : {}),
      ...(typeof isDemoData === "boolean" ? { isDemoData } : {}),
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mindbridge-medical-history-${new Date().toISOString().slice(0, 10)}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(formatMedicalHistoryPlainText(report));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const hasData = report.analyzedMessageCount > 0;
  const stageLabel = formatMonitoringStageLabel(report.monitoringStage);

  return (
    <div className="medical-history-view">
      <div className="medical-history-header">
        <div className="medical-history-title-group">
          <div className="medical-history-kicker-row">
            <span className="card-kicker">
              <Stethoscope size={12} /> LONGITUDINAL OBSERVATION &amp; INTAKE NOTES
            </span>
            <span className="medical-source-pill">
              {stageLabel}
              {report.synthesisSource === "gemini-clinical-intake" ? " · AI Reviewed" : ""}
            </span>
          </div>
          <h2>Medical History &amp; Pattern Tracker</h2>
          <p>
            Watches ongoing responses over time instead of jumping to conclusions from a single
            message. Everyday questions, curiosity, math, and philosophy are not treated as
            symptoms—only repeated, distressing patterns are highlighted for clinician review.
          </p>
        </div>

        <div className="medical-history-actions">
          <Button type="button" variant="outline" size="sm" onClick={onBackToChat}>
            <ArrowLeft size={14} /> Back to chat
          </Button>
          {hasData && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void onRefresh()}
                disabled={isRefreshing}
              >
                <RefreshCw size={14} className={isRefreshing ? "voice-spin" : ""} />{" "}
                {isRefreshing ? "Updating…" : "Refresh AI"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopySummary()}
              >
                {copied ? <Check size={14} /> : <ClipboardCopy size={14} />}{" "}
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button type="button" size="sm" onClick={handleDownloadPdf}>
                <Download size={14} /> Download PDF
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="medical-disclaimer-banner glass-inset" role="note">
        <ShieldAlert size={16} />
        <span>
          <strong>Observation Over Time (Non-Diagnostic):</strong> Most everyday thoughts and
          questions are completely normal. This view monitors repeated behavior across sessions and
          weighs non-illness explanations first—only a licensed professional can diagnose.
        </span>
      </div>

      <div className="medical-kpi-grid">
        <div className="medical-kpi-card glass-inset">
          <span>Monitoring Status</span>
          <strong className="medical-kpi-text">{stageLabel}</strong>
        </div>
        <div className="medical-kpi-card glass-inset">
          <span>Chats / Days</span>
          <strong>
            {report.analyzedThreadCount} / {report.distinctDayCount}
          </strong>
        </div>
        <div className="medical-kpi-card glass-inset">
          <span>Messages Observed</span>
          <strong>{report.analyzedMessageCount}</strong>
        </div>
        <div className="medical-kpi-card glass-inset">
          <span>Signals Watching</span>
          <strong>{report.symptoms.length}</strong>
        </div>
      </div>

      {!hasData ? (
        <div className="medical-empty-state glass-inset">
          <FileHeart size={28} />
          <h3>Your pattern tracker builds calmly over time</h3>
          <p>
            Chat naturally about whatever is on your mind—everyday questions, life, sleep, or
            stress. MindBridge waits to observe repeated themes across conversations and considers
            non-illness explanations before surfacing anything for clinician review.
          </p>
          <Button type="button" onClick={onStartNewChat}>
            <Sparkles size={15} /> Start your first chat
          </Button>
        </div>
      ) : (
        <div className="medical-sections-stack">
          <section className="medical-section-card glass-inset" aria-label="Clinical overview">
            <div className="medical-section-head">
              <Activity size={16} />
              <h3>Overview &amp; Monitoring Progress</h3>
            </div>
            <p className="medical-hpi-copy">{report.monitoringSummary}</p>
            <p className="medical-muted-note">{report.chiefPresentation}</p>
            {report.alternativeExplanations.length > 0 && (
              <div className="medical-subblock">
                <h4>Other Possible Everyday (Non-Illness) Reasons</h4>
                <ul className="medical-bullet-list">
                  {report.alternativeExplanations.map((alt) => (
                    <li key={alt}>{alt}</li>
                  ))}
                </ul>
              </div>
            )}
            {report.clinicianTakeaways.length > 0 && (
              <div className="medical-subblock">
                <h4>Notes to Keep in Mind</h4>
                <ul className="medical-bullet-list">
                  {report.clinicianTakeaways.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="medical-section-card glass-inset" aria-label="Tracked signals">
            <div className="medical-section-head">
              <AlertCircle size={16} />
              <h3>Observed Signals Being Watched ({report.symptoms.length})</h3>
            </div>
            {report.symptoms.length === 0 ? (
              <p className="medical-muted-note">
                No distressing or recurring symptom patterns observed. Everyday chat, curiosity,
                random math/time checks, and philosophical questions are intentionally excluded.
              </p>
            ) : (
              <div className="medical-symptom-grid">
                {report.symptoms.map((sym) => (
                  <article key={sym.id} className="medical-symptom-card">
                    <div className="medical-symptom-top">
                      <div>
                        <span className="medical-symptom-category">{sym.category}</span>
                        <h4>{sym.label}</h4>
                      </div>
                      <span className={`medical-severity-badge is-${sym.severity.toLowerCase()}`}>
                        {sym.severity}
                      </span>
                    </div>
                    <p className="medical-evidence-quote">&ldquo;{sym.latestEvidence}&rdquo;</p>
                    <div className="medical-symptom-meta">
                      <span>
                        Mentioned {sym.mentions} time{sym.mentions === 1 ? "" : "s"}
                      </span>
                      {sym.threadTitles[0] && <span>From: {sym.threadTitles[0]}</span>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section
            className="medical-section-card glass-inset"
            aria-label="Contributing events and behavioral changes"
          >
            <div className="medical-section-head">
              <CalendarClock size={16} />
              <h3>Events, Trauma Context &amp; Behavioral Changes</h3>
            </div>
            {report.eventsAndTriggers.length > 0 ? (
              <div className="medical-event-list">
                {report.eventsAndTriggers.map((ev) => (
                  <div key={ev.id} className="medical-event-item">
                    <div className="medical-event-top">
                      <strong>{ev.title}</strong>
                      <span className="medical-event-tag">{ev.category}</span>
                    </div>
                    <p>{ev.behavioralImpact}</p>
                    <small>
                      Chat note ({ev.threadTitle}): &ldquo;{ev.evidence}&rdquo;
                    </small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="medical-muted-note">
                No major traumatic events or specific external triggers mentioned in chats yet.
              </p>
            )}

            {report.behavioralChanges.length > 0 && (
              <div className="medical-subblock">
                <h4>Observed Changes Over Time</h4>
                <ul className="medical-bullet-list">
                  {report.behavioralChanges.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section
            className="medical-section-card glass-inset"
            aria-label="Potential clinician evaluation considerations"
          >
            <div className="medical-section-head">
              <Stethoscope size={16} />
              <h3>Patterns to Explore With a Professional (Only When Persistent)</h3>
            </div>
            {report.clinicalConsiderations.length === 0 ? (
              <p className="medical-muted-note">
                Nothing flagged for clinician screening right now. MindBridge waits to see repeated,
                distressing patterns across time and rules out normal everyday questions before
                raising any consideration.
              </p>
            ) : (
              <div className="medical-consideration-grid">
                {report.clinicalConsiderations.map((con) => (
                  <article key={con.id} className="medical-consideration-card">
                    <div className="medical-consideration-top">
                      <div>
                        <span className="medical-symptom-category">{con.evidenceBasis}</span>
                        <h4>{con.title}</h4>
                      </div>
                      <span className={`medical-priority-pill is-${con.priority.toLowerCase()}`}>
                        {con.priority} priority
                      </span>
                    </div>
                    <p>{con.rationale}</p>
                    {con.otherPossibleReasons.length > 0 && (
                      <div className="medical-questions-box">
                        <span>Other everyday / non-illness possibilities:</span>
                        <ul>
                          {con.otherPossibleReasons.map((reason) => (
                            <li key={reason}>{reason}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {con.matchingSignals.length > 0 && (
                      <div className="medical-chip-row">
                        {con.matchingSignals.map((sig) => (
                          <span key={sig} className="medical-mini-chip">
                            {sig}
                          </span>
                        ))}
                      </div>
                    )}
                    {con.clinicianQuestions.length > 0 && (
                      <div className="medical-questions-box">
                        <span>Questions to discuss with a doctor:</span>
                        <ul>
                          {con.clinicianQuestions.map((q) => (
                            <li key={q}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {report.timelineProgression.length > 0 && (
            <section className="medical-section-card glass-inset" aria-label="Chat timeline">
              <div className="medical-section-head">
                <MessageSquareText size={16} />
                <h3>Longitudinal Progression Across Conversations</h3>
              </div>
              <div className="medical-timeline-list">
                {report.timelineProgression.map((item) => (
                  <Link
                    key={item.threadId}
                    to="/chat/$threadId"
                    params={{ threadId: item.threadId }}
                    className="medical-timeline-row"
                  >
                    <div className="medical-timeline-meta">
                      <strong>{item.threadTitle}</strong>
                      <span>
                        {new Date(item.updatedAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        · {item.messageCount} msgs
                      </span>
                    </div>
                    <p>{item.summary}</p>
                    {item.topSymptoms.length > 0 && (
                      <div className="medical-chip-row">
                        {item.topSymptoms.map((sym) => (
                          <span key={sym} className="medical-mini-chip">
                            {sym}
                          </span>
                        ))}
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
