import type { User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  getSyntheticDemoCheckIns,
  getSyntheticDemoMemoryFacts,
  getSyntheticDemoThreads,
} from "@/lib/demo-data";
import {
  addGuestMemoryFact,
  addGuestSmallWin,
  clearMindBridgeData,
  CURRENT_POLICY_VERSION,
  deleteGuestCheckIn,
  deleteGuestMemoryFact,
  deleteGuestSmallWin,
  deleteGuestThread,
  isConsentSatisfied,
  readCalmMotion,
  readDemoMode,
  readGuestConsent,
  readGuestData,
  readGuestMemoryFacts,
  readGuestPreferences,
  readGuestSafetyPlan,
  readGuestSmallWins,
  readGuestThreads,
  readPalette,
  readStoredMedicalAiCache,
  saveCalmMotion,
  saveGuestCheckIn,
  saveGuestConsent,
  saveGuestPreferences,
  saveGuestSafetyPlan,
  savePalette,
  saveStoredMedicalAiCache,
  setDemoMode as persistDemoMode,
  type StoredMedicalAiCache,
  updateGuestCheckIn,
  updateGuestMemoryFact,
  upsertGuestThread,
  type CalmingPalette,
  type ChatMessage,
  type ChatThread,
  type CompanionLanguage,
  type GuardianConsentRecord,
  type GuestCheckIn,
  type GuestPreferences,
  type MemoryFact,
  type SafetyPlanData,
  type SmallWin,
} from "@/lib/guest-data";
import {
  extractMedicalHistoryFromChats,
  mergeAiClinicalIntake,
  type AiClinicalSynthesisPatch,
  type MedicalHistoryReport,
} from "@/lib/medical-history";
import { assessTextSafety, detectCompanionLanguage, type SafetyAssessment } from "@/lib/triage";

export interface MigrationSummary {
  checkIns: number;
  threads: number;
  memoryFacts: number;
}

export interface ChatStreamStatus {
  threadId: string;
  isStreaming: boolean;
  content: string;
  source: "gateway" | "local-companion" | null;
  safety: SafetyAssessment | null;
  suggestedFact: string | null;
  error: string;
}

interface MindBridgeContextValue {
  isReady: boolean;
  isSyncing: boolean;
  authUser: User | null;
  demoMode: boolean;
  palette: CalmingPalette;
  calmMotion: boolean;
  checkIns: GuestCheckIn[];
  threads: ChatThread[];
  memoryFacts: MemoryFact[];
  smallWins: SmallWin[];
  consent: GuardianConsentRecord | null;
  consentSatisfied: boolean;
  preferences: GuestPreferences;
  safetyPlan: SafetyPlanData;
  pendingGuestMigration: MigrationSummary | null;
  chatStream: ChatStreamStatus | null;
  medicalHistory: MedicalHistoryReport;
  isRefreshingMedicalHistory: boolean;
  refreshMedicalHistory: (force?: boolean) => Promise<void>;
  toggleDemoMode: (next?: boolean) => void;
  setPalette: (palette: CalmingPalette) => void;
  toggleCalmMotion: (next?: boolean) => void;
  addSmallWin: (text: string) => void;
  deleteSmallWin: (id: string) => void;
  saveCheckIn: (
    entry: Omit<GuestCheckIn, "id" | "createdAt"> & { id?: string; createdAt?: string },
  ) => Promise<GuestCheckIn>;
  updateCheckIn: (entry: GuestCheckIn) => Promise<void>;
  deleteCheckIn: (id: string) => Promise<void>;
  createThread: (options?: {
    title?: string;
    language?: CompanionLanguage;
    includeMoodContext?: boolean;
  }) => Promise<ChatThread>;
  updateThreadMeta: (
    threadId: string,
    patch: { title?: string; language?: CompanionLanguage; includeMoodContext?: boolean },
  ) => Promise<void>;
  appendThreadMessages: (
    threadId: string,
    messages: ChatMessage[],
    autoTitleFromFirstUser?: boolean,
  ) => Promise<void>;
  sendMessageToThread: (threadId: string | null, rawText: string) => Promise<ChatThread | null>;
  stopChatStream: () => void;
  dismissSuggestedFact: () => void;
  deleteThread: (threadId: string) => Promise<void>;
  addMemoryFact: (fact: string) => Promise<void>;
  updateMemoryFact: (id: string, fact: string) => Promise<void>;
  deleteMemoryFact: (id: string) => Promise<void>;
  saveConsent: (record: GuardianConsentRecord) => Promise<void>;
  savePreferences: (prefs: GuestPreferences) => Promise<void>;
  saveSafetyPlan: (plan: SafetyPlanData) => void;
  panicWipeGuest: () => void;
  migrateGuestDataToAccount: (options: {
    includeCheckIns: boolean;
    includeThreads: boolean;
    includeMemory: boolean;
    clearLocalAfter: boolean;
  }) => Promise<void>;
  dismissGuestMigrationPrompt: () => void;
  refreshAccountData: () => Promise<void>;
  signOutAccount: () => Promise<void>;
  deleteAccountAndData: () => Promise<{ ok: boolean; error?: string }>;
}

const MindBridgeContext = createContext<MindBridgeContextValue | null>(null);

function encodeMoodNote(note: string, triggerTags?: string[]): string | null {
  const cleanNote = note.trim();
  const cleanTags = (triggerTags ?? []).map((t) => t.trim()).filter(Boolean);
  if (!cleanNote && cleanTags.length === 0) return null;
  if (cleanTags.length === 0) return cleanNote;
  const tagHeader = `[tags: ${cleanTags.join(", ")}]`;
  return cleanNote ? `${tagHeader}\n${cleanNote}` : tagHeader;
}

