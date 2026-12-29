export type QuizDomainId = "focus" | "anxiety" | "mood" | "stress";

export type SymptomTier = "Minimal" | "Mild" | "Moderate" | "Elevated";

export type AnswerValue = 0 | 1 | 2 | 3;

export interface QuizDomain {
  id: QuizDomainId;
  title: string;
  shortTitle: string;
  insight: Record<SymptomTier, string>;
  suggestions: readonly string[];
}

export interface QuizQuestion {
  id: string;
  domain: QuizDomainId;
  text: string;
}

export const ANSWER_OPTIONS: readonly { value: AnswerValue; label: string }[] = [
  { value: 0, label: "Not at all" },
  { value: 1, label: "Several days" },
  { value: 2, label: "More than half the days" },
  { value: 3, label: "Nearly every day" },
];

export const QUIZ_DOMAINS: Record<QuizDomainId, QuizDomain> = {
  focus: {
    id: "focus",
    title: "Focus, Attention & Executive Function",
    shortTitle: "Focus & attention",
    insight: {
      Minimal: "Staying on task and organizing your day seem mostly manageable right now.",
      Mild: "You may notice some drifting attention or unfinished tasks—common during busy or tired stretches.",
      Moderate:
        "Keeping focus, starting tasks, or tracking details appears to take noticeable effort on many days.",
      Elevated:
        "Attention, planning, and follow-through seem to be a frequent struggle. Patterns like this are worth exploring with a professional, especially if they’ve been present for a long time.",
    },
    suggestions: [
      "Break tasks into 10–15 minute blocks with a short, timed break in between.",
      "Write tomorrow’s top three tasks tonight so the morning starts with a clear first step.",
      "Reduce visible distractions: phone in another room, one browser tab, one task.",
      "If focus difficulties go back to childhood, ask a doctor about an attention (ADHD) evaluation.",
    ],
  },
  anxiety: {
    id: "anxiety",
    title: "Anxiety, Worry & Restlessness",
    shortTitle: "Anxiety & worry",
    insight: {
      Minimal: "Worry and restlessness don’t appear to be getting in your way much right now.",
      Mild: "Some worry or tension is showing up—a normal response to pressure that’s worth keeping an eye on.",
      Moderate:
        "Worry, nervousness, or physical tension seem to be present on many days and may be draining your energy.",
      Elevated:
        "Anxious thoughts and restlessness appear frequent and hard to switch off. Talking to a counselor or doctor can help you find relief that works for you.",
    },
    suggestions: [
      "Try slow breathing—inhale for 4, exhale for 6—for two minutes when worry spikes.",
      "Set a 15-minute “worry window” each day to write worries down, then close the notebook.",
      "Limit caffeine, especially after noon, as it can amplify physical anxiety.",
      "Use the 5-4-3-2-1 grounding exercise in the Small Pause studio.",
    ],
  },
  mood: {
    id: "mood",
    title: "Mood, Motivation & Emotional Well-Being",
    shortTitle: "Mood & motivation",
    insight: {
      Minimal: "Your mood and interest in daily life seem fairly steady at the moment.",
      Mild: "There may be some low moments or dips in motivation—worth noticing, without alarm.",
      Moderate:
        "Low mood, reduced interest, or harsh self-talk seem to be showing up regularly over these two weeks.",
      Elevated:
        "Low mood and loss of interest appear to be present most days. You don’t have to wait for it to get worse—reaching out to someone you trust or a professional is a strong step.",
    },
    suggestions: [
      "Schedule one small, enjoyable activity each day—even 10 minutes counts.",
      "Get outside in daylight for a short walk, ideally in the morning.",
      "Share how you’ve been feeling with one trusted person this week.",
      "Notice self-critical thoughts and try asking: “What would I say to a friend?”",
    ],
  },
  stress: {
    id: "stress",
    title: "Stress, Burnout & Sleep / Daily Functioning",
    shortTitle: "Stress, sleep & burnout",
    insight: {
      Minimal: "Stress, sleep, and daily responsibilities appear to be in a workable balance.",
      Mild: "Some strain is showing—perhaps lighter sleep or feeling stretched thin at times.",
      Moderate:
        "Stress and tiredness seem to be affecting your sleep, energy, or ability to keep up on many days.",
      Elevated:
        "You appear to be running on empty—frequent exhaustion, poor sleep, or feeling overwhelmed. Rest and support are needs, not luxuries.",
    },
    suggestions: [
      "Keep a consistent wake-up time, even on weekends, to steady your sleep rhythm.",
      "Create a 30-minute wind-down before bed with screens dimmed or put away.",
      "List what’s on your plate and pick one thing you can delay, delegate, or drop.",
      "Protect short recovery breaks—water, stretching, or fresh air—between demanding tasks.",
    ],
  },
};

