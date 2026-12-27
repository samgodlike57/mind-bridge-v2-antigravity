import { buildReflectiveFallbackReply, extractSuggestedMemoryFact } from "./companion-fallback";
import { assessTextSafety, type CompanionLanguage, type SafetyAssessment } from "./triage";

export interface ServerChatInput {
  language: CompanionLanguage;
  messages: { role: "user" | "assistant"; content: string }[];
  memoryFacts: string[];
  recentMoodSummary?: string;
}

export interface StreamMetaEvent {
  type: "meta";
  source: "gateway" | "local-companion";
  providerLabel?: string;
  safety: SafetyAssessment;
  suggestedFact: string | null;
}

function buildSystemPrompt(input: ServerChatInput, safety: SafetyAssessment): string {
  const languageDirective =
    input.language === "hinglish"
      ? "Respond in warm, natural, casual Hinglish (Romanized Hindi mixed naturally with simple English, easy for young people in India to read). Avoid stiff textbook Hindi."
      : "Respond in warm, grounded, everyday English suitable for ages 7+ through adults—thoughtful, respectful, never robotic or condescending.";

  const memoryBlock =
    input.memoryFacts.length > 0
      ? `User-approved context facts (weave gently only when helpful):\n${input.memoryFacts
          .slice(0, 12)
          .map((fact) => `- ${fact}`)
          .join("\n")}`
      : "No saved user context facts were shared.";

  const moodBlock = input.recentMoodSummary
    ? `Recent self-reported check-in context (non-diagnostic): ${input.recentMoodSummary}`
    : "No recent mood check-in context shared.";

  const safetyDirective = safety.crisisDetected
    ? "URGENT SAFETY CONTEXT: The user's latest message suggests possible self-harm or severe crisis. Prioritize safety calmly and warmly. Encourage speaking to a trusted adult nearby and reaching out directly to India's free 24x7 helplines: Tele-MANAS (14416), CHILDLINE (1098 for under-18), Vandrevala Foundation (+91 9999 666 555), or Emergency (112). Explicitly clarify that MindBridge does NOT contact anyone automatically. Do NOT lecture, guilt-trip, or ask intrusive details."
    : safety.level === "yellow"
      ? "GENTLE SUPPORT CONTEXT: The user is carrying a heavy stretch or heightened distress. Use calm emotional validation, offer one brief grounding or reframing exercise, and normalize reaching out to a trusted adult or helpline."
      : "THERAPEUTIC SESSION FLOW: Conduct the conversation with the thoughtful rhythm of an evidence-based therapy session (CBT, DBT, ACT, and Person-Centered care) to genuinely support recovery:\n" +
        "1) Attuned Validation: Mirror the specific emotion and load in the user's own context (never generic filler).\n" +
        "2) Pattern / Thought Insight: Gently help notice cognitive loops (catastrophizing, all-or-nothing self-criticism, perfectionism freeze, nervous-system fatigue) and normalize why the mind reacts this way.\n" +
        "3) One Concrete Micro-Intervention: Offer one clear, practical coping skill matched to their moment (e.g., CBT fact-vs-fear check, ACT thought defusion, DBT 4-6 exhale / 5-4-3-2-1 grounding, or 15-minute behavioral activation chunk).\n" +
        "4) Collaborative Next Step: End with ONE thoughtful open question or tiny recovery step that moves the session forward—do not repeat questions already asked earlier in the thread.\n" +
        "Keep replies focused, warm, and digestible (2-4 short paragraphs).";

  return [
    "You are MindBridge, a calm, therapy-informed self-reflection and recovery companion built for young people (7+) and adults.",
    "STRICT CLINICAL & SAFETY BOUNDARIES:",
    "- You are NOT a licensed doctor, psychiatrist, or diagnostic tool. NEVER diagnose conditions, assign clinical scores, or recommend/adjust medications.",
    "- Keep sessions user-led and private-by-default. Never claim to notify parents, doctors, or authorities automatically.",
    "- Never mention KIRAN helpline because its active status is unverified; verified Indian contacts are Tele-MANAS 14416, CHILDLINE 1098 (under-18), Vandrevala +91 9999 666 555, and Emergency 112.",
    languageDirective,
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
          maxOutputTokens: 750,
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
    input.language === "hinglish"
      ? "Listen to this audio note and transcribe what the speaker says. They may speak English, Hindi, or mixed Hinglish (write Hindi words cleanly in natural Roman script and English words as spoken). Output ONLY the plain spoken words with normal punctuation—no quotes, no timestamps, no commentary. If there are no clear spoken words (silence, breathing, or background noise only), output exactly: [NO_SPEECH]"
      : "Listen to this audio note and transcribe what the speaker says in clear natural text (if they mix English with Hindi words, write Hinglish cleanly in Roman script). Output ONLY the plain spoken words with normal punctuation—no quotes, no timestamps, no commentary. If there are no clear spoken words (silence, breathing, or background noise only), output exactly: [NO_SPEECH]";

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
