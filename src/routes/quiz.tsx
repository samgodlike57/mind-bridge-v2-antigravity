import { createFileRoute } from "@tanstack/react-router";
import { MindBridgeLayout } from "@/components/mindbridge/layout";
import { ScreeningQuiz } from "@/components/mindbridge/screening-quiz";

export const Route = createFileRoute("/quiz")({
  head: () => ({
    meta: [
      { title: "Mental Health Self-Check — MindBridge" },
      {
        name: "description",
        content:
          "A private 24-question, non-diagnostic self-check covering focus, anxiety, mood, and stress, with a printable quick report.",
      },
      { property: "og:title", content: "Mental Health Self-Check — MindBridge" },
      {
        property: "og:description",
        content: "A 3–5 minute check-in on focus, anxiety, mood, and stress.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: QuizPage,
});

function QuizPage() {
  return (
    <MindBridgeLayout active="quiz">
      <section className="page-intro quiz-intro" aria-labelledby="quiz-page-title">
        <div className="eyebrow">
          <span /> NON-DIAGNOSTIC SELF-CHECK · ANSWERS STAY ON THIS DEVICE
        </div>
        <h1 id="quiz-page-title">Mental Health Self-Check</h1>
        <p>
          24 short questions about the past two weeks. There are no right or wrong answers—just
          pick what feels closest to your experience.
        </p>
      </section>
      <ScreeningQuiz />
    </MindBridgeLayout>
  );
}
