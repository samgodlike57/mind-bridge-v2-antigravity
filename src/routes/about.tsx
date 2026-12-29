import { createFileRoute } from "@tanstack/react-router";
import { MindBridgeLayout } from "@/components/mindbridge/layout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About & Creators — MindBridge" },
      {
        name: "description",
        content:
          "Meet the co-founders, builders, and institutional mentors behind MindBridge Care.",
      },
    ],
  }),
  component: AboutPage,
});

const principles = [
  {
    title: "Structured Reflection",
    description:
      "Quick 7-question check-ins and 24-question screenings built to surface clear patterns without rushing to labels.",
  },
  {
    title: "Zero Barriers",
    description:
      "Private, accessible wellness tools designed to feel calm even on overwhelming days.",
  },
  {
    title: "Responsible Support",
    description: "Transparent non-diagnostic guidance paired with trusted mental health helplines.",
  },
];

const supporters = [
  {
    name: "Dr. Anupma Srivastava",
    role: "Principal & Institutional Patron",
    tribute:
      "Head of the institution whose vision, academic leadership, and unwavering support provided the encouragement and platform to bring MindBridge Care from an idea to reality.",
  },
  {
    name: "Alok Chaturvedi",
    role: "Mentor Teacher",
    tribute:
      "Faculty mentor who provided academic direction, encouragement, scientific rigor, and steady guidance throughout the project’s development.",
  },
  {
    name: "Saksham Shakya",
    role: "Mentor Teacher",
    tribute:
      "Dedicated mentor teacher who offered technical insight, creative guidance, and steady encouragement that helped shape and refine the project.",
  },
];

function AboutPage() {
  return (
    <MindBridgeLayout active="about">
      <main className="mx-auto max-w-5xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16 lg:px-10">
        <section
          className="grid grid-cols-1 gap-8 border-b border-border pb-16 md:grid-cols-12 md:gap-8 md:pb-20"
          aria-labelledby="about-title"
        >
          <div className="md:col-span-4">
            <p className="font-['JetBrains_Mono'] text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              About MindBridge Care
            </p>
            <h1
              id="about-title"
              className="mt-7 max-w-xl text-[clamp(3.25rem,8vw,6.75rem)] font-semibold leading-[0.84] tracking-[-0.075em] text-foreground"
            >
              A quieter,
              <br />
              clearer
              <br />
              starting point.
            </h1>
          </div>
          <div className="md:col-span-8 md:pt-20">
            <p className="max-w-xl text-lg leading-8 text-foreground sm:text-xl sm:leading-9">
              For mental well-being.
            </p>
            <p className="mt-6 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
              MindBridge Care was created to make mental health self-reflection approachable,
              structured, and free of stigma. It gives students and everyday visitors private tools
              to understand their patterns and find reliable support.
            </p>
          </div>
        </section>

        <section
          className="grid grid-cols-1 gap-9 border-b border-border py-16 md:grid-cols-12 md:gap-8 md:py-20"
          aria-labelledby="creators-title"
        >
          <header className="md:col-span-4">
            <h2
              id="creators-title"
              className="text-3xl font-semibold tracking-[-0.045em] text-foreground sm:text-4xl"
            >
              The Creators
            </h2>
            <p className="mt-3 max-w-xs text-sm leading-6 text-muted-foreground">
              Conceived, designed, and engineered from the ground up.
            </p>
          </header>

          <div className="grid grid-cols-1 gap-12 md:col-span-8 md:grid-cols-2 md:gap-10">
            <article className="flex h-full flex-col border-t-2 border-primary pt-5">
              <div className="flex items-center justify-between">
                <span className="font-['JetBrains_Mono'] text-[11px] text-muted-foreground">
                  01
                </span>
                <span className="h-px w-16 bg-primary" aria-hidden="true" />
              </div>
              <h3 className="mt-8 text-2xl font-semibold tracking-[-0.035em] text-foreground">
                Samraat Yadav
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">Co-Founder &amp; Builder</p>
              <p className="mt-5 flex-1 text-sm leading-7 text-muted-foreground">
                Co-founder and builder focused on crafting reliable, structured mental wellness
                tools that feel calm and intuitive from the first click. Passionate about end-to-end
                engineering and building thoughtful software that solves real human challenges.
              </p>
              <p className="mt-8 text-xs leading-5 text-muted-foreground">
                Product Engineering · Systems · User Clarity
              </p>
            </article>

            <article className="flex h-full flex-col border-t-2 border-primary pt-5">
              <div className="flex items-center justify-between">
                <span className="font-['JetBrains_Mono'] text-[11px] text-muted-foreground">
                  02
                </span>
                <span className="h-px w-16 bg-primary" aria-hidden="true" />
              </div>
              <h3 className="mt-8 text-2xl font-semibold tracking-[-0.035em] text-foreground">
                Atharv Singh Sengar
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">Co-Founder &amp; Builder</p>
              <p className="mt-5 flex-1 text-sm leading-7 text-muted-foreground">
                Co-founder and builder dedicated to translating mental health awareness into a
                serene, privacy-respecting digital space. Focused on product architecture, interface
                craft, and pairing clean technology with genuine empathy.
              </p>
              <p className="mt-8 text-xs leading-5 text-muted-foreground">
                Architecture · Interface Design · Full-Stack
              </p>
            </article>
          </div>
        </section>

        <section
          className="grid grid-cols-1 gap-0 border-b border-border py-14 sm:grid-cols-3 md:py-16"
          aria-label="Core principles"
        >
          {principles.map((principle, index) => (
            <article
              key={principle.title}
              className={`py-8 sm:px-8 sm:py-2 ${
                index === 0 ? "sm:pl-0" : ""
              } ${index > 0 ? "border-t border-border sm:border-l sm:border-t-0" : ""}`}
            >
              <h2 className="text-xl font-semibold tracking-[-0.03em] text-foreground">
                {principle.title}
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-6 text-muted-foreground">
                {principle.description}
              </p>
            </article>
          ))}
        </section>

        <section
          className="grid grid-cols-1 gap-9 pt-16 md:grid-cols-12 md:gap-8 md:pt-20"
          aria-labelledby="support-title"
        >
          <header className="md:col-span-4">
            <h2
              id="support-title"
              className="text-3xl font-semibold tracking-[-0.045em] text-foreground sm:text-4xl"
            >
              Guidance &amp; Support
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">St. Mary&apos;s Orthodox School</p>
          </header>

          <div className="md:col-span-8">
            {supporters.map((supporter) => (
              <article
                key={supporter.name}
                className="grid grid-cols-1 gap-3 border-t border-border py-7 first:border-t-0 first:pt-0 sm:grid-cols-[2fr_3fr] sm:gap-8"
              >
                <div>
                  <h3 className="text-lg font-semibold tracking-[-0.025em] text-foreground">
                    {supporter.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{supporter.role}</p>
                </div>
                <p className="text-sm leading-7 text-muted-foreground">{supporter.tribute}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </MindBridgeLayout>
  );
}
