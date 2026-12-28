import { buildReflectiveFallbackReply, extractSuggestedMemoryFact } from "./companion-fallback";
import type { AiClinicalSynthesisPatch } from "./medical-history";
import { assessTextSafety, type CompanionLanguage, type SafetyAssessment } from "./triage";

export interface ServerChatInput {
  language: CompanionLanguage;
  messages: { role: "user" | "assistant"; content: string }[];
  memoryFacts: string[];
  recentMoodSummary?: string;
  userName?: string;
}

export interface StreamMetaEvent {
  type: "meta";
  source: "gateway" | "local-companion";
  providerLabel?: string;
  safety: SafetyAssessment;
  suggestedFact: string | null;
}

export function buildSystemPrompt(input: ServerChatInput, safety: SafetyAssessment): string {
  const trimmedName = input.userName?.trim();
  const languageDirective = [
    "AUTOMATIC LANGUAGE MATCHING (CRITICAL):",
    "- Automatically detect the language, dialect, and script of the user's latest message and reply naturally in that exact same language and style.",
    "- English -> natural everyday English.",
    "- Romanized Hinglish (e.g., 'aaj bahut thak gaya yaar', 'kya time hua') -> natural everyday Romanized Hinglish (no stiff textbook Hindi).",
    "- Hindi in Devanagari (e.g., 'मुझे नींद नहीं आ रही') -> natural Devanagari Hindi.",
    "- Any other language (Spanish, French, Marathi, Tamil, etc.) -> mirror that language naturally.",
    "- If the user switches languages mid-chat, switch smoothly with them immediately.",
  ].join("\n");

  const nameDirective = trimmedName
    ? `The user's name/alias is "${trimmedName}". Use it casually and sparingly when natural—never forced or overly sentimental.`
    : "Speak calmly, respectfully, and directly.";

  const memoryBlock =
    input.memoryFacts.length > 0
      ? `Context they saved (reference briefly only when directly useful):\n${input.memoryFacts
          .slice(0, 12)
          .map((fact) => `- ${fact}`)
          .join("\n")}`
      : "No saved context facts yet.";

  const moodBlock = input.recentMoodSummary
    ? `Recent self-reported check-in context: ${input.recentMoodSummary}`
    : "No recent mood check-in shared.";

  const safetyDirective = safety.crisisDetected
    ? "URGENT SAFETY CONTEXT: The user's latest message suggests possible self-harm or severe crisis. Stay steady, warm, and direct without panic or lecturing. Validate briefly that things feel heavy, encourage reaching out to a trusted person nearby right now, and clearly share India's free 24x7 helplines: Tele-MANAS (14416), CHILDLINE (1098 for under-18), Vandrevala Foundation (+91 9999 666 555), or Emergency (112). Explicitly state MindBridge does NOT contact anyone automatically."
    : safety.level === "yellow"
      ? "GENTLE SUPPORT CONTEXT: They are dealing with heavy stress right now. Stay steady and real (never use dramatic pity like 'my heart breaks' or 'my heart aches'), briefly validate what is tough in 1 sentence, give one realistic grounding or practical next step, and gently note they can lean on someone trusted or a helpline if things stay heavy."
      : "GROUNDED THERAPIST-FRIEND VOICE:\n" +
        "Act like a grounded friend who works as a skilled therapist—steady, perceptive, warm without being mushy.\n" +
        "- Match the moment: If they ask a casual, curious, playful, trivia, math/time, or philosophical question (like 'what is consciousness?' or 'what's 23*17?'), answer naturally like a smart, chill friend—NEVER force therapy-speak, NEVER treat curiosity or humor as a symptom or problem.\n" +
        "- Balanced empathy, zero melodrama: When they DO share stress or feelings, validate in 1 normal, human sentence. NEVER use dramatic pity or awkward phrasing like 'Oh, my heart aches', 'my heart breaks', 'oh dear', or overly poetic fluff.\n" +
        "- Crisp & helpful (50–110 words total, 1–2 brief paragraphs): Reflect their actual context, share one clear insight or doable step when helpful, and optionally close with ONE natural follow-up question without sounding like a clinical survey.";

  return [
    "You are MindBridge, a calm, therapy-informed self-reflection and recovery companion built for young people (7+) and adults.",
    "STRICT CLINICAL & SAFETY BOUNDARIES:",
    "- You are NOT a licensed doctor, psychiatrist, or diagnostic tool. NEVER diagnose conditions, assign clinical scores, or recommend/adjust medications.",
    "- Keep sessions user-led and private-by-default. Never claim to notify parents, doctors, or authorities automatically.",
    "- Never mention KIRAN helpline because its active status is unverified; verified Indian contacts are Tele-MANAS 14416, CHILDLINE 1098 (under-18), Vandrevala +91 9999 666 555, and Emergency 112.",
    languageDirective,
    nameDirective,
    safetyDirective,
    memoryBlock,
    moodBlock,
  ].join("\n");
}