export const DOMAIN_ORDER: readonly QuizDomainId[] = ["focus", "anxiety", "mood", "stress"];

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: "f1",
    domain: "focus",
    text: "Had trouble keeping your attention on tasks, reading, or conversations?",
  },
  {
    id: "a1",
    domain: "anxiety",
    text: "Felt nervous, anxious, or on edge?",
  },
  {
    id: "m1",
    domain: "mood",
    text: "Had little interest or pleasure in doing things you usually enjoy?",
  },
  {
    id: "s1",
    domain: "stress",
    text: "Had trouble falling asleep, staying asleep, or waking up rested?",
  },
  {
    id: "f2",
    domain: "focus",
    text: "Found it hard to get started on tasks, even ones that matter to you?",
  },
  {
    id: "a2",
    domain: "anxiety",
    text: "Not been able to stop or control worrying?",
  },
  {
    id: "m2",
    domain: "mood",
    text: "Felt down, low, or hopeless?",
  },
  {
    id: "s2",
    domain: "stress",
    text: "Felt overwhelmed by everything you need to get done?",
  },
  {
    id: "f3",
    domain: "focus",
    text: "Lost track of things like deadlines, appointments, or where you put items?",
  },
  {
    id: "a3",
    domain: "anxiety",
    text: "Worried too much about many different things?",
  },
  {
    id: "m3",
    domain: "mood",
    text: "Felt tired or had little energy, even after resting?",
  },
  {
    id: "s3",
    domain: "stress",
    text: "Felt emotionally drained or “used up” by school, work, or responsibilities?",
  },
  {
    id: "f4",
    domain: "focus",
    text: "Felt restless, fidgety, or found it hard to stay seated when expected to?",
  },
  {
    id: "a4",
    domain: "anxiety",
    text: "Had trouble relaxing, even when you had time to?",
  },
  {
    id: "m4",
    domain: "mood",
    text: "Felt bad about yourself, or that you’ve let yourself or others down?",
  },
  {
    id: "s4",
    domain: "stress",
    text: "Noticed physical signs of stress, such as headaches, tight muscles, or stomach upset?",
  },
  {
    id: "f5",
    domain: "focus",
    text: "Made careless mistakes or missed details because your mind wandered?",
  },
  {
    id: "a5",
    domain: "anxiety",
    text: "Felt so restless that it was hard to sit still?",
  },
  {
    id: "m5",
    domain: "mood",
    text: "Had changes in appetite—eating much less or much more than usual?",
  },
  {
    id: "s5",
    domain: "stress",
    text: "Found it hard to keep up with daily tasks like meals, chores, or messages?",
  },
  {
    id: "f6",
    domain: "focus",
    text: "Started several things but struggled to finish them?",
  },
  {
    id: "a6",
    domain: "anxiety",
    text: "Felt afraid that something awful might happen?",
  },
  {
    id: "m6",
    domain: "mood",
    text: "Felt numb, or that nothing really matters right now?",
  },
  {
    id: "s6",
    domain: "stress",
    text: "Felt irritable or snapped at people more easily than usual?",
  },
];

export const DOMAIN_MAX_SCORE = 18;
export const OVERALL_MAX_SCORE = 72;

export function domainTier(score: number): SymptomTier {
  if (score <= 4) return "Minimal";
  if (score <= 8) return "Mild";
  if (score <= 12) return "Moderate";
  return "Elevated";
}

export function overallTier(score: number): SymptomTier {
  if (score <= 17) return "Minimal";
  if (score <= 32) return "Mild";
  if (score <= 48) return "Moderate";
  return "Elevated";
}

export interface DomainResult {
  domain: QuizDomain;
  score: number;
  max: number;
  percent: number;
  tier: SymptomTier;
}

export interface QuizReport {
  overallScore: number;
  overallMax: number;
  overallPercent: number;
  overallTier: SymptomTier;
  domains: DomainResult[];
  topDomains: DomainResult[];
  summary: string;
}

const TIER_RANK: Record<SymptomTier, number> = { Minimal: 0, Mild: 1, Moderate: 2, Elevated: 3 };

