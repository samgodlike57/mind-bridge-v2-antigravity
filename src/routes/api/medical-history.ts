import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const medicalHistorySchema = z.object({
  displayAlias: z.string().max(40).optional(),
  recentMoodSummary: z.string().max(300).optional(),
  threads: z
    .array(
      z.object({
        id: z.string().max(120),
        title: z.string().max(180),
        updatedAt: z.string().max(64),
        messages: z
          .array(
            z.object({
              role: z.enum(["user", "assistant"]),
              content: z.string().max(4000),
              createdAt: z.string().max(64),
            }),
          )
          .max(40),
      }),
    )
    .max(20),
});

export const Route = createFileRoute("/api/medical-history")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return new Response(JSON.stringify({ ok: false, patch: null }), {
            status: 400,
            headers: { "content-type": "application/json" },
          });
        }

        const parsed = medicalHistorySchema.safeParse(json);
        if (!parsed.success) {
          return new Response(JSON.stringify({ ok: false, patch: null }), {
            status: 400,
            headers: { "content-type": "application/json" },
          });
        }

        const { extractMedicalHistoryWithGemini } = await import("@/lib/ai-companion.server");
        const patch = await extractMedicalHistoryWithGemini(
          {
            threads: parsed.data.threads,
            ...(parsed.data.displayAlias?.trim()
              ? { displayAlias: parsed.data.displayAlias.trim() }
              : {}),
            ...(parsed.data.recentMoodSummary?.trim()
              ? { recentMoodSummary: parsed.data.recentMoodSummary.trim() }
              : {}),
          },
          request.signal,
        );

        return new Response(JSON.stringify({ ok: patch !== null, patch }), {
          status: 200,
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      },
    },
  },
});
