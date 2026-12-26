import { createFileRoute } from "@tanstack/react-router";
import { ChatWorkspace } from "@/components/mindbridge/chat-workspace";
import { MindBridgeLayout } from "@/components/mindbridge/layout";

export const Route = createFileRoute("/chat/$threadId")({
  head: () => ({
    meta: [
      { title: "Conversation — MindBridge" },
      {
        name: "description",
        content: "Continue your saved reflection conversation on MindBridge.",
      },
      { property: "og:title", content: "Conversation — MindBridge" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatThreadPage,
});

function ChatThreadPage() {
  const { threadId } = Route.useParams();
  return (
    <MindBridgeLayout active="chat">
      <ChatWorkspace threadId={threadId} />
    </MindBridgeLayout>
  );
}
