import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { ArrowRight, LockKeyhole, Sparkles } from "lucide-react";
import { MindBridgeLayout } from "@/components/mindbridge/layout";

export const Route = createFileRoute("/quiz")({
  head: () => ({
    meta: [
      { title: "Mental Health Self-Check — MindBridge" },
      {
        name: "description",
        content:
          "Choose a private, free, non-diagnostic mental wellness screening at your preferred depth.",
      },
      { property: "og:title", content: "Mental Health Self-Check — MindBridge" },
      {
        property: "og:description",
        content: "Quick 7-question or comprehensive 24-question mental wellness screenings.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: QuizPage,
});

function QuizPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (pathname !== "/quiz") {
    return <Outlet />;
  }

  return (
    <MindBridgeLayout active="quiz">
      <section className="page-intro screening-hub-intro" aria-labelledby="quiz-page-title">
        <div className="eyebrow">
          <span /> MENTAL HEALTH SCREENING HUB · PRIVATE & NON-DIAGNOSTIC
        </div>
        <h1 id="quiz-page-title">Choose your screening depth</h1>
        <p>
          Start with a focused snapshot or explore a fuller picture of your mental wellness.
          Choose the pace that feels right for you today.
        </p>
      </section>
      <section className="screening-depth-grid" aria-label="Choose a screening depth">
        <article className="screening-depth-card glass-panel">
          <div className="screening-depth-icon" aria-hidden="true">
            <Sparkles size={22} />
          </div>
          <span className="screening-depth-badge">7 Questions • ~1–2 mins</span>
          <h2>Quick Check-In</h2>
          <p>A focused snapshot to quickly check in on specific mental wellness patterns.</p>
          <Link to="/quiz/quick" className="screening-depth-cta">
            Browse Quick Screenings <ArrowRight size={16} />
          </Link>
        </article>
        <article className="screening-depth-card glass-panel">
          <div className="screening-depth-icon" aria-hidden="true">
            <Sparkles size={22} />
          </div>
          <span className="screening-depth-badge">24 Questions • ~4–5 mins</span>
          <h2>Comprehensive Screening</h2>
          <p>
            An in-depth, multi-faceted evaluation for deeper symptom insight and a fuller report.
          </p>
          <Link to="/quiz/comprehensive" className="screening-depth-cta">
            Browse Comprehensive Screenings <ArrowRight size={16} />
          </Link>
        </article>
      </section>
      <p className="screening-hub-reassurance">
        <LockKeyhole size={15} aria-hidden="true" />
        All screenings are private, free, and non-diagnostic. Your answers stay on this device.
      </p>
    </MindBridgeLayout>
  );
}