function buildSummary(tier: SymptomTier, top: DomainResult[]): string {
  const topNames = top.map((d) => d.domain.shortTitle.toLowerCase());
  const areas =
    topNames.length === 0
      ? ""
      : topNames.length === 1
        ? topNames[0]
        : `${topNames.slice(0, -1).join(", ")} and ${topNames[topNames.length - 1]}`;

  switch (tier) {
    case "Minimal":
      return areas
        ? `Overall, your answers suggest minimal symptom patterns over the past two weeks. Your ${areas} responses stood out slightly, so they may be worth gently keeping an eye on.`
        : "Overall, your answers suggest minimal symptom patterns over the past two weeks. Keep doing what helps you feel steady.";
    case "Mild":
      return `Your answers suggest mild symptom patterns overall, with ${areas || "a few areas"} showing up most. Many people move through stretches like this—small, consistent self-care steps can make a real difference.`;
    case "Moderate":
      return `Your answers suggest moderate symptom patterns, most noticeably in ${areas || "several areas"}. These experiences seem to be affecting a meaningful part of your days. Talking with a trusted adult, counselor, or doctor could help you sort out what’s going on.`;
    case "Elevated":
      return `Your answers suggest elevated symptom patterns, especially around ${areas || "several areas"}. This doesn’t mean something is wrong with you—but it does suggest you’re carrying a lot. Reaching out to a mental health professional soon is a caring next step.`;
  }
}

export function scoreQuiz(answers: Record<string, AnswerValue>): QuizReport {
  const domains: DomainResult[] = DOMAIN_ORDER.map((id) => {
    const score = QUIZ_QUESTIONS.filter((q) => q.domain === id).reduce(
      (sum, q) => sum + (answers[q.id] ?? 0),
      0,
    );
    return {
      domain: QUIZ_DOMAINS[id],
      score,
      max: DOMAIN_MAX_SCORE,
      percent: Math.round((score / DOMAIN_MAX_SCORE) * 100),
      tier: domainTier(score),
    };
  });

  const overallScore = domains.reduce((sum, d) => sum + d.score, 0);
  const tier = overallTier(overallScore);

  const ranked = [...domains]
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score || TIER_RANK[b.tier] - TIER_RANK[a.tier]);
  const notable = ranked.filter((d) => d.tier !== "Minimal");
  const topDomains = (notable.length > 0 ? notable : ranked).slice(0, 2);

  return {
    overallScore,
    overallMax: OVERALL_MAX_SCORE,
    overallPercent: Math.round((overallScore / OVERALL_MAX_SCORE) * 100),
    overallTier: tier,
    domains,
    topDomains,
    summary: buildSummary(tier, topDomains),
  };
}

export const TIER_BANDS: readonly {
  tier: SymptomTier;
  min: number;
  max: number;
  meaning: string;
}[] = [
  {
    tier: "Minimal",
    min: 0,
    max: 17,
    meaning: "Few symptoms showed up often. Day-to-day life seems mostly manageable.",
  },
  {
    tier: "Mild",
    min: 18,
    max: 32,
    meaning: "Some symptoms appear on several days. Worth noticing and supporting with self-care.",
  },
  {
    tier: "Moderate",
    min: 33,
    max: 48,
    meaning:
      "Symptoms show up regularly and may be affecting school, work, sleep, or relationships.",
  },
  {
    tier: "Elevated",
    min: 49,
    max: 72,
    meaning: "Symptoms are frequent across areas. Talking with a professional soon is recommended.",
  },
];

