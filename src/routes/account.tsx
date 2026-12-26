import { createFileRoute } from "@tanstack/react-router";
import {
  Brain,
  Check,
  Cloud,
  Edit3,
  KeyRound,
  LockKeyhole,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { GuardianGate } from "@/components/mindbridge/guardian-gate";
import { MindBridgeLayout } from "@/components/mindbridge/layout";
import { useMindBridge } from "@/components/mindbridge/mindbridge-provider";
import { PdfExportDialog } from "@/components/mindbridge/pdf-export-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import type { CompanionLanguage } from "@/lib/guest-data";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Account, memory & privacy — MindBridge" },
      {
        name: "description",
        content:
          "Manage optional email/password sync, explicit guest-data migration, editable memory facts, guardian consent, and data deletion.",
      },
      { property: "og:title", content: "Account & data — MindBridge" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const {
    isReady,
    isSyncing,
    authUser,
    demoMode,
    palette,
    calmMotion,
    memoryFacts,
    preferences,
    consent,
    consentSatisfied,
    pendingGuestMigration,
    checkIns,
    threads,
    setPalette,
    toggleCalmMotion,
    toggleDemoMode,
    addMemoryFact,
    updateMemoryFact,
    deleteMemoryFact,
    savePreferences,
    panicWipeGuest,
    migrateGuestDataToAccount,
    dismissGuestMigrationPrompt,
    signOutAccount,
    deleteAccountAndData,
  } = useMindBridge();

  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authFeedback, setAuthFeedback] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [aliasInput, setAliasInput] = useState(preferences.displayAlias);
  const [langInput, setLangInput] = useState<CompanionLanguage>(preferences.language);
  const [prefFeedback, setPrefFeedback] = useState("");

  const [newFact, setNewFact] = useState("");
  const [editingFactId, setEditingFactId] = useState<string | null>(null);
  const [editingFactText, setEditingFactText] = useState("");

  const [migCheckIns, setMigCheckIns] = useState(true);
  const [migThreads, setMigThreads] = useState(true);
  const [migMemory, setMigMemory] = useState(true);
  const [clearLocalAfter, setClearLocalAfter] = useState(true);
  const [migFeedback, setMigFeedback] = useState("");

  const [showConsentUpdater, setShowConsentUpdater] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState("");

  useEffect(() => {
    setAliasInput(preferences.displayAlias);
    setLangInput(preferences.language);
  }, [preferences.displayAlias, preferences.language]);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthFeedback("");
    setAuthBusy(true);
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          setAuthFeedback(error.message);
        } else if (data.session) {
          setAuthFeedback("Account created and signed in.");
        } else {
          setAuthFeedback("Check your email inbox to confirm your account, then sign in.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setAuthFeedback(error.message);
        } else {
          setAuthFeedback("Signed in. Your protected account space is active.");
          setPassword("");
        }
      }
    } catch (err) {
      setAuthFeedback(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSavePreferences(e: FormEvent) {
    e.preventDefault();
    await savePreferences({
      displayAlias: aliasInput,
      language: langInput,
    });
    setPrefFeedback("Saved profile preferences.");
  }

  async function handleMigrateGuest() {
    setMigFeedback("");
    await migrateGuestDataToAccount({
      includeCheckIns: migCheckIns,
      includeThreads: migThreads,
      includeMemory: migMemory,
      clearLocalAfter,
    });
    setMigFeedback("Selected local guest data has been migrated into your account.");
  }

  async function handleDeleteAccount() {
    const res = await deleteAccountAndData();
    if (res.ok) {
      setDeleteFeedback("Your account records have been removed and you have been signed out.");
    } else {
      setDeleteFeedback(res.error ?? "Could not complete account deletion.");
    }
  }

  return (
    <MindBridgeLayout active="account">
      <section className="page-intro" aria-labelledby="account-page-title">
        <div className="eyebrow">
          <span /> PRIVACY, MEMORY &amp; OPTIONAL SYNC
        </div>
        <h1 id="account-page-title">You stay in control of what is saved.</h1>
        <p>
          Stay browser-only as a guest, or sign in with an optional email/password account with
          protected per-account access.
        </p>
      </section>

      <div className="account-grid">
        <section className="account-card glass-panel" aria-labelledby="account-auth-title">
          <div className="card-heading-row">
            <div>
              <div className="card-kicker">STORAGE MODE</div>
              <h2 id="account-auth-title">
                {authUser ? "Signed-in account" : "Optional email/password account"}
              </h2>
              <p className="card-subtitle">
                {authUser
                  ? `Signed in as ${authUser.email ?? "account owner"}.`
                  : "Guest data stays only in this browser unless you choose to sign in and migrate it."}
              </p>
            </div>
            <div className="heading-art" aria-hidden="true">
              {authUser ? <Cloud size={20} /> : <LockKeyhole size={20} />}
            </div>
          </div>

          <div className="account-honest-note glass-inset">
            <ShieldCheck size={16} />
            <p>
              <strong>How privacy works:</strong> Guest mode saves data strictly in this browser.
              Account mode uses protected per-account access in Cloud storage so your threads and
              mood logs sync across devices (account records are processed by the server for sync
              and AI replies, not end-to-end encrypted).
            </p>
          </div>

          {!authUser ? (
            <form className="account-auth-form" onSubmit={handleAuthSubmit}>
              <div className="lang-switch" role="group" aria-label="Account action">
                <button
                  type="button"
                  className={authMode === "signin" ? "active" : ""}
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthFeedback("");
                  }}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className={authMode === "signup" ? "active" : ""}
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthFeedback("");
                  }}
                >
                  Create account
                </button>
              </div>

              <label className="checkin-field">
                <span className="field-label">Email</span>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </label>

              <label className="checkin-field">
                <span className="field-label">Password (8+ characters)</span>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={8}
                  required
                />
              </label>

              {authFeedback && (
                <p className="account-feedback" role="status">
                  {authFeedback}
                </p>
              )}

              <Button type="submit" disabled={authBusy || !isReady}>
                <KeyRound size={15} />{" "}
                {authBusy
                  ? "Working…"
                  : authMode === "signup"
                    ? "Create optional account"
                    : "Sign in to account"}
              </Button>
            </form>
          ) : (
            <div className="account-signedin-summary">
              <div className="trend-summary">
                <div>
                  <span>Check-ins synced</span>
                  <strong>{checkIns.length}</strong>
                </div>
                <div>
                  <span>Threads synced</span>
                  <strong>{threads.length}</strong>
                </div>
              </div>

              <div className="account-actions-row">
                <Button type="button" variant="outline" onClick={() => void signOutAccount()}>
                  <LogOut size={15} /> Sign out
                </Button>
                <PdfExportDialog triggerLabel="Export PDF summary" />
              </div>
            </div>
          )}

          {pendingGuestMigration && (
            <div
              className="migration-card glass-inset"
              role="region"
              aria-label="Migrate browser guest data"
            >
              <div className="migration-head">
                <UploadCloud size={18} />
                <div>
                  <strong>Local browser data found</strong>
                  <p>
                    Choose explicitly what to copy from this browser into your account. Nothing is
                    moved without your confirmation.
                  </p>
                </div>
              </div>

              <div className="migration-checks">
                {pendingGuestMigration.checkIns > 0 && (
                  <label className="consent-checkbox-row">
                    <input
                      type="checkbox"
                      checked={migCheckIns}
                      onChange={(e) => setMigCheckIns(e.target.checked)}
                    />
                    <span>Move {pendingGuestMigration.checkIns} mood check-in(s)</span>
                  </label>
                )}
                {pendingGuestMigration.threads > 0 && (
                  <label className="consent-checkbox-row">
                    <input
                      type="checkbox"
                      checked={migThreads}
                      onChange={(e) => setMigThreads(e.target.checked)}
                    />
                    <span>Move {pendingGuestMigration.threads} reflection chat thread(s)</span>
                  </label>
                )}
                {pendingGuestMigration.memoryFacts > 0 && (
                  <label className="consent-checkbox-row">
                    <input
                      type="checkbox"
                      checked={migMemory}
                      onChange={(e) => setMigMemory(e.target.checked)}
                    />
                    <span>Move {pendingGuestMigration.memoryFacts} memory note(s)</span>
                  </label>
                )}
                <label className="consent-checkbox-row">
                  <input
                    type="checkbox"
                    checked={clearLocalAfter}
                    onChange={(e) => setClearLocalAfter(e.target.checked)}
                  />
                  <span>Clear browser guest copies after migrating</span>
                </label>
              </div>

              <div className="consent-actions">
                <Button type="button" variant="outline" onClick={dismissGuestMigrationPrompt}>
                  Keep separate for now
                </Button>
                <Button type="button" disabled={isSyncing} onClick={handleMigrateGuest}>
                  <Check size={15} /> {isSyncing ? "Migrating…" : "Migrate selected data"}
                </Button>
              </div>
              {migFeedback && <p className="pdf-success-feedback">{migFeedback}</p>}
            </div>
          )}
        </section>

        <section className="account-card glass-panel" aria-labelledby="profile-memory-title">
          <div className="card-heading-row">
            <div>
              <div className="card-kicker">PROFILE &amp; TRANSPARENT MEMORY</div>
              <h2 id="profile-memory-title">Preferences &amp; saved notes</h2>
              <p className="card-subtitle">
                Every fact MindBridge uses as context is listed here—edit or remove anything
                anytime.
              </p>
            </div>
            <div className="heading-art" aria-hidden="true">
              <Brain size={20} />
            </div>
          </div>

          <form className="account-prefs-form" onSubmit={handleSavePreferences}>
            <div className="checkin-fields">
              <label className="checkin-field">
                <span className="field-label">
                  Display alias <span>optional (used on PDFs)</span>
                </span>
                <Input
                  value={aliasInput}
                  onChange={(e) => setAliasInput(e.target.value)}
                  placeholder="e.g., Aarav / Sam"
                  maxLength={40}
                />
              </label>

              <div className="checkin-field">
                <span className="field-label">Default chat language</span>
                <div className="lang-switch" role="group" aria-label="Preferred companion language">
                  <button
                    type="button"
                    className={langInput === "en" ? "active" : ""}
                    onClick={() => setLangInput("en")}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    className={langInput === "hinglish" ? "active" : ""}
                    onClick={() => setLangInput("hinglish")}
                  >
                    Hinglish
                  </button>
                </div>
              </div>
            </div>

            <div className="account-pref-save-row">
              <Button type="submit" size="sm" disabled={!isReady || demoMode}>
                <Check size={14} /> Save preferences
              </Button>
              {prefFeedback && <span className="checkin-feedback">{prefFeedback}</span>}
            </div>
          </form>

          <div className="account-memory-block">
            <h3>Editable memory ({memoryFacts.length})</h3>
            {!demoMode && (
              <form
                className="memory-add-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newFact.trim()) return;
                  await addMemoryFact(newFact);
                  setNewFact("");
                }}
              >
                <Input
                  value={newFact}
                  onChange={(e) => setNewFact(e.target.value)}
                  placeholder="Add a context note (e.g., Night classes end at 8pm)"
                  maxLength={500}
                />
                <Button type="submit" size="sm">
                  <Plus size={14} /> Add
                </Button>
              </form>
            )}

            {memoryFacts.length === 0 ? (
              <p className="memory-empty">No memory notes saved yet.</p>
            ) : (
              <ul className="memory-list">
                {memoryFacts.map((fact) => (
                  <li key={fact.id} className="memory-item">
                    {editingFactId === fact.id ? (
                      <form
                        className="memory-edit-row"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          await updateMemoryFact(fact.id, editingFactText);
                          setEditingFactId(null);
                        }}
                      >
                        <Input
                          value={editingFactText}
                          onChange={(e) => setEditingFactText(e.target.value)}
                          maxLength={500}
                        />
                        <Button type="submit" size="sm">
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingFactId(null)}
                        >
                          Cancel
                        </Button>
                      </form>
                    ) : (
                      <>
                        <span>{fact.fact}</span>
                        {!demoMode && (
                          <div className="memory-item-actions">
                            <button
                              type="button"
                              aria-label="Edit note"
                              onClick={() => {
                                setEditingFactId(fact.id);
                                setEditingFactText(fact.fact);
                              }}
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete note"
                              onClick={() => void deleteMemoryFact(fact.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section className="account-card glass-panel" aria-labelledby="sensory-comfort-title">
        <div className="card-heading-row">
          <div>
            <div className="card-kicker">COLOR THEORY &amp; SENSORY COMFORT</div>
            <h2 id="sensory-comfort-title">Choose the gentlest atmosphere for your eyes</h2>
            <p className="card-subtitle">
              Soft desaturated palettes lower visual glare, and Low-Stimulation mode pauses ambient
              motion.
            </p>
          </div>
        </div>

        <div className="palette-cards-grid" role="group" aria-label="Calming color palettes">
          {(
            [
              {
                id: "sage",
                name: "Sage Mist",
                desc: "Eucalyptus green & warm mist for steady calm",
                swatch: "linear-gradient(135deg, #d7ebe2, #e9e4f5)",
              },
              {
                id: "ocean",
                name: "Still Water",
                desc: "Quiet fjord blue-grey to lower visual urgency",
                swatch: "linear-gradient(135deg, #d6e7f0, #e1e8f4)",
              },
              {
                id: "oat",
                name: "Warm Oat",
                desc: "Soft parchment & sage olive for screen-sensitive eyes",
                swatch: "linear-gradient(135deg, #efe7d6, #dfe8dc)",
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`palette-choice-card glass-inset${palette === item.id ? " active" : ""}`}
              aria-pressed={palette === item.id}
              onClick={() => setPalette(item.id)}
            >
              <span
                className="palette-swatch"
                style={{ background: item.swatch }}
                aria-hidden="true"
              />
              <div>
                <strong>{item.name}</strong>
                <span>{item.desc}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="sensory-toggles-row">
          <label className="consent-checkbox-row">
            <input
              type="checkbox"
              checked={calmMotion}
              onChange={(e) => toggleCalmMotion(e.target.checked)}
            />
            <span>
              <strong>Low-Stimulation Mode:</strong> soften ambient motion and keep surfaces
              completely still
            </span>
          </label>
          <Button type="button" variant="outline" size="sm" onClick={() => toggleDemoMode()}>
            {demoMode ? "Exit sample data preview" : "Preview with synthetic sample data"}
          </Button>
        </div>
      </section>

      <section className="account-card glass-panel" aria-labelledby="consent-status-title">
        <div className="card-heading-row">
          <div>
            <div className="card-kicker">AGE &amp; GUARDIAN CONSENT RECORD</div>
            <h2 id="consent-status-title">
              Consent status (stored separately from journal entries)
            </h2>
            <p className="card-subtitle">
              {consentSatisfied && consent
                ? `Confirmed (${consent.ageBracket}) via ${consent.verificationMethod} on ${new Date(
                    consent.consentedAt,
                  ).toLocaleDateString()}. Caregivers do not have automatic read access to your reflections.`
                : "Age or guardian consent has not been confirmed yet on this device."}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowConsentUpdater((v) => !v)}
          >
            <RefreshCw size={14} /> {showConsentUpdater ? "Hide gate" : "Update consent"}
          </Button>
        </div>

        {showConsentUpdater && (
          <div className="account-consent-embed">
            <GuardianGate featureName="updating age or guardian consent" />
          </div>
        )}
      </section>

      <section className="account-danger-row">
        <div className="privacy-card glass-inset">
          <div className="privacy-copy">
            <LockKeyhole size={16} />
            <span>
              Clear all browser-only MindBridge data on this device (does not touch signed-in Cloud
              data).
            </span>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button className="wipe-trigger" variant="outline" type="button">
                <Trash2 size={15} /> Panic Wipe browser data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="wipe-dialog">
              <AlertDialogHeader>
                <AlertDialogTitle>Clear MindBridge data from this browser?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently removes MindBridge check-ins, guest threads, safety plan, and
                  consent cache from this browser.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep my data</AlertDialogCancel>
                <AlertDialogAction className="wipe-confirm" onClick={panicWipeGuest}>
                  Clear browser data
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {authUser && (
          <div className="privacy-card glass-inset">
            <div className="privacy-copy">
              <ShieldCheck size={16} />
              <span>
                Permanently delete your Cloud profile, synced check-ins, threads, messages, memory
                notes, and consent records.
              </span>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button className="wipe-trigger" variant="outline" type="button">
                  <Trash2 size={15} /> Delete account &amp; Cloud data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="wipe-dialog">
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Permanently delete your MindBridge account data?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    This deletes your profile, synced check-ins, conversations, memory notes, and
                    consent records from Cloud storage and signs you out. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="wipe-confirm"
                    onClick={() => void handleDeleteAccount()}
                  >
                    Delete permanently
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            {deleteFeedback && <p className="account-feedback">{deleteFeedback}</p>}
          </div>
        )}
      </section>
    </MindBridgeLayout>
  );
}
