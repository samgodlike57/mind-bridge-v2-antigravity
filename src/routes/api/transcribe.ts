import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const transcribeSchema = z.object({
  audioBase64: z.string().min(16).max(6_500_000),
  mimeType: z.string().min(6).max(120),
  language: z.enum(["en", "hinglish"]).default("en"),
});

function sanitizeAudioMimeType(rawMime: string): string {
  const base = rawMime.split(";")[0]?.trim().toLowerCase() ?? "audio/webm";
  const allowed = new Set([
    "audio/webm",
    "audio/ogg",
    "audio/opus",
    "audio/mp4",
    "audio/m4a",
    "audio/mpeg",
    "audio/mp3",
    "audio/wav",
    "audio/aac",
    "audio/flac",
  ]);
  if (base === "video/webm") return "audio/webm";
  return allowed.has(base) ? base : "audio/webm";
}

export const Route = createFileRoute("/api/transcribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return new Response(JSON.stringify({ error: "Invalid audio request payload." }), {
            status: 400,
            headers: { "content-type": "application/json" },
          });
        }

        const parsed = transcribeSchema.safeParse(json);
        if (!parsed.success) {
          return new Response(
            JSON.stringify({ error: "Audio recording was invalid or too long." }),
            {
              status: 400,
              headers: { "content-type": "application/json" },
            },
          );
        }

        const { transcribeAudioWithGemini } = await import("@/lib/ai-companion.server");
        const result = await transcribeAudioWithGemini(
          {
            audioBase64: parsed.data.audioBase64,
            mimeType: sanitizeAudioMimeType(parsed.data.mimeType),
            language: parsed.data.language,
          },
          request.signal,
        );

        return new Response(JSON.stringify(result), {
          status: result.ok ? 200 : result.status,
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      },
    },
  },
});