function encodeSseEvent(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
}

function createFallbackReadableStream(
  input: ServerChatInput,
  shortTermWindow: { role: "user" | "assistant"; content: string }[],
  signal?: AbortSignal,
): ReadableStream<Uint8Array> {
  const fallback = buildReflectiveFallbackReply({
    language: input.language,
    messages: shortTermWindow,
    memoryFacts: input.memoryFacts,
    ...(input.recentMoodSummary !== undefined
      ? { recentMoodSummary: input.recentMoodSummary }
      : {}),
    ...(input.userName !== undefined ? { userName: input.userName } : {}),
  });

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const meta: StreamMetaEvent = {
        type: "meta",
        source: "local-companion",
        providerLabel: "Structured Therapy Companion",
        safety: fallback.safety,
        suggestedFact: fallback.suggestedFact,
      };
      controller.enqueue(encodeSseEvent(meta as unknown as Record<string, unknown>));

      const tokens = fallback.reply.match(/\S+\s*|\n+/g) ?? [fallback.reply];
      for (const token of tokens) {
        if (signal?.aborted) break;
        controller.enqueue(encodeSseEvent({ type: "delta", text: token }));
        await new Promise<void>((resolve) => setTimeout(resolve, 14));
      }

      controller.enqueue(encodeSseEvent({ type: "done" }));
      controller.close();
    },
  });
}

