import { describe, expect, it } from "vitest";

import type { ChatThread } from "@/lib/guest-data";
import {
  computeThreadsFingerprint,
  extractMedicalHistoryFromChats,
  mergeAiClinicalIntake,
} from "@/lib/medical-history";
import { generateMedicalHistoryPdfBytes } from "@/lib/pdf-report";

const SAMPLE_THREADS: ChatThread[] = [
  {
    id: "t-1",
    title: "After the bike accident",
    language: "en",
    includeMoodContext: true,
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:15:00.000Z",
    messages: [
      {
        id: "m-1",
        role: "user",
        content:
          "Since the road accident last month I keep getting flashbacks and nightmares every night, always on edge.",
        createdAt: "2026-12-20T10:01:00.000Z",
      },
      {
        id: "m-2",
        role: "assistant",
        content: "That sounds like a lot to carry after a scary crash.",
        createdAt: "2026-12-20T10:02:00.000Z",
      },
    ],
  },
  {
    id: "t-2",
    title: "Class focus & noise exhaustion",
    language: "en",
    includeMoodContext: true,
    createdAt: "2026-12-24T14:00:00.000Z",
    updatedAt: "2026-12-24T14:20:00.000Z",
    messages: [
      {
        id: "m-3",
        role: "user",
        content:
          "I couldn't sleep again (only 4 hrs), can't focus in class, mind wanders constantly, and loud noises in hallways trigger a complete shutdown.",
        createdAt: "2026-12-24T14:05:00.000Z",
      },
    ],
  },
];