function decodeMoodNote(raw: string | null): { note: string; triggerTags: string[] } {
  if (!raw) return { note: "", triggerTags: [] };
  const match = raw.match(/^\[tags:\s*([^\]]+)\]\n?([\s\S]*)$/);
  if (!match) return { note: raw, triggerTags: [] };
  const tags = (match[1] ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const note = (match[2] ?? "").trim();
  return { note, triggerTags: tags };
}

export function MindBridgeProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [demoMode, setDemoModeState] = useState(false);
  const [palette, setPaletteState] = useState<CalmingPalette>("sage");
  const [calmMotion, setCalmMotionState] = useState(false);

  const [guestCheckIns, setGuestCheckIns] = useState<GuestCheckIn[]>([]);
  const [guestThreads, setGuestThreads] = useState<ChatThread[]>([]);
  const [guestMemoryFacts, setGuestMemoryFacts] = useState<MemoryFact[]>([]);
  const [smallWins, setSmallWins] = useState<SmallWin[]>([]);
  const [guestConsent, setGuestConsent] = useState<GuardianConsentRecord | null>(null);
  const [guestPreferences, setGuestPreferences] = useState<GuestPreferences>({
    language: "en",
    displayAlias: "",
  });
  const [safetyPlan, setSafetyPlan] = useState<SafetyPlanData>({
    trustedPeople: [],
    calmingSteps: [],
    safePlaces: [],
    updatedAt: "",
  });

  const [cloudCheckIns, setCloudCheckIns] = useState<GuestCheckIn[]>([]);
  const [cloudThreads, setCloudThreads] = useState<ChatThread[]>([]);
  const [cloudMemoryFacts, setCloudMemoryFacts] = useState<MemoryFact[]>([]);
  const [cloudConsent, setCloudConsent] = useState<GuardianConsentRecord | null>(null);
  const [cloudPreferences, setCloudPreferences] = useState<GuestPreferences>({
    language: "en",
    displayAlias: "",
  });
  const [migrationDismissed, setMigrationDismissed] = useState(false);
  const [chatStream, setChatStream] = useState<ChatStreamStatus | null>(null);
  const [storedMedicalAi, setStoredMedicalAi] = useState<StoredMedicalAiCache | null>(null);
  const [isRefreshingMedicalHistory, setIsRefreshingMedicalHistory] = useState(false);
  const medicalAiRequestedRef = useRef<string>("");
  const streamAbortRef = useRef<AbortController | null>(null);

  const hydrateGuestFromBrowser = useCallback(() => {
    const storage = window.localStorage;
    setGuestCheckIns(readGuestData(storage).checkIns);
    setGuestThreads(readGuestThreads(storage));
    setGuestMemoryFacts(readGuestMemoryFacts(storage));
    setSmallWins(readGuestSmallWins(storage));
    setGuestConsent(readGuestConsent(storage));
    setGuestPreferences(readGuestPreferences(storage));
    setSafetyPlan(readGuestSafetyPlan(storage));
    setDemoModeState(readDemoMode(storage));
    setPaletteState(readPalette(storage));
    setCalmMotionState(readCalmMotion(storage));
    setStoredMedicalAi(readStoredMedicalAiCache(storage));
  }, []);

  const loadAccountRecords = useCallback(async (user: User) => {
    setIsSyncing(true);
    try {
      const [profileRes, logsRes, threadsRes, messagesRes, memoryRes, consentRes] =
        await Promise.all([
          supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle(),
          supabase
            .from("mood_logs")
            .select("*")
            .eq("user_id", user.id)
            .order("occurred_at", { ascending: false }),
          supabase
            .from("threads")
            .select("*")
            .eq("user_id", user.id)
            .order("updated_at", { ascending: false }),
          supabase
            .from("messages")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: true }),
          supabase
            .from("memory_facts")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("guardian_consents")
            .select("*")
            .eq("user_id", user.id)
            .order("consented_at", { ascending: false })
            .limit(1),
        ]);

      if (!profileRes.data) {
        await supabase
          .from("profiles")
          .upsert(
            { user_id: user.id, language: "en", display_alias: null },
            { onConflict: "user_id" },
          );
      }

      const profileLang: CompanionLanguage =
        profileRes.data?.language === "hinglish" ? "hinglish" : "en";
      setCloudPreferences({
        language: profileLang,
        displayAlias: profileRes.data?.display_alias ?? "",
      });

      const mappedCheckIns: GuestCheckIn[] = (logsRes.data ?? []).map((row) => {
        const decoded = decodeMoodNote(row.trigger_note);
        const moodNum = Math.min(5, Math.max(1, Math.round(row.mood))) as 1 | 2 | 3 | 4 | 5;
        return {
          id: row.id,
          mood: moodNum,
          sleepHours: row.sleep_hours,
          note: decoded.note,
          triggerTags: decoded.triggerTags,
          durationNote: row.duration_note,
          createdAt: row.occurred_at,
        };
      });
      setCloudCheckIns(mappedCheckIns);

      const msgsByThread = new Map<string, ChatMessage[]>();
      for (const msg of messagesRes.data ?? []) {
        const list = msgsByThread.get(msg.thread_id) ?? [];
        list.push({
          id: msg.id,
          role: msg.role === "assistant" ? "assistant" : "user",
          content: msg.content,
          createdAt: msg.created_at,
        });
        msgsByThread.set(msg.thread_id, list);
      }

      const mappedThreads: ChatThread[] = (threadsRes.data ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        language: profileLang,
        includeMoodContext: true,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        messages: msgsByThread.get(row.id) ?? [],
      }));
      setCloudThreads(mappedThreads);

      setCloudMemoryFacts(
        (memoryRes.data ?? []).map((row) => ({
          id: row.id,
          fact: row.fact,
          createdAt: row.created_at,
        })),
      );

      const latestConsent = consentRes.data?.[0];
      if (latestConsent && latestConsent.confirmed_by_guardian) {
        setCloudConsent({
          ageBracket: "13-17",
          confirmedByGuardian: true,
          verificationMethod: "co-present",
          policyVersion: latestConsent.policy_version,
          consentedAt: latestConsent.consented_at,
        });
      } else {
        setCloudConsent(null);
      }
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    hydrateGuestFromBrowser();
    setIsReady(true);

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const user = data.session?.user ?? null;
        setAuthUser(user);
        if (user) {
          void loadAccountRecords(user);
        }
      })
      .catch(() => {
        // Offline or unconfigured environment continues seamlessly in guest mode.
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setAuthUser(nextUser);
      setMigrationDismissed(false);
      if (nextUser) {
        void loadAccountRecords(nextUser);
      } else {
        setCloudCheckIns([]);
        setCloudThreads([]);
        setCloudMemoryFacts([]);
        setCloudConsent(null);
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [hydrateGuestFromBrowser, loadAccountRecords]);

  const toggleDemoMode = useCallback((next?: boolean) => {
    setDemoModeState((current) => {
      const resolved = typeof next === "boolean" ? next : !current;
      try {
        persistDemoMode(window.localStorage, resolved);
      } catch {
        // ignore storage errors
      }
      return resolved;
    });
  }, []);

  const demoCheckIns = useMemo(() => getSyntheticDemoCheckIns(), []);
  const demoThreads = useMemo(() => getSyntheticDemoThreads(), []);
  const demoMemoryFacts = useMemo(() => getSyntheticDemoMemoryFacts(), []);

  const activeCheckIns = demoMode ? demoCheckIns : authUser ? cloudCheckIns : guestCheckIns;
  const activeThreads = demoMode ? demoThreads : authUser ? cloudThreads : guestThreads;
  const activeMemoryFacts = demoMode
    ? demoMemoryFacts
    : authUser
      ? cloudMemoryFacts
      : guestMemoryFacts;
  const activePreferences = authUser ? cloudPreferences : guestPreferences;
  const activeConsent = authUser ? (cloudConsent ?? guestConsent) : guestConsent;

  const consentSatisfied = useMemo(() => {
    if (demoMode) return true;
    if (
      authUser &&
      (cloudCheckIns.length > 0 || cloudThreads.length > 0 || cloudConsent !== null)
    ) {
      return true;
    }
    return isConsentSatisfied(activeConsent);
  }, [demoMode, authUser, cloudCheckIns.length, cloudThreads.length, cloudConsent, activeConsent]);

  const pendingGuestMigration = useMemo<MigrationSummary | null>(() => {
    if (!authUser || migrationDismissed) return null;
    if (guestCheckIns.length === 0 && guestThreads.length === 0 && guestMemoryFacts.length === 0) {
      return null;
    }
    return {
      checkIns: guestCheckIns.length,
      threads: guestThreads.length,
      memoryFacts: guestMemoryFacts.length,
    };
  }, [
    authUser,
    migrationDismissed,
    guestCheckIns.length,
    guestThreads.length,
    guestMemoryFacts.length,
  ]);

  const saveCheckIn = useCallback<MindBridgeContextValue["saveCheckIn"]>(
    async (input) => {
      if (demoMode) {
        toggleDemoMode(false);
      }
      const entry: GuestCheckIn = {
        id: input.id ?? crypto.randomUUID(),
        mood: input.mood,
        sleepHours: input.sleepHours,
        note: input.note.trim(),
        ...(input.triggerTags && input.triggerTags.length > 0
          ? { triggerTags: input.triggerTags }
          : {}),
        ...(input.durationNote !== undefined ? { durationNote: input.durationNote } : {}),
        createdAt: input.createdAt ?? new Date().toISOString(),
      };

      if (authUser) {
        const { data, error } = await supabase
          .from("mood_logs")
          .insert({
            id: entry.id,
            user_id: authUser.id,
            mood: entry.mood,
            sleep_hours: entry.sleepHours,
            trigger_note: encodeMoodNote(entry.note, entry.triggerTags),
            duration_note: entry.durationNote ?? null,
            occurred_at: entry.createdAt,
          })
          .select()
          .single();
        if (error) throw new Error(error.message);
        const saved: GuestCheckIn = { ...entry, id: data.id };
        setCloudCheckIns((prev) => [saved, ...prev]);
        return saved;
      }

      const next = saveGuestCheckIn(window.localStorage, entry);
      setGuestCheckIns(next.checkIns);
      return entry;
    },
    [authUser, demoMode, toggleDemoMode],
  );

  const updateCheckIn = useCallback<MindBridgeContextValue["updateCheckIn"]>(
    async (updated) => {
      if (demoMode) return;
      if (authUser) {
        const { error } = await supabase
          .from("mood_logs")
          .update({
            mood: updated.mood,
            sleep_hours: updated.sleepHours,
            trigger_note: encodeMoodNote(updated.note, updated.triggerTags),
            duration_note: updated.durationNote ?? null,
          })
          .eq("id", updated.id)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);
        setCloudCheckIns((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        return;
      }

      const next = updateGuestCheckIn(window.localStorage, updated);
      setGuestCheckIns(next.checkIns);
    },
    [authUser, demoMode],
  );

  const deleteCheckIn = useCallback<MindBridgeContextValue["deleteCheckIn"]>(
    async (id) => {
      if (demoMode) return;
      if (authUser) {
        const { error } = await supabase
          .from("mood_logs")
          .delete()
          .eq("id", id)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);
        setCloudCheckIns((prev) => prev.filter((item) => item.id !== id));
        return;
      }

      const next = deleteGuestCheckIn(window.localStorage, id);
      setGuestCheckIns(next.checkIns);
    },
    [authUser, demoMode],
  );

  const createThread = useCallback<MindBridgeContextValue["createThread"]>(
    async (options) => {
      if (demoMode) {
        toggleDemoMode(false);
      }
      const now = new Date().toISOString();
      const thread: ChatThread = {
        id: crypto.randomUUID(),
        title: options?.title?.trim() || "A new conversation",
        language: options?.language ?? activePreferences.language,
        includeMoodContext: options?.includeMoodContext ?? true,
        createdAt: now,
        updatedAt: now,
        messages: [],
      };

      if (authUser) {
        const { data, error } = await supabase
          .from("threads")
          .insert({
            id: thread.id,
            user_id: authUser.id,
            title: thread.title.slice(0, 120),
            created_at: now,
            updated_at: now,
          })
          .select()
          .single();
        if (error) throw new Error(error.message);
        const created: ChatThread = { ...thread, id: data.id };
        setCloudThreads((prev) => [created, ...prev]);
        return created;
      }

      const next = upsertGuestThread(window.localStorage, thread);
      setGuestThreads(next);
      return thread;
    },
    [activePreferences.language, authUser, demoMode, toggleDemoMode],
  );

  const updateThreadMeta = useCallback<MindBridgeContextValue["updateThreadMeta"]>(
    async (threadId, patch) => {
      if (demoMode) return;
      const now = new Date().toISOString();
      if (authUser) {
        const updatePayload: { title?: string; updated_at: string } = { updated_at: now };
        if (patch.title !== undefined) {
          updatePayload.title = patch.title.trim().slice(0, 120) || "Untitled reflection";
        }
        await supabase
          .from("threads")
          .update(updatePayload)
          .eq("id", threadId)
          .eq("user_id", authUser.id);
        setCloudThreads((prev) =>
          prev.map((thread) =>
            thread.id === threadId
              ? {
                  ...thread,
                  ...(patch.title !== undefined
                    ? { title: updatePayload.title ?? thread.title }
                    : {}),
                  ...(patch.language !== undefined ? { language: patch.language } : {}),
                  ...(patch.includeMoodContext !== undefined
                    ? { includeMoodContext: patch.includeMoodContext }
                    : {}),
                  updatedAt: now,
                }
              : thread,
          ),
        );
        return;
      }

      const target = readGuestThreads(window.localStorage).find((t) => t.id === threadId);
      if (!target) return;
      const updated: ChatThread = {
        ...target,
        ...(patch.title !== undefined
          ? { title: patch.title.trim().slice(0, 120) || target.title }
          : {}),
        ...(patch.language !== undefined ? { language: patch.language } : {}),
        ...(patch.includeMoodContext !== undefined
          ? { includeMoodContext: patch.includeMoodContext }
          : {}),
        updatedAt: now,
      };
      setGuestThreads(upsertGuestThread(window.localStorage, updated));
    },
    [authUser, demoMode],
  );

  const appendThreadMessages = useCallback<MindBridgeContextValue["appendThreadMessages"]>(
    async (threadId, newMessages, autoTitleFromFirstUser = true) => {
      if (demoMode || newMessages.length === 0) return;
      const now = new Date().toISOString();

      if (authUser) {
        const current = cloudThreads.find((t) => t.id === threadId);
        let nextTitle = current?.title ?? "A new conversation";
        if (
          autoTitleFromFirstUser &&
          current &&
          current.messages.length === 0 &&
          newMessages[0]?.role === "user"
        ) {
          nextTitle = newMessages[0].content.trim().replace(/\s+/g, " ").slice(0, 58) || nextTitle;
        }

        await supabase.from("messages").insert(
          newMessages.map((msg) => ({
            id: msg.id,
            thread_id: threadId,
            user_id: authUser.id,
            role: msg.role,
            content: msg.content.slice(0, 12000),
            created_at: msg.createdAt,
          })),
        );

        await supabase
          .from("threads")
          .update({ title: nextTitle, updated_at: now })
          .eq("id", threadId)
          .eq("user_id", authUser.id);

        setCloudThreads((prev) =>
          prev
            .map((thread) =>
              thread.id === threadId
                ? {
                    ...thread,
                    title: nextTitle,
                    updatedAt: now,
                    messages: [...thread.messages, ...newMessages],
                  }
                : thread,
            )
            .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
        );
        return;
      }

      const existing = readGuestThreads(window.localStorage).find((t) => t.id === threadId);
      if (!existing) return;
      let nextTitle = existing.title;
      if (
        autoTitleFromFirstUser &&
        existing.messages.length === 0 &&
        newMessages[0]?.role === "user"
      ) {
        nextTitle = newMessages[0].content.trim().replace(/\s+/g, " ").slice(0, 58) || nextTitle;
      }
      const updated: ChatThread = {
        ...existing,
        title: nextTitle,
        updatedAt: now,
        messages: [...existing.messages, ...newMessages],
      };
      setGuestThreads(upsertGuestThread(window.localStorage, updated));
    },
    [authUser, cloudThreads, demoMode],
  );

  const stopChatStream = useCallback(() => {
    streamAbortRef.current?.abort();
  }, []);

  const dismissSuggestedFact = useCallback(() => {
    setChatStream((prev) => (prev ? { ...prev, suggestedFact: null } : null));
  }, []);

  const sendMessageToThread = useCallback<MindBridgeContextValue["sendMessageToThread"]>(
    async (threadId, rawText) => {
      const trimmed = rawText.trim();
      if (!trimmed || streamAbortRef.current) return null;

      if (demoMode) {
        toggleDemoMode(false);
      }

      let targetThread =
        threadId && !demoMode
          ? ((authUser ? cloudThreads : guestThreads).find((t) => t.id === threadId) ?? null)
          : null;

      if (!targetThread) {
        targetThread = await createThread({
          title: trimmed.replace(/\s+/g, " ").slice(0, 56),
          language: activePreferences.language,
          includeMoodContext: true,
        });
      }

      const detectedLanguage = detectCompanionLanguage(trimmed, targetThread.language);

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      const quickSafety = assessTextSafety(trimmed, detectedLanguage);

      // Persist user message immediately (force non-demo write path)
      const now = new Date().toISOString();
      if (authUser) {
        const nextTitle =
          targetThread.messages.length === 0
            ? trimmed.replace(/\s+/g, " ").slice(0, 58) || targetThread.title
            : targetThread.title;
        await supabase.from("messages").insert({
          id: userMessage.id,
          thread_id: targetThread.id,
          user_id: authUser.id,
          role: "user",
          content: userMessage.content.slice(0, 12000),
          created_at: userMessage.createdAt,
        });
        await supabase
          .from("threads")
          .update({ title: nextTitle, updated_at: now })
          .eq("id", targetThread.id)
          .eq("user_id", authUser.id);
        setCloudThreads((prev) =>
          prev.map((t) =>
            t.id === targetThread!.id
              ? {
                  ...t,
                  title: nextTitle,
                  language: detectedLanguage,
                  updatedAt: now,
                  messages: [...t.messages, userMessage],
                }
              : t,
          ),
        );
      } else {
        const existing =
          readGuestThreads(window.localStorage).find((t) => t.id === targetThread!.id) ??
          targetThread;
        const nextTitle =
          existing.messages.length === 0
            ? trimmed.replace(/\s+/g, " ").slice(0, 58) || existing.title
            : existing.title;
        const updated = {
          ...existing,
          title: nextTitle,
          language: detectedLanguage,
          updatedAt: now,
          messages: [...existing.messages, userMessage],
        };
        setGuestThreads(upsertGuestThread(window.localStorage, updated));
      }

      const conversationWindow = [...targetThread.messages, userMessage].slice(-15).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const latestCheckIn = (authUser ? cloudCheckIns : guestCheckIns)[0];
      const recentMoodSummary =
        targetThread.includeMoodContext && latestCheckIn
          ? `mood ${latestCheckIn.mood}/5${
              latestCheckIn.sleepHours !== null ? `, sleep ${latestCheckIn.sleepHours}h` : ""
            }${
              latestCheckIn.triggerTags?.length
                ? `, tags: ${latestCheckIn.triggerTags.slice(0, 3).join(", ")}`
                : ""
            }`
          : undefined;

      const controller = new AbortController();
      streamAbortRef.current = controller;
      setChatStream({
        threadId: targetThread.id,
        isStreaming: true,
        content: "",
        source: null,
        safety: quickSafety,
        suggestedFact: null,
        error: "",
      });

      const currentFacts = (authUser ? cloudMemoryFacts : guestMemoryFacts).map((f) => f.fact);
      let accumulated = "";
      let streamSource: "gateway" | "local-companion" | null = null;
      let streamSafety: SafetyAssessment = quickSafety;
      let streamFact: string | null = null;
      let streamError = "";

      // Start streaming asynchronously so caller can navigate immediately to /chat/$threadId!
      void (async () => {
        try {
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "content-type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              language: detectedLanguage,
              messages: conversationWindow,
              memoryFacts: currentFacts,
              ...(recentMoodSummary ? { recentMoodSummary } : {}),
              ...(activePreferences.displayAlias.trim()
                ? { userName: activePreferences.displayAlias.trim() }
                : {}),
            }),
          });

          if (!res.ok || !res.body) {
            throw new Error("Could not reach the reflection companion right now.");
          }

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split("\n\n");
            buffer = frames.pop() ?? "";

            for (const frame of frames) {
              for (const line of frame.split("\n")) {
                if (!line.startsWith("data: ")) continue;
                const raw = line.slice(6).trim();
                if (!raw) continue;
                const evt = JSON.parse(raw) as {
                  type?: string;
                  text?: string;
                  source?: "gateway" | "local-companion";
                  safety?: SafetyAssessment;
                  suggestedFact?: string | null;
                };
                if (evt.type === "meta") {
                  if (evt.source) streamSource = evt.source;
                  if (evt.safety) streamSafety = evt.safety;
                  if (evt.suggestedFact) streamFact = evt.suggestedFact;
                  setChatStream((prev) =>
                    prev
                      ? {
                          ...prev,
                          source: streamSource,
                          safety: streamSafety,
                        }
                      : null,
                  );
                } else if (evt.type === "delta" && typeof evt.text === "string") {
                  accumulated += evt.text;
                  setChatStream((prev) =>
                    prev
                      ? {
                          ...prev,
                          content: accumulated,
                        }
                      : null,
                  );
                }
              }
            }
          }
        } catch (err) {
          if ((err as { name?: string })?.name !== "AbortError") {
            streamError = "Connection paused before finishing. Your message is saved locally.";
          }
        } finally {
          streamAbortRef.current = null;
          if (accumulated.trim().length > 0) {
            const assistantMsg: ChatMessage = {
              id: crypto.randomUUID(),
              role: "assistant",
              content: accumulated.trim(),
              createdAt: new Date().toISOString(),
              ...(streamFact ? { suggestedFact: streamFact } : {}),
            };
            const finishAt = new Date().toISOString();
            if (authUser) {
              await supabase.from("messages").insert({
                id: assistantMsg.id,
                thread_id: targetThread!.id,
                user_id: authUser.id,
                role: "assistant",
                content: assistantMsg.content.slice(0, 12000),
                created_at: assistantMsg.createdAt,
              });
              await supabase
                .from("threads")
                .update({ updated_at: finishAt })
                .eq("id", targetThread!.id)
                .eq("user_id", authUser.id);
              setCloudThreads((prev) =>
                prev
                  .map((t) =>
                    t.id === targetThread!.id
                      ? { ...t, updatedAt: finishAt, messages: [...t.messages, assistantMsg] }
                      : t,
                  )
                  .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
              );
            } else {
              const latestStored = readGuestThreads(window.localStorage).find(
                (t) => t.id === targetThread!.id,
              );
              if (latestStored) {
                setGuestThreads(
                  upsertGuestThread(window.localStorage, {
                    ...latestStored,
                    updatedAt: finishAt,
                    messages: [...latestStored.messages, assistantMsg],
                  }),
                );
              }
            }
          }

          const duplicateFact =
            streamFact &&
            currentFacts.some((fact) => fact.toLowerCase() === streamFact?.toLowerCase());

          setChatStream({
            threadId: targetThread!.id,
            isStreaming: false,
            content: "",
            source: streamSource,
            safety: streamSafety,
            suggestedFact: duplicateFact ? null : streamFact,
            error: streamError,
          });
        }
      })();

      return targetThread;
    },
    [
      activePreferences.displayAlias,
      activePreferences.language,
      authUser,
      cloudCheckIns,
      cloudMemoryFacts,
      cloudThreads,
      createThread,
      demoMode,
      guestCheckIns,
      guestMemoryFacts,
      guestThreads,
      toggleDemoMode,
    ],
  );

  const deleteThread = useCallback<MindBridgeContextValue["deleteThread"]>(
    async (threadId) => {
      if (demoMode) return;
      if (authUser) {
        await supabase.from("threads").delete().eq("id", threadId).eq("user_id", authUser.id);
        setCloudThreads((prev) => prev.filter((item) => item.id !== threadId));
        return;
      }
      setGuestThreads(deleteGuestThread(window.localStorage, threadId));
    },
    [authUser, demoMode],
  );

  const addMemoryFact = useCallback<MindBridgeContextValue["addMemoryFact"]>(
    async (fact) => {
      if (demoMode) return;
      const cleaned = fact.trim().slice(0, 500);
      if (!cleaned) return;

      if (authUser) {
        const { data, error } = await supabase
          .from("memory_facts")
          .insert({ user_id: authUser.id, fact: cleaned })
          .select()
          .single();
        if (error) throw new Error(error.message);
        setCloudMemoryFacts((prev) => [
          { id: data.id, fact: data.fact, createdAt: data.created_at },
          ...prev,
        ]);
        return;
      }

      setGuestMemoryFacts(addGuestMemoryFact(window.localStorage, cleaned));
    },
    [authUser, demoMode],
  );

  const updateMemoryFact = useCallback<MindBridgeContextValue["updateMemoryFact"]>(
    async (id, fact) => {
      if (demoMode) return;
      const cleaned = fact.trim().slice(0, 500);
      if (!cleaned) return;

      if (authUser) {
        const { error } = await supabase
          .from("memory_facts")
          .update({ fact: cleaned })
          .eq("id", id)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);
        setCloudMemoryFacts((prev) =>
          prev.map((item) => (item.id === id ? { ...item, fact: cleaned } : item)),
        );
        return;
      }

      setGuestMemoryFacts(updateGuestMemoryFact(window.localStorage, id, cleaned));
    },
    [authUser, demoMode],
  );

  const deleteMemoryFact = useCallback<MindBridgeContextValue["deleteMemoryFact"]>(
    async (id) => {
      if (demoMode) return;
      if (authUser) {
        const { error } = await supabase
          .from("memory_facts")
          .delete()
          .eq("id", id)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);
        setCloudMemoryFacts((prev) => prev.filter((item) => item.id !== id));
        return;
      }
      setGuestMemoryFacts(deleteGuestMemoryFact(window.localStorage, id));
    },
    [authUser, demoMode],
  );

  const saveConsent = useCallback<MindBridgeContextValue["saveConsent"]>(
    async (record) => {
      const normalized: GuardianConsentRecord = {
        ...record,
        policyVersion: record.policyVersion || CURRENT_POLICY_VERSION,
        consentedAt: record.consentedAt || new Date().toISOString(),
      };
      saveGuestConsent(window.localStorage, normalized);
      setGuestConsent(normalized);

      if (authUser && normalized.confirmedByGuardian) {
        await supabase.from("guardian_consents").insert({
          user_id: authUser.id,
          confirmed_by_guardian: true,
          policy_version: normalized.policyVersion,
          consented_at: normalized.consentedAt,
        });
        setCloudConsent(normalized);
      }
    },
    [authUser],
  );

  const savePreferences = useCallback<MindBridgeContextValue["savePreferences"]>(
    async (prefs) => {
      if (authUser) {
        await supabase.from("profiles").upsert(
          {
            user_id: authUser.id,
            language: prefs.language,
            display_alias: prefs.displayAlias.trim() || null,
          },
          { onConflict: "user_id" },
        );
        setCloudPreferences(prefs);
      } else {
        setGuestPreferences(saveGuestPreferences(window.localStorage, prefs));
      }
    },
    [authUser],
  );

  const saveSafetyPlan = useCallback((plan: SafetyPlanData) => {
    setSafetyPlan(saveGuestSafetyPlan(window.localStorage, plan));
  }, []);

  const setPalette = useCallback((next: CalmingPalette) => {
    setPaletteState(next);
    try {
      savePalette(window.localStorage, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleCalmMotion = useCallback((next?: boolean) => {
    setCalmMotionState((current) => {
      const resolved = typeof next === "boolean" ? next : !current;
      try {
        saveCalmMotion(window.localStorage, resolved);
      } catch {
        // ignore storage errors
      }
      return resolved;
    });
  }, []);

  const addSmallWin = useCallback((text: string) => {
    setSmallWins(addGuestSmallWin(window.localStorage, text));
  }, []);

  const deleteSmallWin = useCallback((id: string) => {
    setSmallWins(deleteGuestSmallWin(window.localStorage, id));
  }, []);

  const panicWipeGuest = useCallback(() => {
    clearMindBridgeData(window.localStorage);
    document.documentElement.classList.remove("dark");
    window.dispatchEvent(new Event("mindbridge:theme-reset"));
    setGuestCheckIns([]);
    setGuestThreads([]);
    setGuestMemoryFacts([]);
    setSmallWins([]);
    setGuestConsent(null);
    setGuestPreferences({ language: "en", displayAlias: "" });
    setSafetyPlan(readGuestSafetyPlan(window.localStorage));
    setDemoModeState(false);
    setPaletteState("sage");
    setCalmMotionState(false);
    setChatStream(null);
    setStoredMedicalAi(null);
    medicalAiRequestedRef.current = "";
  }, []);

  const migrateGuestDataToAccount = useCallback<
    MindBridgeContextValue["migrateGuestDataToAccount"]
  >(
    async ({ includeCheckIns, includeThreads, includeMemory, clearLocalAfter }) => {
      if (!authUser) return;
      setIsSyncing(true);
      try {
        if (includeCheckIns && guestCheckIns.length > 0) {
          await supabase.from("mood_logs").upsert(
            guestCheckIns.map((item) => ({
              id: item.id,
              user_id: authUser.id,
              mood: item.mood,
              sleep_hours: item.sleepHours,
              trigger_note: encodeMoodNote(item.note, item.triggerTags),
              duration_note: item.durationNote ?? null,
              occurred_at: item.createdAt,
            })),
            { onConflict: "id" },
          );
        }

        if (includeMemory && guestMemoryFacts.length > 0) {
          await supabase.from("memory_facts").upsert(
            guestMemoryFacts.map((item) => ({
              id: item.id,
              user_id: authUser.id,
              fact: item.fact.slice(0, 500),
              created_at: item.createdAt,
            })),
            { onConflict: "id" },
          );
        }

        if (includeThreads && guestThreads.length > 0) {
          for (const thread of guestThreads) {
            await supabase.from("threads").upsert(
              {
                id: thread.id,
                user_id: authUser.id,
                title: thread.title.slice(0, 120),
                created_at: thread.createdAt,
                updated_at: thread.updatedAt,
              },
              { onConflict: "id" },
            );
            if (thread.messages.length > 0) {
              await supabase.from("messages").upsert(
                thread.messages.map((msg) => ({
                  id: msg.id,
                  thread_id: thread.id,
                  user_id: authUser.id,
                  role: msg.role,
                  content: msg.content.slice(0, 12000),
                  created_at: msg.createdAt,
                })),
                { onConflict: "id" },
              );
            }
          }
        }

        if (clearLocalAfter) {
          clearMindBridgeData(window.localStorage);
          hydrateGuestFromBrowser();
        } else {
          setMigrationDismissed(true);
        }

        await loadAccountRecords(authUser);
      } finally {
        setIsSyncing(false);
      }
    },
    [
      authUser,
      guestCheckIns,
      guestMemoryFacts,
      guestThreads,
      hydrateGuestFromBrowser,
      loadAccountRecords,
    ],
  );

  const dismissGuestMigrationPrompt = useCallback(() => {
    setMigrationDismissed(true);
  }, []);

  const refreshAccountData = useCallback(async () => {
    if (authUser) {
      await loadAccountRecords(authUser);
    }
  }, [authUser, loadAccountRecords]);

  const signOutAccount = useCallback(async () => {
    await supabase.auth.signOut();
    setAuthUser(null);
  }, []);

  const deleteAccountAndData = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!authUser) return { ok: false, error: "No active account session." };
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      if (accessToken) {
        const res = await fetch("/api/account/delete", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as { error?: string };
          return { ok: false, error: payload.error || "Could not delete account records." };
        }
      } else {
        const { error } = await supabase.from("profiles").delete().eq("user_id", authUser.id);
        if (error) return { ok: false, error: error.message };
      }

      await supabase.auth.signOut();
      setAuthUser(null);
      setCloudCheckIns([]);
      setCloudThreads([]);
      setCloudMemoryFacts([]);
      setCloudConsent(null);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "Could not delete account right now.",
      };
    }
  }, [authUser]);

  const baseMedicalHistory = useMemo(
    () =>
      extractMedicalHistoryFromChats(activeThreads, {
        checkIns: activeCheckIns,
        memoryFacts: activeMemoryFacts.map((item) => item.fact),
      }),
    [activeThreads, activeCheckIns, activeMemoryFacts],
  );

  const medicalHistory = useMemo(() => {
    if (
      !demoMode &&
      storedMedicalAi &&
      storedMedicalAi.fingerprint === baseMedicalHistory.sourceFingerprint
    ) {
      return mergeAiClinicalIntake(
        baseMedicalHistory,
        storedMedicalAi.patch as AiClinicalSynthesisPatch,
      );
    }
    return baseMedicalHistory;
  }, [baseMedicalHistory, demoMode, storedMedicalAi]);

  const refreshMedicalHistory = useCallback(
    async (force = false) => {
      if (demoMode || baseMedicalHistory.analyzedMessageCount === 0) return;
      const fp = baseMedicalHistory.sourceFingerprint;
      if (!force && storedMedicalAi?.fingerprint === fp) return;

      medicalAiRequestedRef.current = fp;
      setIsRefreshingMedicalHistory(true);
      try {
        const recent = activeCheckIns[0];
        const recentMoodSummary = recent
          ? `latest mood ${recent.mood}/5${recent.sleepHours !== null ? `, sleep ${recent.sleepHours}h` : ""}`
          : "";
        const res = await fetch("/api/medical-history", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ...(activePreferences.displayAlias.trim()
              ? { displayAlias: activePreferences.displayAlias.trim() }
              : {}),
            ...(recentMoodSummary ? { recentMoodSummary } : {}),
            threads: activeThreads.slice(0, 20).map((t) => ({
              id: t.id,
              title: t.title,
              updatedAt: t.updatedAt,
              messages: t.messages.slice(-40).map((m) => ({
                role: m.role,
                content: m.content,
                createdAt: m.createdAt,
              })),
            })),
          }),
        });
        if (!res.ok) return;
        const payload = (await res.json()) as {
          ok?: boolean;
          patch?: AiClinicalSynthesisPatch | null;
        };
        if (payload.ok && payload.patch) {
          const cache: StoredMedicalAiCache = {
            fingerprint: fp,
            patch: payload.patch as unknown as Record<string, unknown>,
          };
          saveStoredMedicalAiCache(window.localStorage, cache);
          setStoredMedicalAi(cache);
        }
      } catch {
        // Silent fallback to instant local clinical pattern extraction
      } finally {
        setIsRefreshingMedicalHistory(false);
      }
    },
    [
      activeCheckIns,
      activePreferences.displayAlias,
      activeThreads,
      baseMedicalHistory.analyzedMessageCount,
      baseMedicalHistory.sourceFingerprint,
      demoMode,
      storedMedicalAi?.fingerprint,
    ],
  );

  useEffect(() => {
    if (!isReady || demoMode || chatStream?.isStreaming) return;
    if (baseMedicalHistory.analyzedMessageCount === 0) return;
    // Wait until there is enough ongoing history to watch for patterns instead of concluding instantaneously.
    if (baseMedicalHistory.analyzedMessageCount < 3 && baseMedicalHistory.symptoms.length === 0) {
      return;
    }
    const fp = baseMedicalHistory.sourceFingerprint;
    if (storedMedicalAi?.fingerprint === fp || medicalAiRequestedRef.current === fp) {
      return;
    }
    const timer = window.setTimeout(() => {
      void refreshMedicalHistory(false);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [
    baseMedicalHistory.analyzedMessageCount,
    baseMedicalHistory.sourceFingerprint,
    baseMedicalHistory.symptoms.length,
    chatStream?.isStreaming,
    demoMode,
    isReady,
    refreshMedicalHistory,
    storedMedicalAi?.fingerprint,
  ]);

  const value = useMemo<MindBridgeContextValue>(
    () => ({
      isReady,
      isSyncing,
      authUser,
      demoMode,
      palette,
      calmMotion,
      checkIns: activeCheckIns,
      threads: activeThreads,
      memoryFacts: activeMemoryFacts,
      smallWins,
      consent: activeConsent,
      consentSatisfied,
      preferences: activePreferences,
      safetyPlan,
      pendingGuestMigration,
      chatStream,
      medicalHistory,
      isRefreshingMedicalHistory,
      refreshMedicalHistory,
      toggleDemoMode,
      setPalette,
      toggleCalmMotion,
      addSmallWin,
      deleteSmallWin,
      saveCheckIn,
      updateCheckIn,
      deleteCheckIn,
      createThread,
      updateThreadMeta,
      appendThreadMessages,
      sendMessageToThread,
      stopChatStream,
      dismissSuggestedFact,
      deleteThread,
      addMemoryFact,
      updateMemoryFact,
      deleteMemoryFact,
      saveConsent,
      savePreferences,
      saveSafetyPlan,
      panicWipeGuest,
      migrateGuestDataToAccount,
      dismissGuestMigrationPrompt,
      refreshAccountData,
      signOutAccount,
      deleteAccountAndData,
    }),
    [
      isReady,
      isSyncing,
      authUser,
      demoMode,
      palette,
      calmMotion,
      activeCheckIns,
      activeThreads,
      activeMemoryFacts,
      smallWins,
      activeConsent,
      consentSatisfied,
      activePreferences,
      safetyPlan,
      pendingGuestMigration,
      chatStream,
      medicalHistory,
      isRefreshingMedicalHistory,
      refreshMedicalHistory,
      toggleDemoMode,
      setPalette,
      toggleCalmMotion,
      addSmallWin,
      deleteSmallWin,
      saveCheckIn,
      updateCheckIn,
      deleteCheckIn,
      createThread,
      updateThreadMeta,
      appendThreadMessages,
      sendMessageToThread,
      stopChatStream,
      dismissSuggestedFact,
      deleteThread,
      addMemoryFact,
      updateMemoryFact,
      deleteMemoryFact,
      saveConsent,
      savePreferences,
      saveSafetyPlan,
      panicWipeGuest,
      migrateGuestDataToAccount,
      dismissGuestMigrationPrompt,
      refreshAccountData,
      signOutAccount,
      deleteAccountAndData,
    ],
  );

  return <MindBridgeContext.Provider value={value}>{children}</MindBridgeContext.Provider>;
}

export function useMindBridge(): MindBridgeContextValue {
  const ctx = useContext(MindBridgeContext);
  if (!ctx) {
    throw new Error("useMindBridge must be used inside MindBridgeProvider.");
  }
  return ctx;
}
