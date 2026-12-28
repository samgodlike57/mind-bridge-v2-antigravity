import { describe, expect, it } from "vitest";

import { buildReflectiveFallbackReply, extractSuggestedMemoryFact } from "@/lib/companion-fallback";
import { getSyntheticDemoCheckIns, getSyntheticDemoThreads } from "@/lib/demo-data";
import { generateDoctorSummaryPdfBytes } from "@/lib/pdf-report";
import {
  assessTextSafety,
  summarizeCheckInPatterns,
  VERIFIED_INDIA_SUPPORT_CONTACTS,
} from "@/lib/triage";

describe("safety triage & crisis escalation", () => {
  it("flags explicit English self-harm signals as red crisis", () => {
    const res = assessTextSafety("I don't want to live anymore and I feel like hurting myself");
    expect(res.level).toBe("red");
    expect(res.crisisDetected).toBe(true);
    expect(res.guidance).toContain("does not contact anyone automatically");
  });

  it("flags Hinglish crisis phrasing as red crisis", () => {
    const res = assessTextSafety("mujhe jeene ka mann nahi hai, sab khatam lagta hai", "hinglish");
    expect(res.level).toBe("red");
    expect(res.crisisDetected).toBe(true);
  });

  it("flags heavy non-crisis stress as yellow without falsely claiming red crisis", () => {
    const res = assessTextSafety("I feel hopeless and haven't slept properly for days");
    expect(res.level).toBe("yellow");
    expect(res.crisisDetected).toBe(false);
  });

  it("includes verified India helplines and excludes conflicting KIRAN listing", () => {
    const names = VERIFIED_INDIA_SUPPORT_CONTACTS.map((c) => c.name);
    expect(names).toContain("Tele-MANAS");
    expect(names).toContain("CHILDLINE 1098");
    expect(names).toContain("Vandrevala Foundation");
    expect(names.some((n) => /kiran/i.test(n))).toBe(false);
  });
});

describe("non-diagnostic pattern insights & fallback companion", () => {
  it("summarizes synthetic demo check-ins without diagnostic labels", () => {
    const demo = getSyntheticDemoCheckIns();
    const summary = summarizeCheckInPatterns(demo);
    expect(summary.averageMood).toBeGreaterThan(2);
    expect(summary.averageSleep).toBeGreaterThan(5);
    expect(summary.topTriggers.length).toBeGreaterThan(0);
    expect(summary.psychiatristQuestions.length).toBeGreaterThan(0);
    expect(summary.observations.join(" ")).toContain("self-reported observation");
    expect(summary.observations.join(" ")).not.toMatch(
      /major depressive|bipolar|adhd|phq-9|gad-7|prescrib/i,
    );
  });

  it("produces empathetic Hinglish fallback reply and extracts optional memory suggestion", () => {
    const msg = "Board exams are next month and sleeping less than 5 hours makes me anxious.";
    const suggested = extractSuggestedMemoryFact(msg);
    expect(suggested).not.toBeNull();

    const reply = buildReflectiveFallbackReply({
      language: "hinglish",
      messages: [{ role: "user", content: msg }],
      memoryFacts: ["Prefers short steps"],
      recentMoodSummary: "mood 2/5, sleep 5h",
    });

    expect(reply.safety.level).toBe("green");
    expect(reply.reply.length).toBeGreaterThan(40);
  });

  it("provides isolated synthetic demo threads", () => {
    const threads = getSyntheticDemoThreads();
    expect(threads.length).toBeGreaterThan(0);
    expect(threads[0]?.title).toContain("[Sample]");
  });
});

describe("browser-generated doctor-ready PDF report", () => {
  it("generates a valid multi-object PDF binary with non-diagnostic framing and triggers", () => {
    const checkIns = getSyntheticDemoCheckIns();
    const bytes = generateDoctorSummaryPdfBytes({
      checkIns,
      memoryFacts: [
        { id: "m1", fact: "Exam prep starts early", createdAt: new Date().toISOString() },
      ],
      includeMemoryFacts: true,
      displayAlias: "Aarav",
      rangeLabel: "Last 30 days",
      isDemoData: true,
    });

    const text = new TextDecoder().decode(bytes);
    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text).toContain("Non-Diagnostic Notice");
    expect(text).toContain("SYNTHETIC DEMO DATA PREVIEW");
    expect(text).toContain("Questions to Bring to a Licensed Psychiatrist");
    expect(text).toContain("Exam prep starts early");
    expect(text).toContain("%%EOF");
    expect(bytes.byteLength).toBeGreaterThan(2000);
  });
});

describe("voice transcription output sanitization", () => {
  it("strips timestamp hallucinations and silence markers while keeping real speech", async () => {
    const { cleanTranscribedText } = await import("@/lib/ai-companion.server");
    expect(cleanTranscribedText("00:00")).toBe("");
    expect(cleanTranscribedText("00:00 - 00:04")).toBe("");
    expect(cleanTranscribedText("[NO_SPEECH]")).toBe("");
    expect(cleanTranscribedText("(silence)")).toBe("");
    expect(cleanTranscribedText('"Aaj exams ko lekar thoda stress hai."')).toBe(
      "Aaj exams ko lekar thoda stress hai.",
    );
  });
});

describe("warm personalized companion framing", () => {
  it("personalizes Turn 1 fallback replies warmly when userName is provided", () => {
    const enResult = buildReflectiveFallbackReply({
      language: "en",
      userName: "Samraat",
      messages: [{ role: "user", content: "I feel overwhelmed tonight" }],
      memoryFacts: [],
    });
    expect(enResult.reply).toContain("Samraat");

    const hiResult = buildReflectiveFallbackReply({
      language: "hinglish",
      userName: "Samraat",
      messages: [{ role: "user", content: "Neend nahi aa rahi" }],
      memoryFacts: [],
    });
    expect(hiResult.reply).toContain("Samraat");
  });

  it("weaves userName, empathy directives, and clinical boundaries into buildSystemPrompt", async () => {
    const { buildSystemPrompt } = await import("@/lib/ai-companion.server");
    const prompt = buildSystemPrompt(
      {
        language: "en",
        userName: "Samraat",
        messages: [{ role: "user", content: "I feel lonely before my school exhibition" }],
        memoryFacts: ["Prefers gentle calming reminders"],
        recentMoodSummary: "mood 2/5, sleep 5h",
      },
      assessTextSafety("I feel lonely before my school exhibition"),
    );

    expect(prompt).toContain('"Samraat"');
    expect(prompt).toContain("GROUNDED THERAPIST-FRIEND VOICE");
    expect(prompt).toContain("my heart breaks");
    expect(prompt).toContain("Tele-MANAS 14416");
    expect(prompt).toContain("NEVER diagnose");
  });
});
