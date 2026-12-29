import { ANSWER_OPTIONS, QUIZ_QUESTIONS, type AnswerValue } from "@/lib/screening-quiz";

export type { AnswerValue } from "@/lib/screening-quiz";

export type ScreeningMode = "quick" | "comprehensive";

export interface ScreeningDomain {
  id: string;
  title: string;
  shortTitle: string;
}

export interface ScreeningQuestion {
  id: string;
  domainId: string;
  text: string;
  impact: string;
}

export interface ScreeningTest {
  id: string;
  name: string;
  description: string;
  icon: "heart" | "anxiety" | "focus" | "stress" | "wellness";
  domains: readonly ScreeningDomain[];
  quickQuestions: readonly ScreeningQuestion[];
  comprehensiveQuestions: readonly ScreeningQuestion[];
  recommendations: readonly string[];
}

export interface ScreeningDomainResult {
  domain: ScreeningDomain;
  score: number;
  max: number;
  percent: number;
  tier: SymptomTier;
}

export interface ScreeningReportData {
  test: ScreeningTest;
  mode: ScreeningMode;
  overallScore: number;
  overallMax: number;
  overallPercent: number;
  overallTier: SymptomTier;
  domains: ScreeningDomainResult[];
  topDomains: ScreeningDomainResult[];
  summary: string;
}

export type SymptomTier = "Minimal" | "Mild" | "Moderate" | "Elevated";

const question = (
  id: string,
  domainId: string,
  text: string,
  impact: string,
): ScreeningQuestion => ({ id, domainId, text, impact });

const depressionDomains: readonly ScreeningDomain[] = [
  { id: "interest", title: "Interest & Motivation", shortTitle: "Interest & motivation" },
  { id: "low-mood", title: "Low Mood & Outlook", shortTitle: "Low mood & outlook" },
  { id: "self-worth", title: "Self-Worth & Connection", shortTitle: "Self-worth & connection" },
  { id: "daily-impact", title: "Daily Impact", shortTitle: "Daily impact" },
];

const anxietyDomains: readonly ScreeningDomain[] = [
  { id: "worry", title: "Persistent Worry", shortTitle: "Persistent worry" },
  { id: "tension", title: "Physical Tension", shortTitle: "Physical tension" },
  { id: "restlessness", title: "Restlessness & Control", shortTitle: "Restlessness" },
  { id: "avoidance", title: "Avoidance & Daily Impact", shortTitle: "Avoidance & impact" },
];

const adhdDomains: readonly ScreeningDomain[] = [
  { id: "inattention", title: "Inattention", shortTitle: "Inattention" },
  { id: "executive", title: "Executive Function", shortTitle: "Executive function" },
  { id: "impulse", title: "Restlessness & Impulsivity", shortTitle: "Restlessness & impulse" },
  { id: "impact", title: "Daily Impact", shortTitle: "Daily impact" },
];

const stressDomains: readonly ScreeningDomain[] = [
  { id: "overload", title: "Overload & Burnout", shortTitle: "Overload & burnout" },
  { id: "sleep", title: "Sleep Quality", shortTitle: "Sleep quality" },
  { id: "recovery", title: "Recovery & Boundaries", shortTitle: "Recovery & boundaries" },
  { id: "physical", title: "Physical Stress", shortTitle: "Physical stress" },
];

const wellnessDomains: readonly ScreeningDomain[] = [
  { id: "mood", title: "Mood & Motivation", shortTitle: "Mood & motivation" },
  { id: "anxiety", title: "Anxiety & Worry", shortTitle: "Anxiety & worry" },
  { id: "focus", title: "Focus & Attention", shortTitle: "Focus & attention" },
  { id: "stress", title: "Stress, Sleep & Burnout", shortTitle: "Stress, sleep & burnout" },
];

