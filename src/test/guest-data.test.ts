import { describe, expect, it } from "vitest";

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
  readGuestConsent,
  readGuestData,
  readGuestMemoryFacts,
  readGuestSafetyPlan,
  readGuestSmallWins,
  readGuestThreads,
  readPalette,
  saveCalmMotion,
  saveGuestCheckIn,
  saveGuestConsent,
  saveGuestSafetyPlan,
  savePalette,
  updateGuestCheckIn,
  updateGuestMemoryFact,
  upsertGuestThread,
  type GuestStorage,
} from "@/lib/guest-data";

function createMemoryStorage(): GuestStorage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    },
    key(index) {
      return [...values.keys()][index] ?? null;
    },
  };
}

const entry = {
  id: "checkin-1",
  mood: 4 as const,
  sleepHours: 7.5,
  note: "A quiet walk helped.",
  triggerTags: ["Rest / Outdoors"],
  durationNote: "Just today",
  createdAt: "2026-12-20T07:00:00.000Z",
};

describe("browser-only guest check-ins & storage", () => {
  it("keeps a saved check-in available and supports edit/delete", () => {
    const storage = createMemoryStorage();

    saveGuestCheckIn(storage, entry);
    expect(readGuestData(storage).checkIns).toEqual([entry]);

    updateGuestCheckIn(storage, { ...entry, mood: 5, note: "Updated reflection" });
    expect(readGuestData(storage).checkIns[0]?.mood).toBe(5);
    expect(readGuestData(storage).checkIns[0]?.note).toBe("Updated reflection");

    deleteGuestCheckIn(storage, entry.id);
    expect(readGuestData(storage).checkIns).toEqual([]);
  });

  it("persists separate conversation threads and memory facts cleanly", () => {
    const storage = createMemoryStorage();
    upsertGuestThread(storage, {
      id: "thread-abc",
      title: "Evening check-in",
      language: "hinglish",
      includeMoodContext: true,
      createdAt: "2026-12-20T08:00:00.000Z",
      updatedAt: "2026-12-20T08:05:00.000Z",
      messages: [
        {
          id: "m1",
          role: "user",
          content: "Aaj thoda tired feel ho raha hai",
          createdAt: "2026-12-20T08:00:00.000Z",
        },
      ],
    });

    expect(readGuestThreads(storage)).toHaveLength(1);
    expect(readGuestThreads(storage)[0]?.messages[0]?.content).toContain("tired");

    const facts = addGuestMemoryFact(storage, "Prefers gentle 4-6 breathing");
    expect(facts).toHaveLength(1);
    updateGuestMemoryFact(storage, facts[0]!.id, "Prefers visual grounding");
    expect(readGuestMemoryFacts(storage)[0]?.fact).toBe("Prefers visual grounding");

    deleteGuestMemoryFact(storage, facts[0]!.id);
    expect(readGuestMemoryFacts(storage)).toEqual([]);

    deleteGuestThread(storage, "thread-abc");
    expect(readGuestThreads(storage)).toEqual([]);
  });

  it("persists calming palettes, low-stim mode, and Small Wins Jar", () => {
    const storage = createMemoryStorage();
    expect(readPalette(storage)).toBe("sage");
    savePalette(storage, "ocean");
    expect(readPalette(storage)).toBe("ocean");

    expect(readCalmMotion(storage)).toBe(false);
    saveCalmMotion(storage, true);
    expect(readCalmMotion(storage)).toBe(true);

    const wins = addGuestSmallWin(storage, "Finished one difficult assignment");
    expect(wins).toHaveLength(1);
    deleteGuestSmallWin(storage, wins[0]!.id);
    expect(readGuestSmallWins(storage)).toEqual([]);
  });

  it("stores guardian consent separately from journal entries and safety plan", () => {
    const storage = createMemoryStorage();
    expect(isConsentSatisfied(readGuestConsent(storage))).toBe(false);

    saveGuestConsent(storage, {
      ageBracket: "13-17",
      confirmedByGuardian: true,
      verificationMethod: "co-present",
      guardianLabel: "Mother",
      policyVersion: CURRENT_POLICY_VERSION,
      consentedAt: "2026-12-20T09:00:00.000Z",
    });

    expect(isConsentSatisfied(readGuestConsent(storage))).toBe(true);
    expect(readGuestData(storage).checkIns).toEqual([]);

    saveGuestSafetyPlan(storage, {
      trustedPeople: [{ id: "p1", name: "Didi", relation: "Sister", contact: "98xxxxxx" }],
      calmingSteps: ["Drink water"],
      safePlaces: ["Balcony"],
      updatedAt: "",
    });
    expect(readGuestSafetyPlan(storage).trustedPeople).toHaveLength(1);
  });

  it("clears MindBridge data without removing other browser data", () => {
    const storage = createMemoryStorage();
    storage.setItem("mindbridge:guest-data:v1", JSON.stringify({ checkIns: [entry] }));
    storage.setItem("mindbridge:theme:v1", "dark");
    storage.setItem("mindbridge:palette:v1", "ocean");
    storage.setItem("mindbridge:consent:v1", JSON.stringify({ ageBracket: "18-plus" }));
    storage.setItem("another-app:setting", "keep");

    const removed = clearMindBridgeData(storage);

    expect(removed).toBe(4);
    expect(readGuestData(storage).checkIns).toEqual([]);
    expect(readGuestConsent(storage)).toBeNull();
    expect(readPalette(storage)).toBe("sage");
    expect(storage.getItem("another-app:setting")).toBe("keep");
  });
});