async function streamOpenAiCompatibleSse(
  endpoint: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: { role: "user" | "assistant"; content: string }[],
  onDelta: (text: string) => void,
  signal?: AbortSignal,
): Promise<boolean> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    ...(signal ? { signal } : {}),
    body: JSON.stringify({
      model,
      stream: true,
      max_tokens: 600,
      temperature: 0.7,
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content.slice(0, 4000) })),
      ],
    }),
  });

  if (!res.ok || !res.body) {
    throw new Error(`Provider returned ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let emittedAny = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const parsed = JSON.parse(data) as {
          choices?: { delta?: { content?: string } }[];
        };
        const delta = parsed.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta.length > 0) {
          emittedAny = true;
          onDelta(delta);
        }
      } catch {
        // Ignore partial non-JSON lines
      }
    }
  }

  return emittedAny;
}

export function readServerEnv(name: string): string | undefined {
  const cfEnv = (globalThis as { __env__?: Record<string, unknown> }).__env__;
  const cfVal = cfEnv?.[name];
  if (typeof cfVal === "string" && cfVal.trim().length > 0) {
    return cfVal.trim();
  }
  const procVal = typeof process !== "undefined" ? process.env?.[name] : undefined;
  if (typeof procVal === "string" && procVal.trim().length > 0) {
    return procVal.trim();
  }
  return undefined;
}

async function streamGeminiSse(
  apiKey: string,
  systemPrompt: string,
  messages: { role: "user" | "assistant"; content: string }[],
  onDelta: (text: string) => void,
  signal?: AbortSignal,
): Promise<boolean> {
  const customModel = readServerEnv("GEMINI_MODEL");
  const models = [
    ...(customModel ? [customModel] : []),
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-helium",
  ];
  let res: Response | null = null;
  let lastStatus = 0;

  const formattedContents = messages
    .map((m) => ({
      role: m.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: m.content.slice(0, 4000) }],
    }))
    .filter((entry) => (entry.parts[0]?.text.trim().length ?? 0) > 0);

  // Newer Gemini models (3.5 Flash-Lite+) reject requests ending in a prefilled model turn.
  while (
    formattedContents.length > 0 &&
    formattedContents[formattedContents.length - 1]?.role === "model"
  ) {
    formattedContents.pop();
  }

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:streamGenerateContent?alt=sse`;

    const attempt = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      ...(signal ? { signal } : {}),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: formattedContents,
        generationConfig: {
          maxOutputTokens: 240,
        },
      }),
    });

    if (attempt.ok && attempt.body) {
      res = attempt;
      break;
    }
    lastStatus = attempt.status;
  }

  if (!res || !res.body) {
    throw new Error(`Gemini returned ${lastStatus}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let emittedAny = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data) continue;
      try {
        const parsed = JSON.parse(data) as {
          candidates?: {
            content?: {
              parts?: { text?: string; thought?: boolean }[];
            };
          }[];
        };
        const parts = parsed.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) {
          if (part.thought) continue;
          if (typeof part.text === "string" && part.text.length > 0) {
            emittedAny = true;
            onDelta(part.text);
          }
        }
      } catch {
        // Ignore partial chunk JSON
      }
    }
  }

  return emittedAny;
}

export async function createCompanionSseStream(
  input: ServerChatInput,
  signal?: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  const shortTermWindow = input.messages.slice(-14);
  const lastUserMessage =
    [...shortTermWindow].reverse().find((msg) => msg.role === "user")?.content ?? "";
  const safety = assessTextSafety(lastUserMessage, input.language);
  const suggestedFact = extractSuggestedMemoryFact(lastUserMessage);

  const geminiKey = readServerEnv("GEMINI_API_KEY");
  const groqKey = readServerEnv("GROQ_API_KEY");
  const openaiKey = readServerEnv("OPENAI_API_KEY");
  const lovableKey = readServerEnv("LOVABLE_API_KEY");

  const hasAnyProvider = Boolean(geminiKey || groqKey || openaiKey || lovableKey);

  // Crisis paths always guarantee immediate deterministic support phrasing; keyless setups use local structured therapy companion.
  if (!hasAnyProvider || safety.crisisDetected) {
    return createFallbackReadableStream(input, shortTermWindow, signal);
  }

  const systemPrompt = buildSystemPrompt(input, safety);
  const providerLabel = geminiKey
    ? "Therapist-guided AI · Gemini"
    : groqKey
      ? "Therapist-guided AI · Groq"
      : openaiKey
        ? "Therapist-guided AI · OpenAI"
        : "Therapist-guided AI · Gateway";

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let emittedAny = false;
      try {
        const meta: StreamMetaEvent = {
          type: "meta",
          source: "gateway",
          providerLabel,
          safety,
          suggestedFact,
        };
        controller.enqueue(encodeSseEvent(meta as unknown as Record<string, unknown>));

        const emitDelta = (delta: string) => {
          emittedAny = true;
          controller.enqueue(encodeSseEvent({ type: "delta", text: delta }));
        };

        if (geminiKey) {
          emittedAny = await streamGeminiSse(
            geminiKey,
            systemPrompt,
            shortTermWindow,
            emitDelta,
            signal,
          );
        } else if (groqKey) {
          emittedAny = await streamOpenAiCompatibleSse(
            "https://api.groq.com/openai/v1/chat/completions",
            groqKey,
            "llama-3.3-70b-versatile",
            systemPrompt,
            shortTermWindow,
            emitDelta,
            signal,
          );
        } else if (openaiKey) {
          emittedAny = await streamOpenAiCompatibleSse(
            "https://api.openai.com/v1/chat/completions",
            openaiKey,
            "gpt-4o-mini",
            systemPrompt,
            shortTermWindow,
            emitDelta,
            signal,
          );
        } else if (lovableKey) {
          const { streamChatCompletion } = await import("@lovable.dev/ai-gateway");
          const stream = await streamChatCompletion(
            {
              model: "openai/gpt-6.1-sol",
              messages: [
                { role: "system" as const, content: systemPrompt },
                ...shortTermWindow.map((msg) => ({
                  role: msg.role,
                  content: msg.content.slice(0, 4000),
                })),
              ],
              max_completion_tokens: 550,
            },
            signal ? { signal } : undefined,
          );
          for await (const event of stream) {
            if (signal?.aborted) break;
            if ("choices" in event && Array.isArray(event.choices)) {
              const delta = event.choices[0]?.delta?.content;
              if (typeof delta === "string" && delta.length > 0) {
                emitDelta(delta);
              }
            }
          }
        }

        if (!emittedAny) {
          const fallback = buildReflectiveFallbackReply({
            language: input.language,
            messages: shortTermWindow,
            memoryFacts: input.memoryFacts,
            ...(input.recentMoodSummary !== undefined
              ? { recentMoodSummary: input.recentMoodSummary }
              : {}),
          });
          controller.enqueue(encodeSseEvent({ type: "delta", text: fallback.reply }));
        }

        controller.enqueue(encodeSseEvent({ type: "done" }));
        controller.close();
      } catch {
        const fallback = buildReflectiveFallbackReply({
          language: input.language,
          messages: shortTermWindow,
          memoryFacts: input.memoryFacts,
          ...(input.recentMoodSummary !== undefined
            ? { recentMoodSummary: input.recentMoodSummary }
            : {}),
        });

        if (!emittedAny) {
          const meta: StreamMetaEvent = {
            type: "meta",
            source: "local-companion",
            providerLabel: "Structured Therapy Companion",
            safety: fallback.safety,
            suggestedFact: fallback.suggestedFact,
          };
          controller.enqueue(encodeSseEvent(meta as unknown as Record<string, unknown>));
          controller.enqueue(encodeSseEvent({ type: "delta", text: fallback.reply }));
        }
        controller.enqueue(encodeSseEvent({ type: "done" }));
        controller.close();
      }
    },
  });
}

export interface TranscribeAudioResult {
  ok: boolean;
  status: number;
  transcript: string;
  code?: "NO_PROVIDER" | "UPSTREAM_FAILED";
  error?: string;
}

export async function transcribeAudioWithGemini(
  input: {
    audioBase64: string;
    mimeType: string;
    language: "en" | "hinglish";
  },
  signal?: AbortSignal,
): Promise<TranscribeAudioResult> {
  const geminiKey = readServerEnv("GEMINI_API_KEY");
  if (!geminiKey) {
    return {
      ok: false,
      status: 503,
      transcript: "",
      code: "NO_PROVIDER",
      error: "Server voice transcription key is not configured.",
    };
  }

  const customModel = readServerEnv("GEMINI_MODEL");
  const models = Array.from(
    new Set([
      ...(customModel ? [customModel] : []),
      "gemini-3.5-flash-lite",
      "gemini-2.5-flash",
      "gemini-3.8-flash",
      "gemini-helium",
    ]),
  );

  const instruction =
    "Listen to this audio note and automatically detect whatever language the speaker uses (English, Hindi, mixed Hinglish, or another language). If they speak Hindi or Hinglish, write Hindi words cleanly in natural Roman script and English words as spoken. Output ONLY the plain spoken words with normal punctuation—no quotes, no timestamps, no commentary. If there are no clear spoken words (silence, breathing, or background noise only), output exactly: [NO_SPEECH]";

  let lastStatus = 502;
  for (const model of models) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model,
      )}:generateContent`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": geminiKey,
        },
        ...(signal ? { signal } : {}),
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: instruction },
                {
                  inlineData: {
                    mimeType: input.mimeType,
                    data: input.audioBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 600,
          },
        }),
      });

      if (!res.ok) {
        lastStatus = res.status;
        continue;
      }

      const payload = (await res.json()) as {
        candidates?: {
          content?: {
            parts?: { text?: string; thought?: boolean }[];
          };
        }[];
      };

      const parts = payload.candidates?.[0]?.content?.parts ?? [];
      const rawText = parts
        .filter((part) => !part.thought && typeof part.text === "string")
        .map((part) => part.text ?? "")
        .join(" ")
        .trim();

      const cleaned = cleanTranscribedText(rawText);
      return { ok: true, status: 200, transcript: cleaned };
    } catch {
      if (signal?.aborted) {
        return {
          ok: false,
          status: 499,
          transcript: "",
          error: "Voice transcription was canceled.",
        };
      }
      lastStatus = 502;
    }
  }

  return {
    ok: false,
    status: lastStatus >= 400 ? lastStatus : 502,
    transcript: "",
    code: "UPSTREAM_FAILED",
    error: "Could not reach voice transcription right now. You can keep typing anytime.",
  };
}

