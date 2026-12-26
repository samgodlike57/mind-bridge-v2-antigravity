import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  Brain,
  Code2,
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
          "Built by Samraat Yadav and Atharv Singh Sengar with mentor guidance at St. Mary’s Orthodox School (Techno Blitz).",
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
            <span /> TECHNO BLITZ × ST. MARY’S ORTHODOX SCHOOL
          </span>
          <span className="about-cohort-pill">
            <School size={13} /> Class XI Student Innovation
          </span>
        </div>

        <h1 id="about-title">Crafted with empathy, code, and calm intention.</h1>
        <p className="about-hero-copy">
          MindBridge began with a straightforward observation among students: asking for mental
          space shouldn’t feel clinical, cold, or exposed. Together, we engineered a soothing,
          privacy-first sanctuary that blends perceptual color theory, bilingual reflection, and
          evidence-informed coping tools.
        </p>

        <div className="about-pillars-grid">
          <div className="about-pillar glass-inset">
            <LockKeyhole size={16} />
            <div>
              <strong>Browser-Only Privacy</strong>
              <span>Zero forced accounts, Esc×2 quick veil &amp; on-device PDFs.</span>
            </div>
          </div>
          <div className="about-pillar glass-inset">
            <Brain size={16} />
            <div>
              <strong>Therapeutic Structure</strong>
              <span>CBT/DBT/ACT-inspired reflection in English &amp; Hinglish.</span>
            </div>
          </div>
          <div className="about-pillar glass-inset">
            <Sparkles size={16} />
            <div>
              <strong>Calming Craftsmanship</strong>
              <span>Frosted glass optics, low-arousal palettes &amp; tactile motion.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="about-section" aria-labelledby="founders-heading">
        <div className="about-section-header">
          <div>
            <div className="card-kicker">THE MAKERS BEHIND MINDBRIDGE</div>
            <h2 id="founders-heading">Student Creators &amp; Founding Team</h2>
          </div>
          <span className="about-subtle-tag">Move cursor over cards for depth</span>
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
                  <Code2 size={12} /> Lead Developer, Coder &amp; Maker
                </span>
                <h3>Samraat Yadav</h3>
              </div>
            </div>
            <p className="creator-bio">
              Architected, coded, and engineered the MindBridge platform end to end—translating the
              emotional wellness vision into a fast TanStack Start + React 19 application with
              custom glassmorphism, interactive 3D resonance visuals, privacy-scrubbed analytics,
              on-device PDF generation, and bilingual companion infrastructure.
            </p>
            <div className="creator-tags">
              <span>Full-Stack Architecture</span>
              <span>Interactive Glass UI</span>
              <span>AI Companion &amp; PDF Engine</span>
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
                  <Lightbulb size={12} /> Ideator &amp; Co-Founder
                </span>
                <h3>Atharv Singh Sengar</h3>
              </div>
            </div>
            <p className="creator-bio">
              Originator of the core MindBridge concept and student-focused direction—identifying
              why young people hesitate to open traditional wellness apps and shaping key ideas like
              Hinglish accessibility, low-pressure mood pulses, distraction-free breathing pauses,
              and thoughtful peer-ready design.
            </p>
            <div className="creator-tags">
              <span>Core Concept &amp; Ideation</span>
              <span>Student Empathy UX</span>
              <span>Co-Founder</span>
            </div>
          </article>
        </div>
      </section>

      <section className="about-section" aria-labelledby="mentors-heading">
        <div className="about-section-header">
          <div>
            <div className="card-kicker">INSTITUTIONAL SUPPORT &amp; MENTORSHIP</div>
            <h2 id="mentors-heading">St. Mary’s Orthodox School · Leadership &amp; Mentors</h2>
          </div>
          <span className="about-subtle-tag">
            <Award size={13} /> Powered by Techno Blitz
          </span>
        </div>

        <div className="mentors-grid">
          <article
            ref={principalTilt.cardRef}
            onMouseMove={principalTilt.handleMove}
            onMouseLeave={principalTilt.handleLeave}
            className="mentor-card glass-panel interactive-tilt"
          >
            <div className="mentor-badge-row">
              <div className="mentor-avatar" aria-hidden="true">
                AS
              </div>
              <div>
                <span className="mentor-role-kicker">PRINCIPAL &amp; INSTITUTIONAL PATRON</span>
                <h3>Dr. Anupma Srivastava</h3>
              </div>
            </div>
            <p>
              As Head of St. Mary’s Orthodox School, she fostered a culture that encourages students
              to apply technology toward compassion and everyday wellbeing—giving young builders the
              freedom, resources, and exhibition stage to turn MindBridge from an idea into reality.
            </p>
            <div className="mentor-footer-label">
              <School size={13} /> St. Mary’s Orthodox School
            </div>
          </article>

          <article
            ref={alokTilt.cardRef}
            onMouseMove={alokTilt.handleMove}
            onMouseLeave={alokTilt.handleLeave}
            className="mentor-card glass-panel interactive-tilt"
          >
            <div className="mentor-badge-row">
              <div className="mentor-avatar" aria-hidden="true">
                AC
              </div>
              <div>
                <span className="mentor-role-kicker">MENTOR TEACHER · ACADEMIC DIRECTION</span>
                <h3>Alok Chaturvedi</h3>
              </div>
            </div>
            <p>
              Guided the project with clear academic perspective and disciplined standards—helping
              ensure MindBridge communicates mental-health boundaries responsibly while staying
              approachable, structured, and genuinely helpful for student users.
            </p>
            <div className="mentor-footer-label">
              <GraduationCap size={13} /> Faculty Mentor
            </div>
          </article>

          <article
            ref={sakshamTilt.cardRef}
            onMouseMove={sakshamTilt.handleMove}
            onMouseLeave={sakshamTilt.handleLeave}
            className="mentor-card glass-panel interactive-tilt"
          >
            <div className="mentor-badge-row">
              <div className="mentor-avatar" aria-hidden="true">
                SS
              </div>
              <div>
                <span className="mentor-role-kicker">MENTOR TEACHER · TECHNICAL GUIDANCE</span>
                <h3>Saksham Shakya</h3>
              </div>
            </div>
            <p>
              Supported the hands-on build process with practical engineering feedback, creative
              problem-solving, and steady encouragement—helping sharpen MindBridge’s interactive
              flows, user experience, and exhibition readiness.
            </p>
            <div className="mentor-footer-label">
              <HeartHandshake size={13} /> Project Guidance · Faculty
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