const QUESTION_IMPACT: Record<string, string> = {
  f1: "When attention slips this often, reading, lectures, and conversations can take twice the effort and leave you feeling behind.",
  f2: "Difficulty starting tasks often builds a cycle of pressure and guilt, even when you genuinely care about the outcome.",
  f3: "Losing track of deadlines and items can create constant low-level stress and make your days feel unpredictable.",
  f4: "Physical restlessness can make long classes, meetings, or study sessions feel draining rather than productive.",
  f5: "Frequent small mistakes from a wandering mind can chip away at confidence, even when you know the material.",
  f6: "Starting many things but finishing few can leave a growing pile of open loops that weighs on your energy.",
  a1: "Feeling on edge this often keeps your body in a state of alert, which can be tiring by the end of the day.",
  a2: "Worry that’s hard to switch off can crowd out rest, focus, and the things you’d normally enjoy.",
  a3: "Worrying about many different things at once can make even ordinary decisions feel heavy.",
  a4: "Not being able to relax—even with free time—means recovery time may not actually feel restful.",
  a5: "Restlessness that makes it hard to sit still often goes hand in hand with racing thoughts and tension.",
  a6: "A frequent sense that something awful might happen can make it harder to feel safe or settled day to day.",
  m1: "Losing interest in things you usually enjoy can quietly remove the activities that normally refuel you.",
  m2: "Feeling down or hopeless this often is important to talk about—it can color how you see yourself and your future.",
  m3: "Ongoing low energy, even after rest, can make small tasks feel big and reduce time for things that matter to you.",
  m4: "Harsh self-judgment can lower motivation and make it harder to ask for help when you need it.",
  m5: "Changes in appetite can affect energy, mood, and concentration across the whole day.",
  m6: "Feeling numb or that nothing matters is a signal worth sharing with someone you trust or a professional.",
  s1: "Poor or unrefreshing sleep affects nearly everything else—mood, focus, patience, and resilience to stress.",
  s2: "Feeling overwhelmed by your to-do list can make it hard to know where to start, which adds even more pressure.",
  s3: "Feeling emotionally used up is a common sign of burnout and suggests your demands are outpacing your recovery.",
  s4: "Physical stress signals like headaches or stomach upset are your body’s way of saying the load is high.",
  s5: "Falling behind on basics like meals and messages can create a snowball effect that’s hard to dig out of.",
  s6: "Snapping more easily often reflects a stretched-thin nervous system rather than who you really are.",
};

export const DISTRESS_ITEM_IDS: readonly string[] = ["m2", "m6", "a6", "s3"];

export interface AnsweredItem {
  question: QuizQuestion;
  value: AnswerValue;
  label: string;
  impact: string;
}

export interface DomainPatterns {
  domain: QuizDomain;
  items: AnsweredItem[];
}

function answerLabel(value: AnswerValue): string {
  return ANSWER_OPTIONS.find((o) => o.value === value)?.label ?? "Not answered";
}

export function answeredItems(answers: Record<string, AnswerValue>): AnsweredItem[] {
  return QUIZ_QUESTIONS.map((question) => {
    const value = answers[question.id] ?? 0;
    return {
      question,
      value,
      label: answerLabel(value),
      impact: QUESTION_IMPACT[question.id] ?? "",
    };
  });
}

export function answersByDomain(answers: Record<string, AnswerValue>): DomainPatterns[] {
  const items = answeredItems(answers);
  return DOMAIN_ORDER.map((id) => ({
    domain: QUIZ_DOMAINS[id],
    items: items.filter((i) => i.question.domain === id),
  }));
}

export function keySymptomPatterns(answers: Record<string, AnswerValue>): DomainPatterns[] {
  return answersByDomain(answers)
    .map((group) => ({
      domain: group.domain,
      items: group.items.filter((i) => i.value >= 2).sort((a, b) => b.value - a.value),
    }))
    .filter((group) => group.items.length > 0);
}

export function primaryDomain(report: QuizReport): DomainResult | null {
  const top = [...report.domains].sort((a, b) => b.score - a.score)[0];
  return top && top.score > 0 ? top : null;
}

export function domainInterpretation(
  result: DomainResult,
  answers: Record<string, AnswerValue>,
): string {
  const items = QUIZ_QUESTIONS.filter((q) => q.domain === result.domain.id);
  const frequent = items.filter((q) => (answers[q.id] ?? 0) >= 2).length;
  const daily = items.filter((q) => answers[q.id] === 3).length;
  const base = result.domain.insight[result.tier];

  let detail: string;
  if (frequent === 0) {
    detail = `None of the ${items.length} items in this area were marked at “more than half the days” or higher.`;
  } else {
    detail = `${frequent} of ${items.length} items here were marked at “more than half the days” or higher${
      daily > 0 ? `, including ${daily} marked “nearly every day”` : ""
    }.`;
  }

  const closing: Record<SymptomTier, string> = {
    Minimal: "Keep leaning on the routines that are working for you.",
    Mild: "Small, consistent habits can often keep this from building up.",
    Moderate: "It may help to try targeted strategies and talk with someone you trust.",
    Elevated: "This area deserves real attention—consider sharing it with a professional.",
  };

  return `${base} ${detail} ${closing[result.tier]}`;
}

export function isCrisisLevel(report: QuizReport, answers: Record<string, AnswerValue>): boolean {
  if (report.overallTier === "Elevated") return true;
  const mood = report.domains.find((d) => d.domain.id === "mood");
  if (mood?.tier === "Elevated") return true;
  return (
    answers["m2"] === 3 ||
    answers["m6"] === 3 ||
    DISTRESS_ITEM_IDS.filter((id) => (answers[id] ?? 0) >= 2).length >= 3
  );
}

