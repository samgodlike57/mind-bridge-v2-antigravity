import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, GraduationCap, ShieldCheck } from "lucide-react";
import { MindBridgeLayout } from "@/components/mindbridge/layout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About & Creators — MindBridge" },
      {
        name: "description",
        content:
          "Meet the institutional leaders, academic mentors, founders, and builders behind MindBridge Care.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <MindBridgeLayout active="about">
      <main className="academic-about">
        <section className="academic-mission" aria-labelledby="about-title">
          <span className="academic-eyebrow">ABOUT MINDBRIDGE CARE</span>
          <h1 id="about-title">Thoughtful, stigma-free mental wellness reflection.</h1>
          <p>
            MindBridge Care bridges everyday mental health awareness with calm, private,
            evidence-inspired self-reflection tools. We make structured symptom awareness more
            approachable while keeping personal reflection in the user’s control.
          </p>
        </section>

        <section className="academic-section" aria-labelledby="guidance-title">
          <header className="academic-section-header">
            <h2 id="guidance-title">Guiding Leadership &amp; Academic Mentors</h2>
            <span>St. Mary’s Orthodox School</span>
          </header>

          <article className="academic-card principal-card">
            <div className="academic-card-top">
              <div className="academic-person">
                <div className="academic-monogram principal-monogram" aria-hidden="true">
                  A
                </div>
                <div>
                  <h3>Dr. Anupma Srivastava</h3>
                  <span className="academic-role principal-role">
                    <GraduationCap size={12} aria-hidden="true" />
                    PRINCIPAL &amp; INSTITUTIONAL PATRON
                  </span>
                </div>
              </div>
              <span className="academic-patron-badge">PATRON-IN-CHIEF</span>
            </div>
            <p>
              Esteemed Principal and head of the institution whose vision, academic leadership, and
              unwavering institutional patronage empowered MindBridge Care from concept to reality.
              Providing the overarching inspiration, encouragement, and platform for students to
              build meaningful, human-centered technological solutions.
            </p>
            <footer className="academic-card-footer">
              <span>HEAD OF INSTITUTION</span>
              <span className="academic-footer-accent principal-footer-accent">
                ST. MARY’S ORTHODOX SCHOOL
              </span>
            </footer>
          </article>

          <div className="academic-mentor-grid">
            <article className="academic-card mentor-card mentor-card-gold">
              <div className="academic-person">
                <div className="academic-monogram gold-monogram" aria-hidden="true">
                  A
                </div>
                <div>
                  <h3>Alok Chaturvedi</h3>
                  <span className="academic-role gold-role">MENTOR TEACHER</span>
                </div>
              </div>
              <p>
                Guiding faculty mentor who supported the project with profound academic direction,
                encouragement, scientific rigor, and valuable mentorship throughout its development.
              </p>
              <footer className="academic-card-footer">
                <span>ACADEMIC MENTORSHIP</span>
                <span className="academic-footer-accent gold-accent">FACULTY</span>
              </footer>
            </article>

            <article className="academic-card mentor-card mentor-card-teal">
              <div className="academic-person">
                <div className="academic-monogram teal-monogram" aria-hidden="true">
                  S
                </div>
                <div>
                  <h3>Saksham Shakya</h3>
                  <span className="academic-role teal-role">MENTOR TEACHER</span>
                </div>
              </div>
              <p>
                Dedicated mentor teacher offering valuable technical insights, creative guidance,
                and steady encouragement that helped shape, elevate, and refine the project.
              </p>
              <footer className="academic-card-footer">
                <span>PROJECT GUIDANCE</span>
                <span className="academic-footer-accent teal-accent">FACULTY</span>
              </footer>
            </article>
          </div>
        </section>

        <section className="academic-section academic-founders" aria-labelledby="founders-title">
          <header className="academic-section-header">
            <h2 id="founders-title">Founders &amp; Builders</h2>
            <span>Conception · Design · Engineering</span>
          </header>
          <div className="academic-mentor-grid">
            <article className="academic-card founder-card">
              <div className="academic-person">
                <div className="academic-monogram founder-monogram" aria-hidden="true">
                  AS
                </div>
                <div>
                  <h3>Atharv Singh Sengar</h3>
                  <span className="academic-role founder-role">CO-FOUNDER &amp; BUILDER</span>
                </div>
              </div>
              <p>
                Atharv shares leadership in conceiving, designing, and engineering MindBridge Care,
                combining product architecture with an empathetic approach to mental wellness
                reflection.
              </p>
              <footer className="academic-card-footer">
                <span>PRODUCT &amp; EXPERIENCE</span>
                <span className="academic-footer-accent">BUILDER</span>
              </footer>
            </article>

            <article className="academic-card founder-card">
              <div className="academic-person">
                <div className="academic-monogram founder-monogram" aria-hidden="true">
                  SY
                </div>
                <div>
                  <h3>Samraat Yadav</h3>
                  <span className="academic-role founder-role">CO-FOUNDER &amp; BUILDER</span>
                </div>
              </div>
              <p>
                Samraat shares leadership in conceiving, designing, and engineering MindBridge Care,
                with a focus on dependable full-stack development and a calm, privacy-respecting
                experience.
              </p>
              <footer className="academic-card-footer">
                <span>ENGINEERING &amp; PLATFORM</span>
                <span className="academic-footer-accent">BUILDER</span>
              </footer>
            </article>
          </div>
        </section>

        <section className="academic-close" aria-labelledby="about-close-title">
          <div>
            <h2 id="about-close-title">Begin when you are ready.</h2>
            <p>Choose a screening at the depth that feels right for you today.</p>
          </div>
          <div className="academic-close-actions">
            <Link to="/quiz" className="academic-primary-action">
              Start a screening <ArrowRight size={15} />
            </Link>
            <Link to="/">Back to Home</Link>
          </div>
        </section>

        <p className="academic-disclaimer">
          <ShieldCheck size={14} aria-hidden="true" />
          MindBridge Care is an educational self-reflection tool and is not a substitute for
          professional medical diagnosis or care.
        </p>
      </main>
    </MindBridgeLayout>
  );
}
