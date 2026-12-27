import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  Brain,
  Compass,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  LockKeyhole,
  MessageCircleHeart,
  School,
  Sparkles,
  Wind,
} from "lucide-react";
import { useRef, type MouseEvent } from "react";
import { MindBridgeLayout } from "@/components/mindbridge/layout";
import { useMindBridge } from "@/components/mindbridge/mindbridge-provider";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About & Creators — MindBridge" },
      {
        name: "description",
        content:
          "Meet the student creators, mentors, and St. Mary’s Orthodox School community behind MindBridge—a calm, privacy-first reflection platform.",
      },
      { property: "og:title", content: "About & Creators — MindBridge" },
      {
        property: "og:description",
        content:
          "Founded by Samraat Yadav and ideated with Atharv Singh Sengar with mentor guidance at St. Mary’s Orthodox School.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function useInteractiveTilt(enabled: boolean) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  function handleMove(event: MouseEvent<HTMLDivElement>) {
    if (!enabled || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 7;
    const ry = (px - 0.5) * 8;
    cardRef.current.style.setProperty("--tilt-x", `${rx.toFixed(2)}deg`);
    cardRef.current.style.setProperty("--tilt-y", `${ry.toFixed(2)}deg`);
    cardRef.current.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  }

  function handleLeave() {
    if (!cardRef.current) return;
    cardRef.current.style.setProperty("--tilt-x", "0deg");
    cardRef.current.style.setProperty("--tilt-y", "0deg");
  }

  return { cardRef, handleMove, handleLeave };
}