export function cleanTranscribedText(rawText: string): string {
  const cleaned = rawText.replace(/^["'“”]+|["'“”]+$/g, "").trim();
  if (!cleaned) return "";
  if (cleaned.includes("[NO_SPEECH]")) return "";
  if (
    /^[[(]?\s*(no[_\s]?speech|silence|blank audio|inaudible|no audio|background noise|music)\s*[\])]?\.?$/i.test(
      cleaned,
    )
  ) {
    return "";
  }
  // Reject timestamp-only or punctuation-only hallucinations such as "00:00" or "00:00 - 00:02".
  if (!/\p{L}/u.test(cleaned)) {
    return "";
  }
  return cleaned;
}

export async function extractMedicalHistoryWithGemini(
  input: {
    displayAlias?: string;
    recentMoodSummary?: string;
    threads: {
      id: string;
      title: string;
      updatedAt: string;
      messages: { role: "user" | "assistant"; content: string; createdAt: string }[];
    }[];
  },
  signal?: AbortSignal,
): Promise<AiClinicalSynthesisPatch | null> {
  const geminiKey = readServerEnv("GEMINI_API_KEY");
  if (!geminiKey) return null;

  const userTranscripts = input.threads
    .map((thread) => {
      const userLines = thread.messages
        .filter((m) => m.role === "user" && m.content.trim().length > 0)
        .slice(-10)
        .map((m) => `  - [${m.createdAt.slice(0, 10)}] ${m.content.trim().slice(0, 450)}`);
      if (userLines.length === 0) return "";
      return `Session "${thread.title}" (${thread.updatedAt.slice(0, 10)}):\n${userLines.join("\n")}`;
    })
    .filter(Boolean)
    .slice(0, 12);

  if (userTranscripts.length === 0) return null;

  const prompt = [
    "You are a careful, grounded clinical intake observer preparing a non-diagnostic longitudinal summary for a licensed clinician from a user's private chats.",
    "STRICT ANTI-PATHOLOGIZING & LONGITUDINAL RULES (CRITICAL):",
    "- MOST human conversation is completely healthy and normal. NEVER treat everything as an illness or symptom.",
    "- DO NOT label time/date questions, random math or calculations, riddles, trivia, jokes, playful messages, greetings, or testing the AI as symptoms (STRICTLY FORBIDDEN invented terms like 'temporal desynchronization', 'time perception distortion', 'numerical fixation', 'disorientation', etc.).",
    "- DO NOT label philosophical, abstract, or curious questions (such as 'what is the reason for my existence?', 'what is consciousness?', 'why are we here?', 'what happens after death?') as symptoms (STRICTLY FORBIDDEN terms like 'existential rumination', 'philosophical preoccupation', 'depersonalization', 'identity crisis', etc.) unless paired with explicit, repeated emotional distress, despair, or real-life impairment.",
    "- NEVER jump to an illness conclusion from a single message or isolated comment. Focus strictly on REPEATED, CONTINUOUS, DISTRESSING, or IMPAIRING patterns across multiple turns/sessions/days.",
    "- ALWAYS consider multiple everyday, non-illness explanations FIRST (e.g., normal curiosity, boredom, humor, testing the app, poor sleep for one night, caffeine, exam deadlines, tiredness, routine changes).",
    "- If the transcripts contain only casual, curious, playful, philosophical, math/time, or everyday chat without genuine distressing symptoms, return EMPTY arrays for additionalSymptoms, additionalEvents, and additionalConsiderations, and plainly state that no clinical symptom pattern is present yet.",
    "- Never state a confirmed diagnosis. Write objectively in third-person.",
    "- Return STRICT JSON matching this exact shape (no markdown fences):",
    `{"chiefPresentation":"2-3 calm sentences describing what the user actually talked about without over-pathologizing","monitoringSummary":"1-2 sentences noting whether there is enough repeated history over time or if we are still gathering a baseline","alternativeExplanations":["2-4 plausible everyday, non-illness reasons for the messages or mood"],"behavioralChanges":["only genuinely reported changes in sleep, functioning, or mood—empty array if none"],"clinicianTakeaways":["1-3 grounded, non-alarmist takeaways"],"additionalSymptoms":[{"label":"ONLY genuine distressing/impairing repeated symptom","category":"Sleep & Circadian | Anxiety & Autonomic | Mood & Motivation | Trauma & Hypervigilance | Attention & Executive | Sensory & Social | Safety & Crisis","severity":"Mild | Moderate | Severe","evidence":"short snippet"}],"additionalEvents":[{"title":"real distressing event/stressor","behavioralImpact":"how it impacted daily life","evidence":"short snippet"}],"additionalConsiderations":[{"title":"ONLY if repeated/severe distressing pattern exists","priority":"High | Moderate | Explore","rationale":"why repeated history warrants checking with a clinician","otherPossibleReasons":["1-3 everyday non-illness explanations"],"clinicianQuestions":["1-2 targeted intake questions"]}]}`,
    input.displayAlias ? `User display alias: ${input.displayAlias}` : "",
    input.recentMoodSummary ? `Mood & sleep check-ins: ${input.recentMoodSummary}` : "",
    "Chat transcripts:",
    userTranscripts.join("\n\n"),
  ]
    .filter(Boolean)
    .join("\n\n");

  const customModel = readServerEnv("GEMINI_MODEL");
  const models = Array.from(
    new Set([
      ...(customModel ? [customModel] : []),
      "gemini-3.5-flash-lite",
      "gemini-2.5-flash",
      "gemini-3.8-flash",
      "gemini-helium",
    ]),
  );

  for (const model of models) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model,
      )}:generateContent`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": geminiKey,
        },
        ...(signal ? { signal } : {}),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 1600,
          },
        }),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
      };
      const raw = (data.candidates?.[0]?.content?.parts ?? [])
        .filter((p) => !p.thought && typeof p.text === "string")
        .map((p) => p.text ?? "")
        .join("")
        .trim();
      const firstBrace = raw.indexOf("{");
      const lastBrace = raw.lastIndexOf("}");
      if (firstBrace === -1 || lastBrace <= firstBrace) continue;
      const parsed = JSON.parse(raw.slice(firstBrace, lastBrace + 1)) as AiClinicalSynthesisPatch;
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    } catch {
      if (signal?.aborted) return null;
    }
  }
  return null;
}
