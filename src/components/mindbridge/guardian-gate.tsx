import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, KeyRound, LockKeyhole, Mail, ShieldCheck, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CURRENT_POLICY_VERSION,
  type AgeBracket,
  type GuardianVerificationMethod,
} from "@/lib/guest-data";
import { useMindBridge } from "./mindbridge-provider";

interface GuardianGateProps {
  featureName?: string;
}

export function GuardianGate({
  featureName = "saving check-ins and private chats",
}: GuardianGateProps) {
  const { saveConsent } = useMindBridge();
  const [step, setStep] = useState<"age" | "method" | "confirm">("age");
  const [ageBracket, setAgeBracket] = useState<AgeBracket | null>(null);
  const [method, setMethod] = useState<GuardianVerificationMethod | null>(null);
  const [guardianLabel, setGuardianLabel] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [sentEmailCode, setSentEmailCode] = useState<string | null>(null);
  const [confirmedCheckbox, setConfirmedCheckbox] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSelectAge(choice: AgeBracket) {
    setErrorMessage("");
    setAgeBracket(choice);
    if (choice === "18-plus") {
      setSaving(true);
      try {
        await saveConsent({
          ageBracket: "18-plus",
          confirmedByGuardian: true,
          verificationMethod: "adult-self-check",
          policyVersion: CURRENT_POLICY_VERSION,
          consentedAt: new Date().toISOString(),
        });
      } finally {
        setSaving(false);
      }
      return;
    }
    setStep("method");
  }

  function handleSelectMethod(chosen: GuardianVerificationMethod) {
    setErrorMessage("");
    setMethod(chosen);
    if (chosen === "guardian-email") {
      setSentEmailCode(null);
    }
    setStep("confirm");
  }

  async function handleCompleteGuardianConsent(event: FormEvent) {
    event.preventDefault();
    if (!ageBracket || !method) return;

    if (method === "guardian-email") {
      if (!guardianLabel.includes("@") || !guardianLabel.includes(".")) {
        setErrorMessage("Enter a valid parent or guardian email address.");
        return;
      }
      if (!sentEmailCode) {
        // Generate an immediate local preview confirmation code without logging email externally.
        const code = String(Math.floor(100000 + Math.random() * 900000));
        setSentEmailCode(code);
        setErrorMessage("");
        return;
      }
      if (verificationCode.trim() !== sentEmailCode) {
        setErrorMessage(
          "That 6-digit confirmation code does not match. Check the code shown above.",
        );
        return;
      }
    }

    if (method === "guardian-passcode") {
      if (guardianLabel.trim().length < 2) {
        setErrorMessage("Please enter a parent or guardian name or relationship (e.g., Mom, Dad).");
        return;
      }
      if (verificationCode.trim().length < 4) {
        setErrorMessage("Please choose a 4+ character guardian check phrase or PIN.");
        return;
      }
    }

    if (!confirmedCheckbox) {
      setErrorMessage("A parent or guardian needs to tick the confirmation box before continuing.");
      return;
    }

    setSaving(true);
    setErrorMessage("");
    try {
      await saveConsent({
        ageBracket,
        confirmedByGuardian: true,
        verificationMethod: method,
        ...(guardianLabel.trim() ? { guardianLabel: guardianLabel.trim() } : {}),
        policyVersion: CURRENT_POLICY_VERSION,
        consentedAt: new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="consent-gate glass-panel" aria-labelledby="consent-gate-title">
      <div className="consent-gate-header">
        <span className="home-option-icon">
          <ShieldCheck size={20} />
        </span>
        <div>
          <div className="card-kicker">PRIVACY & AGE SAFETY CHECK</div>
          <h2 id="consent-gate-title">Before {featureName}</h2>
        </div>
      </div>

      {step === "age" && (
        <div className="consent-step">
          <p className="consent-copy">
            MindBridge welcomes people ages 7 and up. Because Indian data-protection rules treat
            anyone under 18 as needing a parent or guardian&apos;s permission first, tell us which
            group fits you:
          </p>
          <div className="consent-age-grid">
            <button
              type="button"
              className="consent-choice glass-inset"
              disabled={saving}
              onClick={() => handleSelectAge("under-13")}
            >
              <strong>Ages 7–12</strong>
              <span>Requires a parent or guardian to confirm first</span>
            </button>
            <button
              type="button"
              className="consent-choice glass-inset"
              disabled={saving}
              onClick={() => handleSelectAge("13-17")}
            >
              <strong>Ages 13–17</strong>
              <span>Requires a parent or guardian to confirm first</span>
            </button>
            <button
              type="button"
              className="consent-choice glass-inset"
              disabled={saving}
              onClick={() => handleSelectAge("18-plus")}
            >
              <strong>18 or older</strong>
              <span>Enter directly at your own pace</span>
            </button>
          </div>
        </div>
      )}

      {step === "method" && (
        <div className="consent-step">
          <div className="consent-privacy-promise glass-inset">
            <LockKeyhole size={16} />
            <p>
              <strong>Private by default:</strong> Your check-ins and chats are written by you and
              stay private—adults do not automatically see what you write. Consent permission is
              stored separately from your journal.
            </p>
          </div>
          <p className="consent-copy">
            Choose how your parent or guardian would like to verify consent:
          </p>
          <div className="consent-method-grid">
            <button
              type="button"
              className="consent-choice glass-inset"
              onClick={() => handleSelectMethod("co-present")}
            >
              <Users size={17} />
              <strong>Parent or guardian is right here</strong>
              <span>They can read the privacy notice and tap confirm with you now.</span>
            </button>
            <button
              type="button"
              className="consent-choice glass-inset"
              onClick={() => handleSelectMethod("guardian-email")}
            >
              <Mail size={17} />
              <strong>Guardian email confirmation</strong>
              <span>Enter a guardian email and confirm with a 6-digit verification code.</span>
            </button>
            <button
              type="button"
              className="consent-choice glass-inset"
              onClick={() => handleSelectMethod("guardian-passcode")}
            >
              <KeyRound size={17} />
              <strong>Guardian check phrase</strong>
              <span>Guardian enters their role and a quick confirmation code on this device.</span>
            </button>
          </div>
          <button
            type="button"
            className="consent-back-btn"
            onClick={() => {
              setStep("age");
              setAgeBracket(null);
            }}
          >
            Back to age selection
          </button>
        </div>
      )}

      {step === "confirm" && method && (
        <form className="consent-step consent-form" onSubmit={handleCompleteGuardianConsent}>
          <div className="consent-privacy-promise glass-inset">
            <ShieldCheck size={16} />
            <p>
              <strong>For the parent or guardian:</strong> MindBridge helps young people reflect on
              mood, sleep, and daily stress, and organize non-diagnostic notes. It does not
              diagnose, prescribe, or give adults automatic access to private reflections.
            </p>
          </div>

          {method === "co-present" && (
            <label className="checkin-field">
              <span className="field-label">
                Guardian relationship <span>optional (e.g., Mother, Father, Guardian)</span>
              </span>
              <Input
                value={guardianLabel}
                onChange={(e) => setGuardianLabel(e.target.value)}
                placeholder="Parent / Guardian"
                maxLength={40}
              />
            </label>
          )}

          {method === "guardian-email" && (
            <div className="consent-fields-stack">
              <label className="checkin-field">
                <span className="field-label">Parent or guardian email</span>
                <Input
                  type="email"
                  value={guardianLabel}
                  onChange={(e) => setGuardianLabel(e.target.value)}
                  placeholder="guardian@example.com"
                  required
                />
              </label>
              {sentEmailCode && (
                <div className="consent-code-box glass-inset">
                  <p>
                    Preview verification code for <strong>{guardianLabel}</strong>:{" "}
                    <code>{sentEmailCode}</code>
                  </p>
                  <label className="checkin-field">
                    <span className="field-label">Enter 6-digit guardian code</span>
                    <Input
                      inputMode="numeric"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      placeholder="123456"
                      maxLength={6}
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {method === "guardian-passcode" && (
            <div className="consent-fields-stack">
              <label className="checkin-field">
                <span className="field-label">Guardian name or relationship</span>
                <Input
                  value={guardianLabel}
                  onChange={(e) => setGuardianLabel(e.target.value)}
                  placeholder="e.g., Mom / Uncle / Legal Guardian"
                  maxLength={40}
                  required
                />
              </label>
              <label className="checkin-field">
                <span className="field-label">Guardian check PIN / phrase (4+ characters)</span>
                <Input
                  type="password"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="Enter a short phrase"
                  maxLength={24}
                  required
                />
              </label>
            </div>
          )}

          <label className="consent-checkbox-row">
            <input
              type="checkbox"
              checked={confirmedCheckbox}
              onChange={(e) => setConfirmedCheckbox(e.target.checked)}
            />
            <span>
              I am the parent or legal guardian, and I give permission for this young person to use
              MindBridge in line with the non-diagnostic privacy notice ({CURRENT_POLICY_VERSION}).
            </span>
          </label>

          {errorMessage && (
            <p className="consent-error" role="alert">
              {errorMessage}
            </p>
          )}

          <div className="consent-actions">
            <Button type="button" variant="outline" onClick={() => setStep("method")}>
              Change method
            </Button>
            <Button type="submit" disabled={saving}>
              <Check size={16} />{" "}
              {method === "guardian-email" && !sentEmailCode
                ? "Send verification code"
                : "Confirm guardian permission"}
            </Button>
          </div>
        </form>
      )}

      <div className="consent-crisis-bypass">
        <span>Need urgent help right now?</span>
        <Link to="/support">
          View verified India support contacts without waiting <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}
