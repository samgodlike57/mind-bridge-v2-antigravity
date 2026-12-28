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

function formatMedicalHistoryPlainText(report: MedicalHistoryReport): string {
  const lines: string[] = [
    "MINDBRIDGE — CLINICIAN INTAKE & MEDICAL HISTORY SUMMARY (NON-DIAGNOSTIC)",
    `Updated: ${new Date(report.updatedAt).toLocaleString()} | Chats analyzed: ${report.analyzedThreadCount} | Messages: ${report.analyzedMessageCount}`,
    "",
    "CLINICAL OVERVIEW (HPI):",
    report.chiefPresentation,
  ];

  if (report.symptoms.length > 0) {
    lines.push("", "EXTRACTED SYMPTOMS & SEVERITY:");
    for (const s of report.symptoms) {
      lines.push(
        `- [${s.severity}] ${s.label} (${s.category}, ${s.mentions}x) — "${s.latestEvidence}"`,
      );
    }
  }

  if (report.eventsAndTriggers.length > 0) {
    lines.push("", "REPORTED EVENTS, TRAUMA CONTEXT & TRIGGERS:");
    for (const ev of report.eventsAndTriggers) {
      lines.push(`- ${ev.title}: ${ev.behavioralImpact} ("${ev.evidence}")`);
    }
  }

  if (report.behavioralChanges.length > 0) {
    lines.push("", "BEHAVIORAL & FUNCTIONING CHANGES:");
    for (const b of report.behavioralChanges) {
      lines.push(`- ${b}`);
    }
  }

  if (report.clinicalConsiderations.length > 0) {
    lines.push("", "DIFFERENTIAL SCREENING CONSIDERATIONS (FOR CLINICIAN EVALUATION):");
    for (const c of report.clinicalConsiderations) {
      lines.push(`- [${c.priority} Priority] ${c.title}: ${c.rationale}`);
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

  return (
    <div className="medical-history-view">
      <div className="medical-history-header">
        <div className="medical-history-title-group">
          <div className="medical-history-kicker-row">
            <span className="card-kicker">
              <Stethoscope size={12} /> PSYCHIATRIST / THERAPIST INTAKE DOSSIER
            </span>
            <span className="medical-source-pill">
              {report.synthesisSource === "gemini-clinical-intake"
                ? "AI + Pattern Synthesis · Live"
                : "Auto-Updated from Chats"}
            </span>
          </div>
          <h2>Medical History &amp; Symptom Profile</h2>
          <p>
            Automatically extracts reported symptoms, severity, traumatic or stressful life events,
            and behavioral shifts across every chat so you can share a clear history with a doctor
            or therapist.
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
          <strong>Clinician Intake Summary (Non-Diagnostic):</strong> Organizes patterns described
          in your conversations to assist a licensed psychiatrist or therapist. Potential conditions
          listed below are screening indicators for professional evaluation, not a formal diagnosis.
        </span>
      </div>

      <div className="medical-kpi-grid">
        <div className="medical-kpi-card glass-inset">
          <span>Chats Analyzed</span>
          <strong>{report.analyzedThreadCount}</strong>
        </div>
        <div className="medical-kpi-card glass-inset">
          <span>Symptoms Noted</span>
          <strong>{report.symptoms.length}</strong>
        </div>
        <div className="medical-kpi-card glass-inset">
          <span>Events / Triggers</span>
          <strong>{report.eventsAndTriggers.length}</strong>
        </div>
        <div className="medical-kpi-card glass-inset">
          <span>Last Updated</span>
          <strong>
            {new Date(report.updatedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </strong>
        </div>
      </div>

      {!hasData ? (
        <div className="medical-empty-state glass-inset">
          <FileHeart size={28} />
          <h3>Your medical history updates automatically as you chat</h3>
          <p>
            Start talking with MindBridge about your sleep, stress, mood, focus, or any difficult
            event. Every session updates your symptom severity, triggers, and therapist-ready report
            here automatically.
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
              <h3>Clinical Summary (History of Present Illness)</h3>
            </div>
            <p className="medical-hpi-copy">{report.chiefPresentation}</p>
            {report.clinicianTakeaways.length > 0 && (
              <ul className="medical-bullet-list">
                {report.clinicianTakeaways.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="medical-section-card glass-inset" aria-label="Extracted symptoms">
            <div className="medical-section-head">
              <AlertCircle size={16} />
              <h3>Reported Symptoms &amp; Severity ({report.symptoms.length})</h3>
            </div>
            {report.symptoms.length === 0 ? (
              <p className="medical-muted-note">
                No specific clinical symptom clusters extracted yet—keep chatting normally and this
                matrix updates automatically.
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
              <h3>Potential Differential Considerations (For Therapist / Psychiatrist Review)</h3>
            </div>
            {report.clinicalConsiderations.length === 0 ? (
              <p className="medical-muted-note">
                No specific screening clusters triggered yet. As more chats accumulate, patterns
                such as insomnia, anxiety, trauma/PTSD, ADHD, or sensory overload will be organized
                here.
              </p>
            ) : (
              <div className="medical-consideration-grid">
                {report.clinicalConsiderations.map((con) => (
                  <article key={con.id} className="medical-consideration-card">
                    <div className="medical-consideration-top">
                      <h4>{con.title}</h4>
                      <span className={`medical-priority-pill is-${con.priority.toLowerCase()}`}>
                        {con.priority} priority
                      </span>
                    </div>
                    <p>{con.rationale}</p>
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