function AboutPage() {
  const { calmMotion } = useMindBridge();
  const samraatTilt = useInteractiveTilt(!calmMotion);
  const atharvTilt = useInteractiveTilt(!calmMotion);
  const principalTilt = useInteractiveTilt(!calmMotion);
  const alokTilt = useInteractiveTilt(!calmMotion);
  const sakshamTilt = useInteractiveTilt(!calmMotion);

  return (
    <MindBridgeLayout active="about">
      <section
        className="about-hero-card glass-panel interactive-surface"
        aria-labelledby="about-title"
      >
        <div className="about-hero-badges">
          <span className="eyebrow">
            <span /> ST. MARY’S ORTHODOX SCHOOL
          </span>
          <span className="about-cohort-pill">
            <School size={13} /> Class XI Student Initiative
          </span>
        </div>

        <h1 id="about-title">Crafted with empathy, care, and calm intention.</h1>
        <p className="about-hero-copy">
          MindBridge began with a straightforward observation among students: asking for mental
          space shouldn’t feel clinical, cold, or exposed. Together, we built a soothing,
          privacy-first sanctuary where anyone can pause, express themselves freely in English or
          Hinglish, and find steady emotional clarity.
        </p>

        <div className="about-pillars-grid">
          <div className="about-pillar glass-inset">
            <LockKeyhole size={16} />
            <div>
              <strong>Private by Default</strong>
              <span>
                No forced sign-ups, instant Esc×2 privacy cover, and notes that stay yours.
              </span>
            </div>
          </div>
          <div className="about-pillar glass-inset">
            <Brain size={16} />
            <div>
              <strong>Guided Reflection</strong>
              <span>Thoughtful therapy-style support and grounding in English &amp; Hinglish.</span>
            </div>
          </div>
          <div className="about-pillar glass-inset">
            <Sparkles size={16} />
            <div>
              <strong>Calming Atmosphere</strong>
              <span>
                Soft color-theory themes, gentle breathing visuals, and zero visual noise.
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="about-section" aria-labelledby="founders-heading">
        <div className="about-section-header">
          <div>
            <div className="card-kicker">THE MAKERS BEHIND MINDBRIDGE</div>
            <h2 id="founders-heading">Founding Student Creators</h2>
          </div>
          <span className="about-subtle-tag">St. Mary’s Student Wellness Initiative</span>
        </div>

        <div className="creators-grid">
          <article
            ref={samraatTilt.cardRef}
            onMouseMove={samraatTilt.handleMove}
            onMouseLeave={samraatTilt.handleLeave}
            className="creator-card creator-card-lead glass-panel interactive-tilt"
          >
            <div className="creator-card-top">
              <div className="creator-avatar avatar-lead" aria-hidden="true">
                SY
              </div>
              <div>
                <span className="creator-role-pill">
                  <Compass size={12} /> Founder &amp; Builder
                </span>
                <h3>Samraat Yadav</h3>
              </div>
            </div>
            <p className="creator-bio">
              Founder and builder behind MindBridge—turning an honest student wellness vision into a
              calm, interactive sanctuary. Focused on crafting a comforting experience where young
              people and everyday visitors can check in without pressure, breathe through heavy
              moments, and organize their thoughts safely.
            </p>
            <div className="creator-tags">
              <span>Founder &amp; Builder</span>
              <span>Experience &amp; Vision</span>
              <span>Student Wellness Initiative</span>
            </div>
          </article>

          <article
            ref={atharvTilt.cardRef}
            onMouseMove={atharvTilt.handleMove}
            onMouseLeave={atharvTilt.handleLeave}
            className="creator-card creator-card-co glass-panel interactive-tilt"
          >
            <div className="creator-card-top">
              <div className="creator-avatar avatar-co" aria-hidden="true">
                AS
              </div>
              <div>
                <span className="creator-role-pill">
                  <Lightbulb size={12} /> Ideator &amp; Suggester
                </span>
                <h3>Atharv Singh Sengar</h3>
              </div>
            </div>
            <p className="creator-bio">
              Ideator and suggester who helped spark MindBridge’s student-centered direction—sharing
              ideas around why young people avoid cold clinical apps and suggesting practical
              touches like relatable Hinglish conversations, quick 10-second mood checks, and quiet
              calming pauses.
            </p>
            <div className="creator-tags">
              <span>Ideator &amp; Suggester</span>
              <span>Student Perspective</span>
              <span>Concept Collaborator</span>
            </div>
          </article>
        </div>
      </section>

      <section className="about-section" aria-labelledby="mentors-heading">
        <div className="about-section-header">
          <div>
            <div className="card-kicker">INSTITUTIONAL PATRONAGE &amp; FACULTY GUIDANCE</div>
            <h2 id="mentors-heading">St. Mary’s Orthodox School · Leadership &amp; Mentors</h2>
          </div>
          <span className="about-subtle-tag">
            <Award size={13} /> Guiding Leadership &amp; Mentorship
          </span>
        </div>

        <article
          ref={principalTilt.cardRef}
          onMouseMove={principalTilt.handleMove}
          onMouseLeave={principalTilt.handleLeave}
          className="mentor-card mentor-card-featured glass-panel interactive-tilt"
        >
          <div className="mentor-badge-row">
            <div className="mentor-avatar mentor-avatar-lg" aria-hidden="true">
              AS
            </div>
            <div>
              <span className="mentor-role-kicker">PRINCIPAL &amp; INSTITUTIONAL PATRON</span>
              <h3>Dr. Anupma Srivastava</h3>
              <span className="mentor-sub-org">
                Head of Institution · St. Mary’s Orthodox School
              </span>
            </div>
          </div>
          <p>
            Esteemed Principal and Patron-in-Chief whose leadership, encouragement, and belief in
            purpose-driven student innovation made MindBridge possible. By nurturing a campus
            culture where compassion meets creativity, she gave young creators the confidence,
            support, and exhibition platform to bring a meaningful wellness vision into the world.
          </p>
          <div className="mentor-footer-label">
            <School size={14} /> St. Mary’s Orthodox School · Patronage &amp; Vision Support
          </div>
        </article>

        <div className="mentors-subgrid">
          <article
            ref={alokTilt.cardRef}
            onMouseMove={alokTilt.handleMove}
            onMouseLeave={alokTilt.handleLeave}
            className="mentor-card mentor-card-spacious glass-panel interactive-tilt"
          >
            <div className="mentor-badge-row">
              <div className="mentor-avatar mentor-avatar-md" aria-hidden="true">
                AC
              </div>
              <div>
                <span className="mentor-role-kicker">MENTOR TEACHER · ACADEMIC DIRECTION</span>
                <h3>Alok Chaturvedi</h3>
              </div>
            </div>
            <p>
              Guided MindBridge with thoughtful academic direction, clear standards, and steady
              mentorship—helping ensure the platform communicates emotional boundaries responsibly
              while staying warm, structured, and genuinely supportive for students.
            </p>
            <div className="mentor-footer-label">
              <GraduationCap size={14} /> Faculty Mentor · St. Mary’s Orthodox School
            </div>
          </article>

          <article
            ref={sakshamTilt.cardRef}
            onMouseMove={sakshamTilt.handleMove}
            onMouseLeave={sakshamTilt.handleLeave}
            className="mentor-card mentor-card-spacious glass-panel interactive-tilt"
          >
            <div className="mentor-badge-row">
              <div className="mentor-avatar mentor-avatar-md" aria-hidden="true">
                SS
              </div>
              <div>
                <span className="mentor-role-kicker">MENTOR TEACHER · GUIDANCE &amp; REVIEW</span>
                <h3>Saksham Shakya</h3>
              </div>
            </div>
            <p>
              Supported MindBridge throughout its journey with practical guidance, thoughtful
              review, and constant encouragement—helping refine the experience, polish every user
              flow, and prepare the project for showcase and exhibition.
            </p>
            <div className="mentor-footer-label">
              <HeartHandshake size={14} /> Faculty Mentor · St. Mary’s Orthodox School
            </div>
          </article>
        </div>
      </section>

      <section className="about-cta-strip glass-panel" aria-label="Explore MindBridge">
        <div>
          <div className="card-kicker">EXPERIENCE THE PLATFORM</div>
          <strong>Ready to feel how MindBridge works?</strong>
          <p>
            Try a guided reflection chat, explore the 3D breathing &amp; grounding studio, or
            inspect trends with synthetic sample data.
          </p>
        </div>
        <div className="about-cta-actions">
          <Link to="/chat" className="about-cta-primary">
            <MessageCircleHeart size={15} /> Open Reflect chat <ArrowRight size={14} />
          </Link>
          <Link to="/pause" className="about-cta-secondary glass-button">
            <Wind size={15} /> Try Small pause
          </Link>
        </div>
      </section>
    </MindBridgeLayout>
  );
}
