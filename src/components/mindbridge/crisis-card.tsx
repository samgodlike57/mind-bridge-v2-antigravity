import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Copy, LifeBuoy, Phone, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { VERIFIED_INDIA_SUPPORT_CONTACTS, type SafetyAssessment } from "@/lib/triage";

interface CrisisCardProps {
  assessment: SafetyAssessment;
  compact?: boolean;
}

export function CrisisCard({ assessment, compact = false }: CrisisCardProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (assessment.level === "green") return null;

  const isRed = assessment.level === "red";
  const contacts = isRed
    ? VERIFIED_INDIA_SUPPORT_CONTACTS
    : VERIFIED_INDIA_SUPPORT_CONTACTS.slice(0, 3);

  function handleCopy(id: string, phone: string) {
    navigator.clipboard?.writeText(phone).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    });
  }

  return (
    <section
      className={`crisis-alert-card ${isRed ? "crisis-red" : "crisis-yellow"}`}
      role={isRed ? "alert" : "status"}
      aria-live="polite"
    >
      <div className="crisis-alert-header">
        <span className="crisis-alert-icon" aria-hidden="true">
          {isRed ? <ShieldAlert size={19} /> : <LifeBuoy size={19} />}
        </span>
        <div>
          <span className="support-label">
            {isRed ? "IMMEDIATE SUPPORT AVAILABLE" : "GENTLE SUPPORT REMINDER"}
          </span>
          <h3>{assessment.headline}</h3>
        </div>
      </div>

      <p className="crisis-alert-body">{assessment.guidance}</p>

      {!compact && (
        <ul className="crisis-steps-list">
          {assessment.nextSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      )}

      <div className="crisis-contacts-row">
        {contacts.map((contact) => (
          <div className="crisis-contact-pill glass-inset" key={contact.id}>
            <div>
              <strong>{contact.name}</strong>
              <span>{contact.availability}</span>
            </div>
            <div className="crisis-contact-actions">
              <a className="crisis-call-btn" href={contact.phoneHref}>
                <Phone size={13} /> {contact.phoneDisplay}
              </a>
              <button
                type="button"
                className="crisis-copy-btn"
                aria-label={`Copy ${contact.name} number`}
                onClick={() => handleCopy(contact.id, contact.phoneDisplay)}
              >
                {copiedId === contact.id ? <Check size={13} /> : <Copy size={13} />}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="crisis-footer-links">
        <Link to="/support">
          Open full support &amp; reach-out scripts <ArrowRight size={14} />
        </Link>
        <Link to="/pause">
          Try a 60-second grounding pause <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}
