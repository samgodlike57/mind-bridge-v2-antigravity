import { createFileRoute } from "@tanstack/react-router";
import { MindBridgeLayout } from "@/components/mindbridge/layout";
import { ScreeningHub } from "@/components/mindbridge/screening-hub";

export const Route = createFileRoute("/quiz/comprehensive")({
  head: () => ({ meta: [{ title: "Comprehensive Mental Health Screenings — MindBridge" }] }),
  component: ComprehensiveQuizPage,
});

function ComprehensiveQuizPage() {
  return (
    <MindBridgeLayout active="quiz">
      <ScreeningHub mode="comprehensive" />
    </MindBridgeLayout>
  );
}
