import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { buildReflectiveFallbackReply } from "@/lib/companion-fallback";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches dedicated routes for every MindBridge page and dynamic chat thread URLs", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const paths = [
      "/",
      "/chat",
      "/chat/sample-thread-123",
      "/check-in",
      "/pause",
      "/support",
      "/account",
      "/about",
      "/quiz",
      "/quiz/quick",
      "/quiz/comprehensive",
    ];

    for (const path of paths) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });

  it("advances therapy-session fallback guidance cleanly across multi-turn conversations", () => {
    const turn1 = buildReflectiveFallbackReply({
      language: "en",
      messages: [{ role: "user", content: "I have exams coming up and feel totally overwhelmed" }],
      memoryFacts: [],
    });
    const turn2 = buildReflectiveFallbackReply({
      language: "en",
      messages: [
        { role: "user", content: "I have exams coming up and feel totally overwhelmed" },
        { role: "assistant", content: turn1.reply },
        { role: "user", content: "Just feeling behind on syllabus and time" },
      ],
      memoryFacts: [],
    });

    expect(turn1.reply).not.toEqual(turn2.reply);
    expect(turn2.reply).toContain("CBT Reframe");
  });
});
