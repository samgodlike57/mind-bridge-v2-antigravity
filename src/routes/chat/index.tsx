import { createFileRoute } from "@tanstack/react-router";
import { ChatWorkspace } from "@/components/mindbridge/chat-workspace";
import { MindBridgeLayout } from "@/components/mindbridge/layout";

interface ChatSearch {
  starter?: string;
}

export const Route = createFileRoute("/chat/")({
  validateSearch: (search: Record<string, unknown>): ChatSearch => ({
    ...(typeof search["starter"] === "string" && search["starter"].trim().length > 0
      ? { starter: search["starter"] }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "Reflect chat — MindBridge" },
      {
        name: "description",
        content:
          "Private-first reflective chat in English or Hinglish with transparent editable memory.",
      },
      { property: "og:title", content: "Reflect chat — MindBridge" },
      {
        property: "og:description",
        content: "Start a separate reflection thread with its own saved URL.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatIndexPage,
});

function ChatIndexPage() {
  const { starter } = Route.useSearch();
  return (
    <MindBridgeLayout active="chat">
      <ChatWorkspace {...(starter ? { initialStarter: starter } : {})} />
    </MindBridgeLayout>
  );
}