const depressionComprehensive: readonly ScreeningQuestion[] = [
  question("dep-c1", "interest", "Had little interest or pleasure in activities you usually enjoy?", "Reduced interest can quietly remove the routines that usually help you recharge."),
  question("dep-c2", "interest", "Found it hard to feel motivated to begin ordinary tasks?", "Low motivation can make small responsibilities feel disproportionately large."),
  question("dep-c3", "interest", "Felt detached from hobbies, friendships, or interests?", "Feeling detached may make it harder to get the connection and enjoyment you need."),
  question("dep-c4", "interest", "Noticed that enjoyable moments felt less rewarding than usual?", "A muted sense of reward is worth noticing, especially when it continues across several days."),
  question("dep-c5", "interest", "Put off activities that usually give you a sense of purpose?", "Avoiding meaningful activities can deepen the cycle of low energy and disconnection."),
  question("dep-c6", "interest", "Felt as though your days lacked meaning or direction?", "A sense of direction can become harder to find during low periods."),
  question("dep-c7", "low-mood", "Felt down, low, or emotionally heavy?", "Persistent low mood deserves care and a conversation with someone you trust."),
  question("dep-c8", "low-mood", "Felt hopeless about how things might improve?", "Hopeless thoughts can feel convincing but are important to share rather than carry alone."),
  question("dep-c9", "low-mood", "Cried or felt close to tears more often than usual?", "Frequent emotional release can be a sign that the load is becoming difficult to carry."),
  question("dep-c10", "low-mood", "Had difficulty imagining a positive future?", "Difficulty seeing ahead is commonly linked with low mood and deserves gentle support."),
  question("dep-c11", "low-mood", "Felt emotionally flat or unable to feel much at all?", "Emotional numbness can be exhausting and is worth discussing with a professional."),
  question("dep-c12", "low-mood", "Wished the day would pass quickly or felt unable to face it?", "Wishing for the day to disappear can indicate that daily demands feel overwhelming."),
  question("dep-c13", "self-worth", "Been harshly critical of yourself or felt you had let others down?", "Harsh self-judgment can reduce motivation and make asking for support feel harder."),
  question("dep-c14", "self-worth", "Felt unwanted, lonely, or disconnected even around other people?", "Loneliness can persist even when you are not physically alone."),
  question("dep-c15", "self-worth", "Avoided reaching out because you feared being a burden?", "Avoiding support because of perceived burden can increase isolation."),
  question("dep-c16", "self-worth", "Felt guilty or blamed yourself for things outside your control?", "Persistent guilt can weigh heavily and distort an otherwise balanced view of events."),
  question("dep-c17", "self-worth", "Felt that others would be better off without you?", "This is a serious sign to reach out for immediate support from someone you trust or a crisis line."),
  question("dep-c18", "self-worth", "Found it hard to accept warmth or kindness from others?", "Difficulty receiving support can make it harder to recover from a low period."),
  question("dep-c19", "daily-impact", "Had trouble concentrating on reading, conversations, or decisions?", "Low mood can make attention and decision-making take extra effort."),
  question("dep-c20", "daily-impact", "Felt tired even after sleeping or resting?", "Persistent tiredness can affect every part of daily functioning."),
  question("dep-c21", "daily-impact", "Changed your eating or appetite noticeably?", "Appetite changes can affect energy and make low mood harder to manage."),
  question("dep-c22", "daily-impact", "Found it hard to complete school, work, or household tasks?", "Ongoing difficulty completing basics is a meaningful sign that support may help."),
  question("dep-c23", "daily-impact", "Withdrawn from family, friends, or usual routines?", "Withdrawal can reduce the support and structure that help mood recover."),
  question("dep-c24", "daily-impact", "Felt that getting through the day required unusually strong effort?", "When ordinary days require unusually strong effort, practical and emotional support matters."),
];

