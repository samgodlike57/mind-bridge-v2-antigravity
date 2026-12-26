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
  safety: SafetyAssessment;
  suggestedFact: string | null;
}

function buildSystemPrompt(input: ServerChatInput, safety: SafetyAssessment): string {
  const languageDirective =
    input.language === "hinglish"
      ? "Respond in warm, natural, casual Hinglish (Romanized Hindi mixed naturally with simple English, easy for young people in India to read). Avoid heavy formal Hindi."
      : "Respond in warm, clear, everyday English suitable for ages 7+ through young adults—gentle, respectful, never patronizing or robotic.";

  const memoryBlock =
    input.memoryFacts.length > 0
      ? `User-approved context facts (use gently when relevant, never force):\n${input.memoryFacts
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
      ? "GENTLE SUPPORT CONTEXT: The user appears overwhelmed or carrying a heavy stretch. Validate warmly, offer one tiny grounding or reflection step, and gently remind them support from a trusted adult or helpline is always okay."
      : "STEADY REFLECTION CONTEXT: Be supportive, curious, and concise (2-4 short paragraphs max). Offer at most one gentle question or small actionable option.";

  return [
    "You are MindBridge, a calm, supportive reflection companion built for young people (7+) and anyone checking in on how they feel.",
    "STRICT BOUNDARIES:",
    "- You are NOT a doctor, therapist, or diagnostic tool. NEVER diagnose conditions, claim clinical scores, or recommend/adjust medications.",
    "- Keep entries user-led and private-by-default. Never claim to notify parents, doctors, or authorities automatically.",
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

export async function createCompanionSseStream(
  input: ServerChatInput,
  signal?: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  const shortTermWindow = input.messages.slice(-14);
  const lastUserMessage =
    [...shortTermWindow].reverse().find((msg) => msg.role === "user")?.content ?? "";
  const safety = assessTextSafety(lastUserMessage, input.language);
  const suggestedFact = extractSuggestedMemoryFact(lastUserMessage);
  const hasGatewayKey = Boolean(process.env["LOVABLE_API_KEY"]?.trim());

  if (!hasGatewayKey || safety.crisisDetected) {
    // Crisis paths always guarantee immediate deterministic support phrasing; offline dev uses local reflective companion.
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

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const { streamChatCompletion } = await import("@lovable.dev/ai-gateway");
        const gatewayMessages = [
          {
            role: "system" as const,
            content: buildSystemPrompt(input, safety),
          },
          ...shortTermWindow.map((msg) => ({
            role: msg.role,
            content: msg.content.slice(0, 4000),
          })),
        ];

        const stream = await streamChatCompletion(
          {
            model: "openai/gpt-6.1-sol",
            messages: gatewayMessages,
            max_completion_tokens: 550,
          },
          signal ? { signal } : undefined,
        );

        const meta: StreamMetaEvent = {
          type: "meta",
          source: "gateway",
          safety,
          suggestedFact,
        };
        controller.enqueue(encodeSseEvent(meta as unknown as Record<string, unknown>));

        let emittedAny = false;
        for await (const event of stream) {
          if (signal?.aborted) break;
          if ("choices" in event && Array.isArray(event.choices)) {
            const delta = event.choices[0]?.delta?.content;
            if (typeof delta === "string" && delta.length > 0) {
              emittedAny = true;
              controller.enqueue(encodeSseEvent({ type: "delta", text: delta }));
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
        // Fallback gracefully without logging user content if gateway fails transiently.
        const fallback = buildReflectiveFallbackReply({
          language: input.language,
          messages: shortTermWindow,
          memoryFacts: input.memoryFacts,
          ...(input.recentMoodSummary !== undefined
            ? { recentMoodSummary: input.recentMoodSummary }
            : {}),
        });

        const meta: StreamMetaEvent = {
          type: "meta",
          source: "local-companion",
          safety: fallback.safety,
          suggestedFact: fallback.suggestedFact,
        };
        controller.enqueue(encodeSseEvent(meta as unknown as Record<string, unknown>));
        controller.enqueue(encodeSseEvent({ type: "delta", text: fallback.reply }));
        controller.enqueue(encodeSseEvent({ type: "done" }));
        controller.close();
      }
    },
  });
}
