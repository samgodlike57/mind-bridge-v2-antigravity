import { createFileRoute } from "@tanstack/react-router";
import { ChatWorkspace } from "@/components/mindbridge/chat-workspace";
import { MindBridgeLayout } from "@/components/mindbridge/layout";

interface ChatSearch {
  starter?: string;
  view?: "chat" | "medical-history";
}

export const Route = createFileRoute("/chat/")({
  validateSearch: (search: Record<string, unknown>): ChatSearch => ({
    ...(typeof search["starter"] === "string" && search["starter"].trim().length > 0
      ? { starter: search["starter"] }
      : {}),
    ...(search["view"] === "medical-history" ? { view: "medical-history" } : {}),
  }),
  head: () => ({
    meta: [
      { title: "MindBridge Chat & Medical History" },
      {
        name: "description",
        content:
          "Conversational therapist-friend chatbot with saved chat history and automatic medical intake history.",
      },
      { property: "og:title", content: "MindBridge Chat & Medical History" },
      {
        property: "og:description",
        content:
          "Chat privately and keep an auto-updated medical & symptom history for clinicians.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatIndexPage,
});

function ChatIndexPage() {
  const { starter, view } = Route.useSearch();
  return (
    <MindBridgeLayout active="chat">
      <ChatWorkspace
        {...(starter ? { initialStarter: starter } : {})}
        {...(view ? { initialView: view } : {})}
      />
    </MindBridgeLayout>
  );
}