const anxietyComprehensive: readonly ScreeningQuestion[] = [
  question("anx-c1", "worry", "Felt nervous, anxious, or on edge?", "Ongoing nervousness keeps the body on alert and can be tiring."),
  question("anx-c2", "worry", "Been unable to stop or control worrying?", "Worry that is hard to switch off can crowd out rest and enjoyment."),
  question("anx-c3", "worry", "Worried too much about many different things?", "Multiple worries can make ordinary decisions feel unusually heavy."),
  question("anx-c4", "worry", "Anticipated the worst outcome even when a situation was uncertain?", "Catastrophic anticipation can intensify anxiety before events occur."),
  question("anx-c5", "worry", "Replayed conversations or decisions in your mind?", "Repeated mental rehearsal may make it difficult to feel settled."),
  question("anx-c6", "worry", "Had trouble concentrating because of worry?", "Worry can take working memory away from school, work, or relationships."),
  question("anx-c7", "tension", "Had tense muscles, jaw clenching, or a stiff neck?", "Physical tension is a common way anxiety is carried in the body."),
  question("anx-c8", "tension", "Experienced butterflies, nausea, or stomach discomfort with worry?", "Stomach discomfort may be linked with a highly activated stress response."),
  question("anx-c9", "tension", "Felt your heart race or breathing become shallow?", "Physical arousal can make a stressful moment feel more threatening."),
  question("anx-c10", "tension", "Felt shaky, sweaty, or dizzy when anxious?", "Frequent physical symptoms can increase fear of the next anxious episode."),
  question("anx-c11", "tension", "Had headaches or other aches that seemed worse with stress?", "Stress-related aches can compound worry and reduce recovery."),
  question("anx-c12", "tension", "Found it difficult to relax your body even during quiet time?", "When the body stays on alert, rest may not feel restorative."),
  question("anx-c13", "restlessness", "Felt restless or found it hard to sit still?", "Restlessness can make long meetings, classes, or quiet tasks draining."),
  question("anx-c14", "restlessness", "Felt the need to keep busy to avoid uncomfortable thoughts?", "Constant activity may provide short relief but limit opportunities to process worry."),
  question("anx-c15", "restlessness", "Had racing thoughts that were hard to slow down?", "Racing thoughts can make sleep and concentration especially difficult."),
  question("anx-c16", "restlessness", "Snapped or felt irritable when worried?", "Anxiety can narrow patience and make interactions feel more intense."),
  question("anx-c17", "restlessness", "Felt a sudden urge to escape or leave situations?", "Escape urges can become more frequent if anxiety is not addressed."),
  question("anx-c18", "restlessness", "Found it hard to feel in control of anxious reactions?", "Feeling out of control can make worry seem more unpredictable."),
  question("anx-c19", "avoidance", "Avoided places, tasks, or conversations because of worry?", "Avoidance can provide quick relief while gradually shrinking your routines."),
  question("anx-c20", "avoidance", "Needed reassurance repeatedly before feeling able to act?", "Repeated reassurance seeking can temporarily ease anxiety but often keeps uncertainty alive."),
  question("anx-c21", "avoidance", "Delayed decisions because you feared making the wrong choice?", "Anxiety can make decisions feel riskier and more exhausting than they need to be."),
  question("anx-c22", "avoidance", "Felt anxious enough to affect sleep, school, work, or relationships?", "Anxiety affecting major life areas is a clear reason to seek support."),
  question("anx-c23", "avoidance", "Kept checking, planning, or preparing to prevent something bad happening?", "Excessive checking can consume time and reinforce worry."),
  question("anx-c24", "avoidance", "Felt afraid of losing control or fainting in anxious moments?", "Fear of intense symptoms can itself become a source of further anxiety."),
];

