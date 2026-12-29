import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { auth, googleProvider, isFirebaseConfigured } from "@/lib/firebase";

interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  guestMode: boolean;
  gateOpen: boolean;
  openAuthGate: () => void;
  continueAsGuest: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);

  useEffect(() => {
    setGuestMode(window.localStorage.getItem("mindbridge_guest_mode") === "true");
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setGuestMode(window.localStorage.getItem("mindbridge_guest_mode") === "true");
      setAuthReady(true);
      if (nextUser) setGateOpen(false);
    });
    return unsubscribe;
  }, []);

  const continueAsGuest = useCallback(() => {
    window.localStorage.setItem("mindbridge_guest_mode", "true");
    setGuestMode(true);
    setGateOpen(false);
  }, []);

  const openAuthGate = useCallback(() => {
    window.localStorage.removeItem("mindbridge_guest_mode");
    setGuestMode(false);
    setGateOpen(true);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error("Firebase is not configured yet. Add the Firebase environment variables.");
    }
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error("Firebase is not configured yet. Add the Firebase environment variables.");
    }
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error("Firebase is not configured yet. Add the Firebase environment variables.");
    }
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: name.trim() });
  }, []);

  const signOutUser = useCallback(async () => {
    if (auth) await signOut(auth);
    window.localStorage.removeItem("mindbridge_guest_mode");
    setGuestMode(false);
  }, []);

  const value = useMemo(
    () => ({
      user,
      authReady,
      guestMode,
      gateOpen,
      openAuthGate,
      continueAsGuest,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signOutUser,
    }),
    [
      user,
      authReady,
      guestMode,
      gateOpen,
      openAuthGate,
      continueAsGuest,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signOutUser,
    ],
  );

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth() {
  const context = useContext(FirebaseAuthContext);
  if (!context) throw new Error("useFirebaseAuth must be used within FirebaseAuthProvider");
  return context;
}
