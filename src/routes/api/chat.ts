import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const chatRequestSchema = z.object({
  language: z.enum(["en", "hinglish"]).default("en"),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(6000),
      }),
    )
    .min(1)
    .max(30),
  memoryFacts: z.array(z.string().max(500)).max(20).default([]),
  recentMoodSummary: z.string().max(300).optional(),
  userName: z.string().max(40).optional(),
});

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return new Response(JSON.stringify({ error: "Invalid request payload." }), {
            status: 400,
            headers: { "content-type": "application/json" },
          });
        }

        const parsed = chatRequestSchema.safeParse(json);
        if (!parsed.success) {
          return new Response(
            JSON.stringify({ error: "Please check your message input and try again." }),
            {
              status: 400,
              headers: { "content-type": "application/json" },
            },
          );
        }

        const { createCompanionSseStream } = await import("@/lib/ai-companion.server");
        const stream = await createCompanionSseStream(
          {
            language: parsed.data.language,
            messages: parsed.data.messages,
            memoryFacts: parsed.data.memoryFacts,
            ...(parsed.data.recentMoodSummary !== undefined
              ? { recentMoodSummary: parsed.data.recentMoodSummary }
              : {}),
            ...(parsed.data.userName?.trim() ? { userName: parsed.data.userName.trim() } : {}),
          },
          request.signal,
        );

        return new Response(stream, {
          status: 200,
          headers: {
            "content-type": "text/event-stream; charset=utf-8",
            "cache-control": "no-cache, no-transform",
          },
        });
      },
    },
  },
});