const adhdComprehensive: readonly ScreeningQuestion[] = [
  question("adh-c1", "inattention", "Had trouble sustaining attention during reading, meetings, or conversations?", "Attention slipping often makes ordinary tasks take more effort."),
  question("adh-c2", "inattention", "Made careless mistakes because details escaped your attention?", "Small errors can chip away at confidence even when you understand the task."),
  question("adh-c3", "inattention", "Lost your place or missed key parts of instructions?", "Missing instructions can create a cycle of repetition and frustration."),
  question("adh-c4", "inattention", "Forgot names, appointments, errands, or where you put items?", "Frequent forgetfulness can make daily life feel unpredictable."),
  question("adh-c5", "inattention", "Found your mind wandering even when you wanted to stay focused?", "A wandering mind can make sustained attention feel unusually effortful."),
  question("adh-c6", "inattention", "Drifted away from tasks and begun something unrelated?", "Task switching can leave several open loops and little sense of completion."),
  question("adh-c7", "executive", "Put off starting tasks even when they were important?", "Difficulty starting can reflect executive-load pressure rather than lack of caring."),
  question("adh-c8", "executive", "Struggled to organize steps, materials, or priorities?", "Disorganization can make even clear tasks feel overwhelming."),
  question("adh-c9", "executive", "Found it hard to estimate how long tasks would take?", "Poor time estimation can lead to repeated deadline pressure."),
  question("adh-c10", "executive", "Left tasks unfinished or moved on before completing them?", "Unfinished tasks can build mental clutter and guilt."),
  question("adh-c11", "executive", "Lost track of time and missed planned routines?", "Time blindness can disrupt sleep, meals, study, and relationships."),
  question("adh-c12", "executive", "Felt blocked by too many choices or steps?", "High task complexity can create a freeze response even when motivation exists."),
  question("adh-c13", "impulse", "Felt physically restless or fidgety?", "Restlessness can make quiet or seated activities especially difficult."),
  question("adh-c14", "impulse", "Interrupted people or spoken before a thought was finished?", "Impulsive speech can strain relationships even when intent is not harmful."),
  question("adh-c15", "impulse", "Made decisions quickly before considering consequences?", "Quick decisions may create avoidable pressure and regret."),
  question("adh-c16", "impulse", "Reached for a phone, snack, or distraction without intending to?", "Automatic distractions can make it harder to stay on a chosen task."),
  question("adh-c17", "impulse", "Struggled to wait your turn or tolerate delays?", "Low tolerance for delay can heighten frustration in everyday situations."),
  question("adh-c18", "impulse", "Changed plans or activities suddenly?", "Frequent switching can make routines difficult to sustain."),
  question("adh-c19", "impact", "Had to work much harder than others to keep up?", "Extra effort can lead to exhaustion even when outcomes appear similar."),
  question("adh-c20", "impact", "Received feedback that you seemed distracted or unreliable?", "Repeated feedback can damage confidence and should be discussed with context."),
  question("adh-c21", "impact", "Missed deadlines or appointments despite reminders?", "Missed commitments can create stress at school, work, and home."),
  question("adh-c22", "impact", "Felt frustration or shame after losing focus?", "Self-blame can deepen avoidance and make support harder to seek."),
  question("adh-c23", "impact", "Had difficulty balancing several responsibilities?", "Multiple demands can overwhelm working memory and planning systems."),
  question("adh-c24", "impact", "Felt that your attention problems were affecting relationships?", "Attention patterns affecting relationships are worth exploring with a professional."),
];

const stressComprehensive: readonly ScreeningQuestion[] = [
  question("str-c1", "overload", "Felt overwhelmed by everything you needed to get done?", "Feeling overloaded makes it harder to know where to begin."),
  question("str-c2", "overload", "Felt emotionally drained or used up?", "Emotional depletion is a common sign that demands are outpacing recovery."),
  question("str-c3", "overload", "Found responsibilities piling up faster than you could handle them?", "A growing backlog can create a cycle of pressure and avoidance."),
  question("str-c4", "overload", "Felt detached or less caring about work or daily responsibilities?", "Detachment can be a protective response to sustained overwhelm."),
  question("str-c5", "overload", "Had difficulty recovering after a demanding day?", "When recovery does not happen, stress accumulates across days."),
  question("str-c6", "overload", "Felt irritable or snapped at people more easily?", "Irritability often reflects a stretched-thin nervous system."),
  question("str-c7", "sleep", "Had trouble falling asleep?", "Difficulty falling asleep can extend the stress response into the night."),
  question("str-c8", "sleep", "Woken during the night and struggled to return to sleep?", "Interrupted sleep can reduce restoration and next-day resilience."),
  question("str-c9", "sleep", "Woken earlier than planned and felt unable to rest?", "Early waking may leave the body short of the rest it needs."),
  question("str-c10", "sleep", "Woken feeling unrested or exhausted?", "Unrefreshing sleep can affect mood, focus, patience, and energy."),
  question("str-c11", "sleep", "Used sleep or screens late at night to escape stress?", "Late-night escape routines can temporarily soothe stress while disrupting rest."),
  question("str-c12", "sleep", "Had vivid or stressful dreams that affected rest?", "Stressful dreams may reflect continued mental activation during sleep."),
  question("str-c13", "recovery", "Skipped breaks, meals, movement, or connection while busy?", "Skipping recovery basics can make strain accumulate faster."),
  question("str-c14", "recovery", "Said yes to demands even when you were already stretched?", "Weak boundaries can leave little room for recovery."),
  question("str-c15", "recovery", "Felt guilty when trying to rest or slow down?", "Rest guilt can keep stress active even during time off."),
  question("str-c16", "recovery", "Had trouble switching off from work or responsibilities?", "Difficulty switching off prevents the nervous system from settling."),
  question("str-c17", "recovery", "Postponed something restorative because of deadlines?", "Repeated postponement of recovery can deepen exhaustion."),
  question("str-c18", "recovery", "Felt unable to ask for help or delegate?", "Trying to carry everything alone can amplify overwhelm."),
  question("str-c19", "physical", "Experienced headaches, tight muscles, or stomach upset?", "Physical stress signals can appear when demands remain high."),
  question("str-c20", "physical", "Felt tense or unable to keep your body settled?", "A tense body can make it harder to notice or create rest."),
  question("str-c21", "physical", "Noticed shallow breathing or a racing heart during stress?", "Physical arousal can make stressful situations feel more urgent."),
  question("str-c22", "physical", "Felt exhausted despite not completing much?", "Exhaustion without visible output can still reflect significant mental load."),
  question("str-c23", "physical", "Had lower patience, tolerance, or energy in the evening?", "Reduced evening reserves can affect relationships and sleep."),
  question("str-c24", "physical", "Felt that stress was affecting your physical health?", "Stress affecting physical health is a reason to talk with a health professional."),
];

