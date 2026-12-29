import { useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle, X } from "lucide-react";
import { useFirebaseAuth } from "./firebase-auth-provider";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#34A853" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.23 5.48-4.78 7.18l7.73 6C44.55 38.22 46.98 31.82 46.98 24.55z" />
      <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.14.78-4.59l-7.98-6.19A23.86 23.86 0 0 0 0 24c0 3.92.94 7.62 2.56 10.78l7.97-6.19z" />
      <path fill="#EA4335" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.16 1.45-4.92 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function friendlyAuthError(error: unknown) {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: string }).code)
      : "";
  if (code.includes("popup-closed") || code.includes("cancelled-popup")) {
    return "Sign-in was cancelled. You can try again whenever you’re ready.";
  }
  if (code.includes("popup-blocked")) {
    return "Your browser blocked the sign-in window. Allow popups and try again.";
  }
  if (code.includes("invalid-credential") || code.includes("wrong-password")) {
    return "That email or password doesn’t look right.";
  }
  if (code.includes("email-already-in-use")) return "An account already exists with that email.";
  if (code.includes("weak-password")) return "Choose a password with at least 6 characters.";
  if (code.includes("invalid-email")) return "Enter a valid email address.";
  return error instanceof Error ? error.message : "Sign-in couldn’t be completed. Please try again.";
}

export function AuthGate() {
  const {
    authReady,
    user,
    guestMode,
    gateOpen,
    continueAsGuest,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
  } = useFirebaseAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!authReady) {
    return (
      <div className="fixed inset-0 z-[100] grid place-items-center bg-background">
        <LoaderCircle className="animate-spin text-primary" size={22} />
      </div>
    );
  }

  const shouldShow = !user && (!guestMode || gateOpen);
  if (!shouldShow) return null;

  async function handleGoogle() {
    setBusy(true);
    setError("");
    try {
      await signInWithGoogle();
    } catch (caught) {
      setError(friendlyAuthError(caught));
    } finally {
      setBusy(false);
    }
  }

  async function handleEmail(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "signup") await signUpWithEmail(name, email, password);
      else await signInWithEmail(email, password);
    } catch (caught) {
      setError(friendlyAuthError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-background px-5 py-10">
      <div className="mx-auto flex min-h-full max-w-md items-center">
        <section
          className="auth-gate-card glass-panel w-full rounded-[28px] p-6 sm:p-8"
          aria-labelledby="welcome-title"
        >
          {gateOpen && (
            <button
              type="button"
              className="float-right rounded-full p-1 text-muted-foreground hover:bg-accent"
              onClick={continueAsGuest}
              aria-label="Continue as guest"
            >
              <X size={16} />
            </button>
          )}
          <div className="mb-8">
            <p className="text-sm font-semibold tracking-tight text-foreground">
              mindbridge<span className="text-primary">.</span>
            </p>
            <h1 id="welcome-title" className="mt-5 text-3xl font-semibold tracking-tight text-foreground">
              Welcome to your gentler space
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Pause, reflect, and keep what matters—at your own pace.
            </p>
          </div>

          <button
            type="button"
            className="auth-google-button"
            onClick={handleGoogle}
            disabled={busy}
          >
            <GoogleIcon />
            Continue with Google
          </button>

          <div className="my-6 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">or</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="mb-5 grid grid-cols-2 rounded-xl bg-muted p-1">
            {(["login", "signup"] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`rounded-lg py-2.5 text-sm font-medium transition ${
                  mode === item ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                }`}
                onClick={() => {
                  setMode(item);
                  setError("");
                }}
              >
                {item === "login" ? "Log In" : "Sign Up"}
              </button>
            ))}
          </div>

          <form className="space-y-3" onSubmit={handleEmail}>
            {mode === "signup" && (
              <label className="block text-sm text-foreground">
                Full name
                <input
                  className="auth-field"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                />
              </label>
            )}
            <label className="block text-sm text-foreground">
              Email
              <input
                type="email"
                className="auth-field"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <label className="block text-sm text-foreground">
              Password
              <input
                type="password"
                className="auth-field"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                minLength={6}
                required
              />
            </label>
            {error && <p role="alert" className="text-sm leading-5 text-destructive">{error}</p>}
            <button
              type="submit"
              className="auth-submit-button"
              disabled={busy}
            >
              {busy ? <LoaderCircle className="animate-spin" size={16} /> : null}
              {mode === "signup" ? "Create account" : "Log in"}
              {!busy && <ArrowRight size={15} />}
            </button>
          </form>

          <button
            type="button"
            className="mt-5 w-full text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            onClick={continueAsGuest}
          >
            Continue as Guest
          </button>
        </section>
      </div>
    </div>
  );
}
