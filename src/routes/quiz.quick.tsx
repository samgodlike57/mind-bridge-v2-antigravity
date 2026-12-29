import { createFileRoute } from "@tanstack/react-router";
import { MindBridgeLayout } from "@/components/mindbridge/layout";
import { ScreeningHub } from "@/components/mindbridge/screening-hub";

export const Route = createFileRoute("/quiz/quick")({
  head: () => ({ meta: [{ title: "Quick Mental Health Screenings — MindBridge" }] }),
  component: QuickQuizPage,
});

function QuickQuizPage() {
  return (
    <MindBridgeLayout active="quiz">
      <ScreeningHub mode="quick" />
    </MindBridgeLayout>
  );
}