const wellnessComprehensive: readonly ScreeningQuestion[] = QUIZ_QUESTIONS.map((item, index) =>
  question(
    `wel-c${index + 1}`,
    item.domain,
    item.text,
    "This pattern can affect energy, focus, mood, or the ability to recover across daily life.",
  ),
);

const makeQuick = (testId: string, domains: readonly ScreeningDomain[], items: readonly [string, string, string][]) =>
  items.map(([domainId, text, impact], index) =>
    question(`${testId}-q${index + 1}`, domainId, text, impact),
  );

const depressionQuick = makeQuick("dep", depressionDomains, [
  ["interest", "Had little interest or pleasure in activities you usually enjoy?", "Reduced interest can make routines feel less rewarding."],
  ["low-mood", "Felt down, low, or emotionally heavy?", "Persistent low mood deserves care and support."],
  ["low-mood", "Felt hopeless about how things might improve?", "Hopeless thoughts are important to share rather than carry alone."],
  ["self-worth", "Been harshly critical of yourself or felt you had let others down?", "Harsh self-judgment can make support feel harder to seek."],
  ["self-worth", "Felt unwanted, lonely, or disconnected?", "Loneliness can persist even around other people."],
  ["daily-impact", "Had trouble concentrating or completing everyday tasks?", "Low mood can make attention and daily tasks take extra effort."],
  ["daily-impact", "Felt tired even after sleeping or resting?", "Persistent tiredness can affect every part of daily functioning."],
]);

const anxietyQuick = makeQuick("anx", anxietyDomains, [
  ["worry", "Felt nervous, anxious, or on edge?", "Ongoing nervousness keeps the body on alert and can be tiring."],
  ["worry", "Been unable to stop or control worrying?", "Worry that is hard to switch off can crowd out rest and enjoyment."],
  ["tension", "Had tense muscles or felt physically on edge?", "Physical tension is a common way anxiety is carried in the body."],
  ["restlessness", "Felt restless or found it hard to sit still?", "Restlessness can make quiet or seated tasks draining."],
  ["restlessness", "Had racing thoughts that were hard to slow down?", "Racing thoughts can make sleep and concentration difficult."],
  ["avoidance", "Avoided places, tasks, or conversations because of worry?", "Avoidance can gradually shrink routines and support."],
  ["avoidance", "Felt anxious enough to affect sleep, work, school, or relationships?", "Anxiety affecting major life areas is a clear reason to seek support."],
]);

const adhdQuick = makeQuick("adh", adhdDomains, [
  ["inattention", "Had trouble sustaining attention during reading, meetings, or conversations?", "Attention slipping makes ordinary tasks take more effort."],
  ["inattention", "Forgot names, appointments, errands, or where you put items?", "Frequent forgetfulness can make daily life feel unpredictable."],
  ["executive", "Put off starting tasks even when they were important?", "Difficulty starting can reflect executive-load pressure."],
  ["executive", "Struggled to organize steps, materials, or priorities?", "Disorganization can make clear tasks feel overwhelming."],
  ["impulse", "Felt physically restless or fidgety?", "Restlessness can make quiet or seated activities difficult."],
  ["impulse", "Made decisions quickly before considering consequences?", "Quick decisions may create avoidable pressure and regret."],
  ["impact", "Felt that attention or follow-through was affecting daily life?", "Repeated attention problems affecting daily life deserve support."],
]);