describe("longitudinal Medical History extraction & PDF generation", () => {
  it("extracts symptoms, severities, traumatic events, and clinical screening targets across all chats", () => {
    const report = extractMedicalHistoryFromChats(SAMPLE_THREADS, {
      memoryFacts: ["Sensitive to sudden loud noises"],
    });

    expect(report.analyzedThreadCount).toBe(2);
    expect(report.analyzedMessageCount).toBe(2);
    expect(
      report.symptoms.some((s) => s.id === "trauma-hypervigilance" && s.severity === "Severe"),
    ).toBe(true);
    expect(report.symptoms.some((s) => s.id === "insomnia-sleep")).toBe(true);
    expect(report.symptoms.some((s) => s.id === "attention-executive")).toBe(true);
    expect(report.symptoms.some((s) => s.id === "sensory-social")).toBe(true);

    expect(report.eventsAndTriggers.some((e) => e.id === "event-trauma")).toBe(true);

    const titles = report.clinicalConsiderations.map((c) => c.title).join(" ");
    expect(titles).toContain("PTSD");
    expect(titles).toContain("Insomnia");
    expect(titles).toContain("ADHD");
    expect(titles).toContain("Autism-Spectrum");
  });

  it("changes source fingerprint automatically as new chats or messages are added", () => {
    const fp1 = computeThreadsFingerprint(SAMPLE_THREADS);
    const updatedThreads: ChatThread[] = [
      ...SAMPLE_THREADS,
      {
        id: "t-3",
        title: "Exam panic",
        language: "en",
        includeMoodContext: true,
        createdAt: "2026-12-26T08:00:00.000Z",
        updatedAt: "2026-12-26T08:10:00.000Z",
        messages: [
          {
            id: "m-4",
            role: "user",
            content: "My heart is racing non-stop before finals.",
            createdAt: "2026-12-26T08:01:00.000Z",
          },
        ],
      },
    ];
    const fp2 = computeThreadsFingerprint(updatedThreads);
    expect(fp2).not.toBe(fp1);

    const report2 = extractMedicalHistoryFromChats(updatedThreads);
    expect(report2.analyzedThreadCount).toBe(3);
    expect(report2.symptoms.some((s) => s.id === "panic-anxiety")).toBe(true);
  });

  it("merges AI clinical synthesis without losing deterministic chat evidence and exports valid PDF bytes", () => {
    const base = extractMedicalHistoryFromChats(SAMPLE_THREADS);
    const merged = mergeAiClinicalIntake(base, {
      chiefPresentation:
        "User describes post-accident hypervigilance, nightmares, severe sleep deficit, and sensory shutdowns across recent sessions.",
      behavioralChanges: ["Difficulty sustaining class attention after sleep loss"],
      clinicianTakeaways: [
        "Prioritize trauma-informed screening alongside sleep-wake stabilization",
      ],
    });

    expect(merged.synthesisSource).toBe("gemini-clinical-intake");
    expect(merged.chiefPresentation).toContain("post-accident hypervigilance");
    expect(merged.symptoms.length).toBeGreaterThanOrEqual(base.symptoms.length);

    const pdfBytes = generateMedicalHistoryPdfBytes({
      report: merged,
      displayAlias: "Samraat",
    });
    const text = new TextDecoder().decode(pdfBytes);
    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text).toContain("Longitudinal Medical & Symptom History");
    expect(text).toContain("Clinician Intake Notice");
    expect(text).toContain("%%EOF");
  });

  it("does not pathologize time, math calculations, or philosophical questions about existence/consciousness", () => {
    const casualThreads: ChatThread[] = [
      {
        id: "t-casual",
        title: "Random questions",
        language: "en",
        includeMoodContext: true,
        createdAt: "2026-12-28T09:00:00.000Z",
        updatedAt: "2026-12-28T09:05:00.000Z",
        messages: [
          {
            id: "c-1",
            role: "user",
            content: "What time is it right now? Also what is 47 * 89 + 123?",
            createdAt: "2026-12-28T09:01:00.000Z",
          },
          {
            id: "c-2",
            role: "user",
            content: "What is the reason for my existence and what is consciousness?",
            createdAt: "2026-12-28T09:02:00.000Z",
          },
        ],
      },
    ];

    const base = extractMedicalHistoryFromChats(casualThreads);
    expect(base.symptoms).toHaveLength(0);
    expect(base.clinicalConsiderations).toHaveLength(0);
    expect(base.monitoringStage).toBe("gathering-baseline");
    expect(base.alternativeExplanations.length).toBeGreaterThan(0);

    // Even if an AI patch returns over-pathologized jargon, mergeAiClinicalIntake filters it out.
    const merged = mergeAiClinicalIntake(base, {
      chiefPresentation: "User displayed temporal desynchronization and existential rumination.",
      additionalSymptoms: [
        { label: "Temporal desynchronization", severity: "Moderate", evidence: "Asked time" },
        { label: "Existential rumination", severity: "Moderate", evidence: "Asked consciousness" },
      ],
      additionalConsiderations: [
        {
          title: "Philosophical preoccupation screening",
          rationale: "Asked about meaning of life",
        },
      ],
    });
    expect(merged.symptoms).toHaveLength(0);
    expect(merged.clinicalConsiderations).toHaveLength(0);
    expect(merged.chiefPresentation.toLowerCase()).not.toContain("temporal desynchronization");
    expect(merged.chiefPresentation.toLowerCase()).not.toContain("existential rumination");
  });

  it("holds off on clinical screening conclusions for a single isolated mild mention", () => {
    const oneOff: ChatThread[] = [
      {
        id: "t-one",
        title: "Tired night",
        language: "en",
        includeMoodContext: true,
        createdAt: "2026-12-28T10:00:00.000Z",
        updatedAt: "2026-12-28T10:01:00.000Z",
        messages: [
          {
            id: "o-1",
            role: "user",
            content: "I didn't sleep well last night so I feel a bit tired today.",
            createdAt: "2026-12-28T10:00:00.000Z",
          },
        ],
      },
    ];

    const report = extractMedicalHistoryFromChats(oneOff);
    expect(report.monitoringStage).toBe("gathering-baseline");
    expect(report.clinicalConsiderations).toHaveLength(0);
    expect(report.alternativeExplanations.length).toBeGreaterThan(0);
  });

  it("auto-detects English, Romanized Hinglish, and Devanagari Hindi accurately", async () => {
    const { detectCompanionLanguage } = await import("@/lib/triage");
    expect(detectCompanionLanguage("What is the main reason man feels tired?")).toBe("en");
    expect(detectCompanionLanguage("Aaj dimag bahut noisy lag raha hai")).toBe("hinglish");
    expect(detectCompanionLanguage("bhai kya time hua hai")).toBe("hinglish");
    expect(detectCompanionLanguage("मुझे आज नींद नहीं आ रही")).toBe("hinglish");
    expect(detectCompanionLanguage("What is 23 + 45?")).toBe("en");
  });

  it("uses v2 fingerprint prefix to invalidate old over-pathologized AI cache", () => {
    expect(computeThreadsFingerprint(SAMPLE_THREADS).startsWith("v2:")).toBe(true);
  });
});
