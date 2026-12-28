export type CompanionLanguage = "en" | "hinglish";
export type CalmingPalette = "sage" | "ocean" | "oat";

export interface SmallWin {
  id: string;
  text: string;
  createdAt: string;
}

export interface GuestCheckIn {
  id: string;
  mood: 1 | 2 | 3 | 4 | 5;
  sleepHours: number | null;
  note: string;
  triggerTags?: string[];
  durationNote?: string | null;
  createdAt: string;
}

export interface GuestData {
  checkIns: GuestCheckIn[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  suggestedFact?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  language: CompanionLanguage;
  includeMoodContext: boolean;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface MemoryFact {
  id: string;
  fact: string;
  createdAt: string;
}

export type AgeBracket = "under-13" | "13-17" | "18-plus";
export type GuardianVerificationMethod = "co-present" | "guardian-email" | "guardian-passcode";

export interface GuardianConsentRecord {
  ageBracket: AgeBracket;
  confirmedByGuardian: boolean;
  verificationMethod: GuardianVerificationMethod | "adult-self-check";
  guardianLabel?: string;
  policyVersion: string;
  consentedAt: string;
}

export interface TrustedContact {
  id: string;
  name: string;
  relation: string;
  contact: string;
}

export interface SafetyPlanData {
  trustedPeople: TrustedContact[];
  calmingSteps: string[];
  safePlaces: string[];
  updatedAt: string;
}

export interface GuestPreferences {
  language: CompanionLanguage;
  displayAlias: string;
}

export interface GuestStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly length: number;
  key(index: number): string | null;
}

export const GUEST_DATA_KEY = "mindbridge:guest-data:v1";
export const GUEST_THREADS_KEY = "mindbridge:threads:v1";
export const GUEST_MEMORY_KEY = "mindbridge:memory:v1";
export const GUEST_CONSENT_KEY = "mindbridge:consent:v1";
export const GUEST_SAFETY_PLAN_KEY = "mindbridge:safety-plan:v1";
export const GUEST_PREFS_KEY = "mindbridge:prefs:v1";
export const GUEST_DEMO_KEY = "mindbridge:demo:v1";
export const GUEST_PALETTE_KEY = "mindbridge:palette:v1";
export const GUEST_WINS_KEY = "mindbridge:wins:v1";
export const GUEST_CALM_MOTION_KEY = "mindbridge:calm-motion:v1";
export const GUEST_MEDICAL_AI_KEY = "mindbridge:medical-ai:v1";
export const MINDBRIDGE_STORAGE_PREFIX = "mindbridge:";
export const CURRENT_POLICY_VERSION = "2026-12-dpdp-v1";

const EMPTY_GUEST_DATA: GuestData = { checkIns: [] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGuestCheckIn(value: unknown): value is GuestCheckIn {
  if (!isRecord(value)) return false;

  const mood = value["mood"];
  const sleepHours = value["sleepHours"];
  const createdAt = value["createdAt"];
  const triggerTags = value["triggerTags"];
  const durationNote = value["durationNote"];

  const hasValidTags =
    triggerTags === undefined ||
    (Array.isArray(triggerTags) && triggerTags.every((tag) => typeof tag === "string"));
  const hasValidDuration =
    durationNote === undefined || durationNote === null || typeof durationNote === "string";

  return (
    typeof value["id"] === "string" &&
    value["id"].length > 0 &&
    typeof mood === "number" &&
    Number.isInteger(mood) &&
    mood >= 1 &&
    mood <= 5 &&
    (sleepHours === null ||
      (typeof sleepHours === "number" &&
        Number.isFinite(sleepHours) &&
        sleepHours >= 0 &&
        sleepHours <= 24)) &&
    typeof value["note"] === "string" &&
    typeof createdAt === "string" &&
    Number.isFinite(Date.parse(createdAt)) &&
    hasValidTags &&
    hasValidDuration
  );
}

export function readGuestData(storage: Pick<GuestStorage, "getItem">): GuestData {
  try {
    const stored = storage.getItem(GUEST_DATA_KEY);
    if (!stored) return { ...EMPTY_GUEST_DATA };

    const parsed: unknown = JSON.parse(stored);
    if (!isRecord(parsed) || !Array.isArray(parsed["checkIns"])) {
      return { ...EMPTY_GUEST_DATA };
    }

    return { checkIns: parsed["checkIns"].filter(isGuestCheckIn) };
  } catch {
    return { ...EMPTY_GUEST_DATA };
  }
}

export function saveGuestCheckIn(storage: GuestStorage, entry: GuestCheckIn): GuestData {
  const nextData = { checkIns: [entry, ...readGuestData(storage).checkIns] };
  storage.setItem(GUEST_DATA_KEY, JSON.stringify(nextData));
  return nextData;
}

export function updateGuestCheckIn(storage: GuestStorage, updated: GuestCheckIn): GuestData {
  const current = readGuestData(storage).checkIns;
  const nextData = {
    checkIns: current.map((item) => (item.id === updated.id ? updated : item)),
  };
  storage.setItem(GUEST_DATA_KEY, JSON.stringify(nextData));
  return nextData;
}

export function deleteGuestCheckIn(storage: GuestStorage, id: string): GuestData {
  const current = readGuestData(storage).checkIns;
  const nextData = {
    checkIns: current.filter((item) => item.id !== id),
  };
  storage.setItem(GUEST_DATA_KEY, JSON.stringify(nextData));
  return nextData;
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (!isRecord(value)) return false;
  const role = value["role"];
  const createdAt = value["createdAt"];
  return (
    typeof value["id"] === "string" &&
    value["id"].length > 0 &&
    (role === "user" || role === "assistant") &&
    typeof value["content"] === "string" &&
    typeof createdAt === "string" &&
    Number.isFinite(Date.parse(createdAt))
  );
}

function isChatThread(value: unknown): value is ChatThread {
  if (!isRecord(value)) return false;
  const language = value["language"];
  const createdAt = value["createdAt"];
  const updatedAt = value["updatedAt"];
  return (
    typeof value["id"] === "string" &&
    value["id"].length > 0 &&
    typeof value["title"] === "string" &&
    (language === "en" || language === "hinglish") &&
    typeof value["includeMoodContext"] === "boolean" &&
    typeof createdAt === "string" &&
    Number.isFinite(Date.parse(createdAt)) &&
    typeof updatedAt === "string" &&
    Number.isFinite(Date.parse(updatedAt)) &&
    Array.isArray(value["messages"])
  );
}

export function readGuestThreads(storage: Pick<GuestStorage, "getItem">): ChatThread[] {
  try {
    const raw = storage.getItem(GUEST_THREADS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !Array.isArray(parsed["threads"])) return [];
    return parsed["threads"]
      .filter(isChatThread)
      .map((thread) => ({
        ...thread,
        messages: thread.messages.filter(isChatMessage),
      }))
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  } catch {
    return [];
  }
}

export function writeGuestThreads(
  storage: Pick<GuestStorage, "setItem">,
  threads: ChatThread[],
): ChatThread[] {
  const sorted = [...threads].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  storage.setItem(GUEST_THREADS_KEY, JSON.stringify({ threads: sorted }));
  return sorted;
}

export function upsertGuestThread(storage: GuestStorage, thread: ChatThread): ChatThread[] {
  const existing = readGuestThreads(storage);
  const found = existing.some((item) => item.id === thread.id);
  const next = found
    ? existing.map((item) => (item.id === thread.id ? thread : item))
    : [thread, ...existing];
  return writeGuestThreads(storage, next);
}

export function deleteGuestThread(storage: GuestStorage, threadId: string): ChatThread[] {
  const next = readGuestThreads(storage).filter((item) => item.id !== threadId);
  return writeGuestThreads(storage, next);
}

function isMemoryFact(value: unknown): value is MemoryFact {
  if (!isRecord(value)) return false;
  return (
    typeof value["id"] === "string" &&
    value["id"].length > 0 &&
    typeof value["fact"] === "string" &&
    value["fact"].trim().length > 0 &&
    typeof value["createdAt"] === "string" &&
    Number.isFinite(Date.parse(value["createdAt"]))
  );
}

export function readGuestMemoryFacts(storage: Pick<GuestStorage, "getItem">): MemoryFact[] {
  try {
    const raw = storage.getItem(GUEST_MEMORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !Array.isArray(parsed["facts"])) return [];
    return parsed["facts"].filter(isMemoryFact);
  } catch {
    return [];
  }
}

export function writeGuestMemoryFacts(
  storage: Pick<GuestStorage, "setItem">,
  facts: MemoryFact[],
): MemoryFact[] {
  storage.setItem(GUEST_MEMORY_KEY, JSON.stringify({ facts }));
  return facts;
}

export function addGuestMemoryFact(storage: GuestStorage, factText: string): MemoryFact[] {
  const cleaned = factText.trim().slice(0, 500);
  if (!cleaned) return readGuestMemoryFacts(storage);
  const current = readGuestMemoryFacts(storage);
  const entry: MemoryFact = {
    id: crypto.randomUUID(),
    fact: cleaned,
    createdAt: new Date().toISOString(),
  };
  return writeGuestMemoryFacts(storage, [entry, ...current]);
}

export function updateGuestMemoryFact(
  storage: GuestStorage,
  id: string,
  factText: string,
): MemoryFact[] {
  const cleaned = factText.trim().slice(0, 500);
  if (!cleaned) return readGuestMemoryFacts(storage);
  const current = readGuestMemoryFacts(storage);
  return writeGuestMemoryFacts(
    storage,
    current.map((item) => (item.id === id ? { ...item, fact: cleaned } : item)),
  );
}

export function deleteGuestMemoryFact(storage: GuestStorage, id: string): MemoryFact[] {
  const next = readGuestMemoryFacts(storage).filter((item) => item.id !== id);
  return writeGuestMemoryFacts(storage, next);
}

export function readGuestConsent(
  storage: Pick<GuestStorage, "getItem">,
): GuardianConsentRecord | null {
  try {
    const raw = storage.getItem(GUEST_CONSENT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    const ageBracket = parsed["ageBracket"];
    const method = parsed["verificationMethod"];
    if (
      (ageBracket !== "under-13" && ageBracket !== "13-17" && ageBracket !== "18-plus") ||
      typeof parsed["confirmedByGuardian"] !== "boolean" ||
      (method !== "co-present" &&
        method !== "guardian-email" &&
        method !== "guardian-passcode" &&
        method !== "adult-self-check") ||
      typeof parsed["policyVersion"] !== "string" ||
      typeof parsed["consentedAt"] !== "string"
    ) {
      return null;
    }
    const base: GuardianConsentRecord = {
      ageBracket,
      confirmedByGuardian: parsed["confirmedByGuardian"],
      verificationMethod: method,
      policyVersion: parsed["policyVersion"],
      consentedAt: parsed["consentedAt"],
    };
    if (typeof parsed["guardianLabel"] === "string" && parsed["guardianLabel"].trim().length > 0) {
      base.guardianLabel = parsed["guardianLabel"];
    }
    return base;
  } catch {
    return null;
  }
}

export function saveGuestConsent(
  storage: Pick<GuestStorage, "setItem">,
  record: GuardianConsentRecord,
): GuardianConsentRecord {
  storage.setItem(GUEST_CONSENT_KEY, JSON.stringify(record));
  return record;
}

export function isConsentSatisfied(record: GuardianConsentRecord | null): boolean {
  if (!record) return false;
  if (record.ageBracket === "18-plus") return true;
  return record.confirmedByGuardian === true;
}

const DEFAULT_SAFETY_PLAN: SafetyPlanData = {
  trustedPeople: [],
  calmingSteps: [
    "Drink a glass of cool water slowly",
    "Step away from screens for 3 minutes and look outside",
    "Try 4-6 gentle breathing or name 5 things I can see",
  ],
  safePlaces: ["Quiet corner in my room", "Living room near family"],
  updatedAt: "",
};

export function readGuestSafetyPlan(storage: Pick<GuestStorage, "getItem">): SafetyPlanData {
  try {
    const raw = storage.getItem(GUEST_SAFETY_PLAN_KEY);
    if (!raw) return { ...DEFAULT_SAFETY_PLAN };
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { ...DEFAULT_SAFETY_PLAN };
    const trustedPeople = Array.isArray(parsed["trustedPeople"])
      ? parsed["trustedPeople"].filter(
          (item): item is TrustedContact =>
            isRecord(item) &&
            typeof item["id"] === "string" &&
            typeof item["name"] === "string" &&
            typeof item["relation"] === "string" &&
            typeof item["contact"] === "string",
        )
      : [];
    const calmingSteps = Array.isArray(parsed["calmingSteps"])
      ? parsed["calmingSteps"].filter((step): step is string => typeof step === "string")
      : DEFAULT_SAFETY_PLAN.calmingSteps;
    const safePlaces = Array.isArray(parsed["safePlaces"])
      ? parsed["safePlaces"].filter((place): place is string => typeof place === "string")
      : DEFAULT_SAFETY_PLAN.safePlaces;

    return {
      trustedPeople,
      calmingSteps,
      safePlaces,
      updatedAt: typeof parsed["updatedAt"] === "string" ? parsed["updatedAt"] : "",
    };
  } catch {
    return { ...DEFAULT_SAFETY_PLAN };
  }
}

export function saveGuestSafetyPlan(
  storage: Pick<GuestStorage, "setItem">,
  plan: SafetyPlanData,
): SafetyPlanData {
  const next = { ...plan, updatedAt: new Date().toISOString() };
  storage.setItem(GUEST_SAFETY_PLAN_KEY, JSON.stringify(next));
  return next;
}

export function readGuestPreferences(storage: Pick<GuestStorage, "getItem">): GuestPreferences {
  try {
    const raw = storage.getItem(GUEST_PREFS_KEY);
    if (!raw) return { language: "en", displayAlias: "" };
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { language: "en", displayAlias: "" };
    const lang = parsed["language"] === "hinglish" ? "hinglish" : "en";
    const alias =
      typeof parsed["displayAlias"] === "string" ? parsed["displayAlias"].slice(0, 40) : "";
    return { language: lang, displayAlias: alias };
  } catch {
    return { language: "en", displayAlias: "" };
  }
}

export function saveGuestPreferences(
  storage: Pick<GuestStorage, "setItem">,
  prefs: GuestPreferences,
): GuestPreferences {
  const next: GuestPreferences = {
    language: prefs.language === "hinglish" ? "hinglish" : "en",
    displayAlias: prefs.displayAlias.trim().slice(0, 40),
  };
  storage.setItem(GUEST_PREFS_KEY, JSON.stringify(next));
  return next;
}

export function readDemoMode(storage: Pick<GuestStorage, "getItem">): boolean {
  try {
    return storage.getItem(GUEST_DEMO_KEY) === "true";
  } catch {
    return false;
  }
}

export function setDemoMode(
  storage: Pick<GuestStorage, "setItem" | "removeItem">,
  enabled: boolean,
): void {
  if (enabled) {
    storage.setItem(GUEST_DEMO_KEY, "true");
  } else {
    storage.removeItem(GUEST_DEMO_KEY);
  }
}

export function readPalette(storage: Pick<GuestStorage, "getItem">): CalmingPalette {
  try {
    const val = storage.getItem(GUEST_PALETTE_KEY);
    if (val === "ocean" || val === "oat") return val;
    return "sage";
  } catch {
    return "sage";
  }
}

export function savePalette(
  storage: Pick<GuestStorage, "setItem">,
  palette: CalmingPalette,
): CalmingPalette {
  storage.setItem(GUEST_PALETTE_KEY, palette);
  return palette;
}

export function readCalmMotion(storage: Pick<GuestStorage, "getItem">): boolean {
  try {
    return storage.getItem(GUEST_CALM_MOTION_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveCalmMotion(
  storage: Pick<GuestStorage, "setItem" | "removeItem">,
  enabled: boolean,
): void {
  if (enabled) storage.setItem(GUEST_CALM_MOTION_KEY, "true");
  else storage.removeItem(GUEST_CALM_MOTION_KEY);
}

export function readGuestSmallWins(storage: Pick<GuestStorage, "getItem">): SmallWin[] {
  try {
    const raw = storage.getItem(GUEST_WINS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !Array.isArray(parsed["wins"])) return [];
    return parsed["wins"].filter(
      (item): item is SmallWin =>
        isRecord(item) &&
        typeof item["id"] === "string" &&
        item["id"].length > 0 &&
        typeof item["text"] === "string" &&
        item["text"].trim().length > 0 &&
        typeof item["createdAt"] === "string" &&
        Number.isFinite(Date.parse(item["createdAt"])),
    );
  } catch {
    return [];
  }
}

export function addGuestSmallWin(storage: GuestStorage, text: string): SmallWin[] {
  const cleaned = text.trim().slice(0, 220);
  if (!cleaned) return readGuestSmallWins(storage);
  const entry: SmallWin = {
    id: crypto.randomUUID(),
    text: cleaned,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...readGuestSmallWins(storage)].slice(0, 60);
  storage.setItem(GUEST_WINS_KEY, JSON.stringify({ wins: next }));
  return next;
}

export function deleteGuestSmallWin(storage: GuestStorage, id: string): SmallWin[] {
  const next = readGuestSmallWins(storage).filter((w) => w.id !== id);
  storage.setItem(GUEST_WINS_KEY, JSON.stringify({ wins: next }));
  return next;
}

export function clearMindBridgeData(storage: GuestStorage): number {
  let removed = 0;
  for (let index = storage.length - 1; index >= 0; index -= 1) {
    const key = storage.key(index);
    if (key?.startsWith(MINDBRIDGE_STORAGE_PREFIX)) {
      storage.removeItem(key);
      removed += 1;
    }
  }
  return removed;
}

export interface StoredMedicalAiCache {
  fingerprint: string;
  patch: Record<string, unknown>;
}

export function readStoredMedicalAiCache(
  storage: Pick<GuestStorage, "getItem">,
): StoredMedicalAiCache | null {
  try {
    const raw = storage.getItem(GUEST_MEDICAL_AI_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      typeof parsed["fingerprint"] !== "string" ||
      !isRecord(parsed["patch"])
    ) {
      return null;
    }
    return {
      fingerprint: parsed["fingerprint"],
      patch: parsed["patch"],
    };
  } catch {
    return null;
  }
}

export function saveStoredMedicalAiCache(
  storage: Pick<GuestStorage, "setItem">,
  cache: StoredMedicalAiCache,
): void {
  try {
    storage.setItem(GUEST_MEDICAL_AI_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage errors
  }
}