const stressQuick = makeQuick("str", stressDomains, [
  ["overload", "Felt overwhelmed by everything you needed to get done?", "Feeling overloaded makes it harder to know where to begin."],
  ["overload", "Felt emotionally drained or used up?", "Emotional depletion suggests demands are outpacing recovery."],
  ["sleep", "Had trouble falling asleep or staying asleep?", "Poor sleep can extend stress into the next day."],
  ["sleep", "Woken feeling unrested or exhausted?", "Unrefreshing sleep affects mood, focus, patience, and energy."],
  ["recovery", "Skipped breaks or recovery time because of demands?", "Skipping recovery basics allows strain to accumulate."],
  ["recovery", "Had trouble switching off from work or responsibilities?", "Difficulty switching off prevents the nervous system from settling."],
  ["physical", "Experienced headaches, tight muscles, or stomach upset?", "Physical stress signals can appear when demands remain high."],
]);

const wellnessQuick = makeQuick("wel", wellnessDomains, [
  ["mood", "Had little interest or pleasure in doing things you usually enjoy?", "Reduced interest can remove routines that help you recharge."],
  ["anxiety", "Felt nervous, anxious, or on edge?", "Ongoing nervousness keeps the body on alert and can be tiring."],
  ["focus", "Had trouble keeping your attention on tasks or conversations?", "Attention slipping makes ordinary tasks take more effort."],
  ["stress", "Felt overwhelmed by everything you needed to get done?", "Feeling overloaded makes it harder to know where to begin."],
  ["stress", "Had trouble sleeping or waking up rested?", "Poor sleep affects mood, focus, patience, and resilience."],
  ["mood", "Felt down, low, or hopeless?", "Persistent low mood deserves care and conversation."],
  ["focus", "Found it hard to get started or finish tasks?", "Difficulty starting or finishing can build pressure and guilt."],
]);

export const SCREENING_TESTS: readonly ScreeningTest[] = [
  {
    id: "depression",
    name: "Depression & Mood Screening",
    description: "Emotional low points, motivation, interest, and daily energy patterns.",
    icon: "heart",
    domains: depressionDomains,
    quickQuestions: depressionQuick,
    comprehensiveQuestions: depressionComprehensive,
    recommendations: [
      "Choose one small enjoyable or meaningful activity and schedule it this week.",
      "Share how you have been feeling with one trusted person.",
      "Keep a regular wake-up time and get a little daylight early in the day.",
      "If low mood lasts several weeks or feels hard to manage, contact a counselor or doctor.",
    ],
  },
  {
    id: "anxiety",
    name: "Anxiety & Worry Screening",
    description: "Persistent worry, physical tension, restlessness, and overthinking patterns.",
    icon: "anxiety",
    domains: anxietyDomains,
    quickQuestions: anxietyQuick,
    comprehensiveQuestions: anxietyComprehensive,
    recommendations: [
      "Try slow breathing: inhale for 4 seconds and exhale for 6 for two minutes.",
      "Write worries down in a short daily worry window, then close the notebook.",
      "Use grounding through five things you can see, four you can feel, and three you can hear.",
      "If worry keeps affecting daily life, consider talking with a counselor or doctor.",
    ],
  },
  {
    id: "adhd",
    name: "ADHD & Focus Screening",
    description: "Attention span, task initiation, forgetfulness, impulsivity, and executive function.",
    icon: "focus",
    domains: adhdDomains,
    quickQuestions: adhdQuick,
    comprehensiveQuestions: adhdComprehensive,
    recommendations: [
      "Break one important task into 10–15 minute blocks with a timed break.",
      "Keep tomorrow’s first task written down where you will see it.",
      "Use one place for reminders and appointments, with alerts for commitments.",
      "If attention patterns began early in life and affect daily life, ask a doctor about an evaluation.",
    ],
  },
  {
    id: "stress",
    name: "Stress, Burnout & Sleep Screening",
    description: "Mental exhaustion, overwhelm, recovery, and sleep quality patterns.",
    icon: "stress",
    domains: stressDomains,
    quickQuestions: stressQuick,
    comprehensiveQuestions: stressComprehensive,
    recommendations: [
      "Keep a consistent wake-up time and create a 30-minute wind-down before bed.",
      "Choose one demand you can delay, delegate, or drop this week.",
      "Protect short recovery breaks for water, stretching, fresh air, or silence.",
      "If exhaustion or poor sleep persists, speak with a health or mental health professional.",
    ],
  },
  {
    id: "wellness",
    name: "General Mental Wellness Check",
    description: "Holistic check across mood, anxiety, focus, and stress combined.",
    icon: "wellness",
    domains: wellnessDomains,
    quickQuestions: wellnessQuick,
    comprehensiveQuestions: wellnessComprehensive,
    recommendations: [
      "Keep a regular sleep and wake time and get daylight in the morning.",
      "Move your body for 20–30 minutes most days, even as a walk.",
      "Check in weekly using the Daily check-in so changes are easier to notice.",
      "Stay connected: share how you are doing with someone you trust.",
    ],
  },
];