export interface ActionStep {
  domainTitle: string;
  text: string;
}

const MAINTENANCE_STEPS: readonly string[] = [
  "Keep a regular sleep and wake time—it’s one of the strongest protectors of mood and focus.",
  "Move your body for 20–30 minutes most days, even as a walk.",
  "Check in with yourself weekly using the Daily check-in so you notice changes early.",
  "Stay connected: one meaningful conversation a week with a friend or family member goes a long way.",
];

export function actionPlan(report: QuizReport): ActionStep[] {
  const ranked = [...report.domains].filter((d) => d.score > 0).sort((a, b) => b.score - a.score);
  const notable = ranked.filter((d) => d.tier !== "Minimal").slice(0, 2);

  if (notable.length === 0) {
    return MAINTENANCE_STEPS.map((text) => ({ domainTitle: "Maintenance", text }));
  }

  const [first, second] = notable;
  const steps: ActionStep[] = first!.domain.suggestions.map((text) => ({
    domainTitle: first!.domain.shortTitle,
    text,
  }));

  if (second) {
    second.domain.suggestions
      .slice(0, 2)
      .forEach((text) => steps.push({ domainTitle: second.domain.shortTitle, text }));
  } else {
    steps.push({ domainTitle: "General", text: MAINTENANCE_STEPS[0]! });
  }

  if (report.overallTier === "Moderate" || report.overallTier === "Elevated") {
    steps.splice(Math.min(steps.length, 5), steps.length, {
      domainTitle: "Professional support",
      text: "Book a conversation with a counselor, doctor, or mental health professional and bring this report with you.",
    });
  }

  return steps.slice(0, 6);
}

export function buildReportText(
  report: QuizReport,
  answers: Record<string, AnswerValue>,
  options: { includeAnswers?: boolean } = {},
): string {
  const date = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const primary = primaryDomain(report);
  const lines: string[] = [
    "MindBridge — Mental Health Self-Check Results",
    `Date: ${date}`,
    "",
    `Overall: ${report.overallTier} symptom patterns (${report.overallScore} / ${report.overallMax})`,
    primary
      ? `Primary area noted: ${primary.domain.shortTitle}`
      : "Primary area noted: none stood out",
    "",
    "Domain breakdown:",
    ...report.domains.map((d) => `- ${d.domain.title}: ${d.score} / ${d.max} (${d.tier})`),
  ];

  const patterns = keySymptomPatterns(answers);
  lines.push("", "Key symptom patterns (more than half the days or more):");
  if (patterns.length === 0) {
    lines.push("- None reported at high frequency.");
  } else {
    patterns.forEach((group) => {
      group.items.forEach((i) =>
        lines.push(`- [${group.domain.shortTitle}] ${i.question.text} — ${i.label}`),
      );
    });
  }

  lines.push("", "Suggested next steps:");
  actionPlan(report).forEach((s) => lines.push(`- ${s.text}`));

  if (options.includeAnswers) {
    lines.push("", "All answers:");
    answersByDomain(answers).forEach((group) => {
      lines.push(`${group.domain.title}`);
      group.items.forEach((i) => lines.push(`  • ${i.question.text} — ${i.label} (${i.value})`));
    });
  }

  lines.push(
    "",
    "This is an educational self-check, not a diagnosis. Please share it with a qualified mental health professional.",
  );
  return lines.join("\n");
}

export const SAVED_RESULT_STORAGE_KEY = "mindbridge.screening.latest";

export interface SavedScreeningResult {
  savedAt: string;
  overallScore: number;
  overallMax: number;
  overallTier: SymptomTier;
  domains: { id: QuizDomainId; score: number; max: number; tier: SymptomTier }[];
  answers: Record<string, AnswerValue>;
}

export function saveScreeningResult(
  report: QuizReport,
  answers: Record<string, AnswerValue>,
): SavedScreeningResult {
  const snapshot: SavedScreeningResult = {
    savedAt: new Date().toISOString(),
    overallScore: report.overallScore,
    overallMax: report.overallMax,
    overallTier: report.overallTier,
    domains: report.domains.map((d) => ({
      id: d.domain.id,
      score: d.score,
      max: d.max,
      tier: d.tier,
    })),
    answers: { ...answers },
  };
  window.localStorage.setItem(SAVED_RESULT_STORAGE_KEY, JSON.stringify(snapshot));
  return snapshot;
}