export function getScreeningTest(id: string): ScreeningTest | undefined {
  return SCREENING_TESTS.find((test) => test.id === id);
}

export function getQuestions(test: ScreeningTest, mode: ScreeningMode): readonly ScreeningQuestion[] {
  return mode === "quick" ? test.quickQuestions : test.comprehensiveQuestions;
}

export function answerLabel(value: AnswerValue): string {
  return ANSWER_OPTIONS.find((option) => option.value === value)?.label ?? "Not answered";
}

export function tierForScore(score: number, max: number): SymptomTier {
  const ratio = max === 0 ? 0 : score / max;
  if (ratio <= 0.25) return "Minimal";
  if (ratio <= 0.5) return "Mild";
  if (ratio <= 0.75) return "Moderate";
  return "Elevated";
}

export function scoreScreening(
  test: ScreeningTest,
  mode: ScreeningMode,
  answers: Record<string, AnswerValue>,
): ScreeningReportData {
  const questions = getQuestions(test, mode);
  const max = questions.length * 3;
  const domains = test.domains.map((domain) => {
    const domainQuestions = questions.filter((item) => item.domainId === domain.id);
    const score = domainQuestions.reduce((sum, item) => sum + (answers[item.id] ?? 0), 0);
    const domainMax = domainQuestions.length * 3;
    return {
      domain,
      score,
      max: domainMax,
      percent: domainMax ? Math.round((score / domainMax) * 100) : 0,
      tier: tierForScore(score, domainMax),
    };
  });
  const overallScore = domains.reduce((sum, domain) => sum + domain.score, 0);
  const overallTier = tierForScore(overallScore, max);
  const topDomains = [...domains]
    .filter((domain) => domain.score > 0)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 2);
  const areaText =
    topDomains.length === 0
      ? "No single area stood out"
      : topDomains.map((item) => item.domain.shortTitle.toLowerCase()).join(" and ");
  const summary =
    overallTier === "Minimal"
      ? `Overall, your answers suggest minimal symptom patterns over the past two weeks. ${areaText} may still be worth gently keeping an eye on.`
      : `Your answers suggest ${overallTier.toLowerCase()} symptom patterns overall, with ${areaText} showing up most. These patterns are an invitation to notice, care for yourself, and seek support if they persist or affect daily life.`;

  return {
    test,
    mode,
    overallScore,
    overallMax: max,
    overallPercent: Math.round((overallScore / max) * 100),
    overallTier,
    domains,
    topDomains,
    summary,
  };
}

export function keyPatterns(
  test: ScreeningTest,
  mode: ScreeningMode,
  answers: Record<string, AnswerValue>,
) {
  return getQuestions(test, mode)
    .filter((item) => (answers[item.id] ?? 0) >= 2)
    .map((item) => ({ question: item, value: answers[item.id]!, label: answerLabel(answers[item.id]!) }))
    .sort((a, b) => b.value - a.value);
}

export function saveScreeningResult(
  report: ScreeningReportData,
  answers: Record<string, AnswerValue>,
) {
  const snapshot = {
    savedAt: new Date().toISOString(),
    testId: report.test.id,
    testName: report.test.name,
    mode: report.mode,
    overallScore: report.overallScore,
    overallMax: report.overallMax,
    overallTier: report.overallTier,
    answers: { ...answers },
  };
  window.localStorage.setItem("mindbridge.screening.latest", JSON.stringify(snapshot));
  return snapshot;
}
