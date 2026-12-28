import type { ChatThread, GuestCheckIn } from "./guest-data";
import { assessTextSafety } from "./triage";

export type SymptomSeverity = "Mild" | "Moderate" | "Severe";

export type SymptomCategory =
  | "Sleep & Circadian"
  | "Anxiety & Autonomic"
  | "Mood & Motivation"
  | "Trauma & Hypervigilance"
  | "Attention & Executive"
  | "Sensory & Social"
  | "Safety & Crisis";

export interface ExtractedSymptomRecord {
  id: string;
  label: string;
  category: SymptomCategory;
  severity: SymptomSeverity;
  mentions: number;
  threadIds: string[];
  threadTitles: string[];
  latestEvidence: string;
  firstNotedAt: string;
  lastNotedAt: string;
}

export interface ExtractedEventTrigger {
  id: string;
  title: string;
  category:
    | "Traumatic / Distressing Event"
    | "Academic / Performance Strain"
    | "Peer Bullying / Social Stress"
    | "Loss / Grief"
    | "Family / Home Tension";
  behavioralImpact: string;
  evidence: string;
  threadTitle: string;
  notedAt: string;
}

export interface ClinicalScreeningConsideration {
  id: string;
  title: string;
  priority: "High" | "Moderate" | "Explore";
  matchingSignals: string[];
  linkedEvents: string[];
  rationale: string;
  clinicianQuestions: string[];
}

export interface ThreadTimelineNote {
  threadId: string;
  threadTitle: string;
  updatedAt: string;
  messageCount: number;
  summary: string;
  topSymptoms: string[];
}

export interface MedicalHistoryReport {
  updatedAt: string;
  sourceFingerprint: string;
  analyzedThreadCount: number;
  analyzedMessageCount: number;
  synthesisSource: "local-clinical-parser" | "gemini-clinical-intake";
  chiefPresentation: string;
  behavioralChanges: string[];
  symptoms: ExtractedSymptomRecord[];
  eventsAndTriggers: ExtractedEventTrigger[];
  clinicalConsiderations: ClinicalScreeningConsideration[];
  timelineProgression: ThreadTimelineNote[];
  clinicianTakeaways: string[];
}

export interface AiClinicalSynthesisPatch {
  chiefPresentation?: string;
  behavioralChanges?: string[];
  clinicianTakeaways?: string[];
  additionalSymptoms?: {
    label: string;
    category?: SymptomCategory;
    severity?: SymptomSeverity;
    evidence?: string;
  }[];
  additionalEvents?: {
    title: string;
    behavioralImpact: string;
    evidence?: string;
  }[];
  additionalConsiderations?: {
    title: string;
    priority?: "High" | "Moderate" | "Explore";
    rationale: string;
    clinicianQuestions?: string[];
  }[];
}

interface SymptomRule {
  id: string;
  label: string;
  category: SymptomCategory;
  regex: RegExp;
  severeHintRegex?: RegExp;
  baseWeight: number;
}

const SYMPTOM_RULES: readonly SymptomRule[] = [
  {
    id: "crisis-ideation",
    label: "Self-Harm / Acute Crisis Distress",
    category: "Safety & Crisis",
    regex:
      /\b(suicid(e|al)|hurt myself|kill myself|end my life|want to die|self[- ]?harm|mar jaana|jeene ka mann nahi)\b/i,
    baseWeight: 3,
  },
  {
    id: "trauma-hypervigilance",
    label: "Trauma Flashbacks, Nightmares & Hypervigilance",
    category: "Trauma & Hypervigilance",
    regex:
      /\b(flashbacks?|nightmares?|ptsd|traum(a|atic)|haunted by|can'?t unsee|keep picturing|always on edge|startl(e|ed|ing)|hypervigilan|looking over my shoulder|triggered by|unsafe around)\b/i,
    severeHintRegex:
      /\b(every night|can'?t stop picturing|reliving|panic every time|ptsd|flashbacks?)\b/i,
    baseWeight: 2,
  },
  {
    id: "insomnia-sleep",
    label: "Insomnia & Sleep-Wake Disturbance",
    category: "Sleep & Circadian",
    regex:
      /\b(insomnia|can'?t sleep|couldn'?t sleep|haven'?t slept|didn'?t sleep|waking up|wake up at \d|neend nahi|raat bhar|sleepless|poor sleep|sleeping (?:only )?[0-5]\s*(?:h|hrs|hours)|tired all day|exhausted|sleep deprived)\b/i,
    severeHintRegex:
      /\b(weeks|every night|days without|insomnia|for nights|only [1-4]\s*(?:h|hrs|hours))\b/i,
    baseWeight: 2,
  },
  {
    id: "panic-anxiety",
    label: "Racing Thoughts, Panic & Autonomic Anxiety",
    category: "Anxiety & Autonomic",
    regex:
      /\b(anxiet|anxious|panic|heart (?:is |was |keeps |started )?racing|chest (?:is |was |feels )?tight|short of breath|dizzy|shaking|trembling|overthinking|spiral|racing thoughts|mind (?:is |keeps )?racing|ghabrahat|bechain|fear|terrified|judg(?:ing|ed)|dread|darr)\b/i,
    severeHintRegex: /\b(non-?stop|panic attack|can'?t breathe|every day|paralyz)\b/i,
    baseWeight: 2,
  },
  {
    id: "depressed-mood",
    label: "Persistent Low Mood, Emptiness & Fatigue",
    category: "Mood & Motivation",
    regex:
      /\b(depress|hopeless|worthless|empty|numb|crying|cry every|sad all|heavy inside|nothing matters|no energy|lost interest|udasi|mann nahi lagta|broken|guilty all the time)\b/i,
    severeHintRegex: /\b(for weeks|months|can'?t get out of bed|worthless|hopeless|every day)\b/i,
    baseWeight: 2,
  },
  {
    id: "attention-executive",
    label: "Attention Scatter, Restlessness & Executive Paralysis",
    category: "Attention & Executive",
    regex:
      /\b(adhd|can'?t focus|unable to concentrate|zone out|zoning out|mind wanders|forget(?:ting)? everything|task paralysis|can'?t start|procrastinat|fidget|restless|impulsiv|scatterbrained|hyperfocus|focus nahi)\b/i,
    severeHintRegex: /\b(always|since childhood|every task|failing to start|adhd)\b/i,
    baseWeight: 1,
  },
  {
    id: "sensory-social",
    label: "Sensory Overload, Masking & Social Shutdown",
    category: "Sensory & Social",
    regex:
      /\b(autism|autistic|overstimulat|sensory overload|loud noises?|crowds? drain|bright lights?|shutting down|shutdown|meltdown|masking|pretending to be normal|social cues|exhausted after talking|can'?t speak when overwhelmed)\b/i,
    severeHintRegex: /\b(shutdown|meltdown|autism|autistic|every social|physically hurts)\b/i,
    baseWeight: 1,
  },
  {
    id: "behavioral-withdrawal",
    label: "Social Withdrawal, Irritability & Behavioral Shift",
    category: "Mood & Motivation",
    regex:
      /\b(avoiding people|isolat|stopped talking|lock(?:ed)? myself|stay in my room|snapping at|angry outbursts|irritable|irritated|withdrawing|stopped going|ghosting friends|akele rehna)\b/i,
    baseWeight: 1,
  },
  {
    id: "burnout-overwhelm",
    label: "Cognitive Overwhelm & Stress Burnout",
    category: "Anxiety & Autonomic",
    regex:
      /\b(overwhelmed|burnout|burnt out|mind (?:feels|is) noisy|carrying too much|can'?t cope|pressure is too much|drowning in)\b/i,
    baseWeight: 1,
  },
];

interface EventRule {
  id: string;
  title: string;
  category: ExtractedEventTrigger["category"];
  regex: RegExp;
  behavioralImpact: string;
}

const EVENT_RULES: readonly EventRule[] = [
  {
    id: "event-trauma",
    title: "Potentially Traumatic or Threatening Event",
    category: "Traumatic / Distressing Event",
    regex:
      /\b(accident|crash|assault|abus(e|ed|ive)|attacked|scary incident|traumatic|trauma|witnessed something|near death|molest|harass|unsafe incident|bura hadsa|haadsa)\b/i,
    behavioralImpact:
      "Associated with heightened vigilance, startle or fear responses, intrusive memories, or sleep disturbance.",
  },
  {
    id: "event-bullying",
    title: "Peer Bullying, Rejection or Public Humiliation",
    category: "Peer Bullying / Social Stress",
    regex:
      /\b(bullied|bullying|ragging|humiliat|mocked|everyone laughed|teased|embarrassed in front|cyberbull|left out|ostraciz|judged by classmates)\b/i,
    behavioralImpact:
      "Associated with social avoidance, anticipatory anxiety in group settings, and self-critical rumination.",
  },
  {
    id: "event-loss",
    title: "Bereavement, Loss or Relationship Rupture",
    category: "Loss / Grief",
    regex:
      /\b(passed away|died|death of|funeral|grief|bereaved|breakup|heartbreak|abandoned|lost my (?:dad|mom|mother|father|friend|grand))\b/i,
    behavioralImpact:
      "Associated with grief waves, crying spells, emptiness, sleep disruption, or withdrawal.",
  },
  {
    id: "event-family",
    title: "Chronic Home or Family Conflict",
    category: "Family / Home Tension",
    regex:
      /\b(parents fight|fighting at home|yelling at home|strict parents|family tension|ghar mein ladai|beaten|hit at home|scolded constantly)\b/i,
    behavioralImpact:
      "Associated with chronic emotional tension, staying on edge at home, or suppressed communication.",
  },
  {
    id: "event-academic",
    title: "High-Stakes Exam, School or Exhibition Pressure",
    category: "Academic / Performance Strain",
    regex:
      /\b(exams?|board exams?|jee|neet|test score|mock test|deadline|exhibition|syllabus|failing|grades|padhai|college pressure)\b/i,
    behavioralImpact:
      "Associated with performance anxiety, late-night overworking, cognitive fatigue, and perfectionism freeze.",
  },
];

const SEVERE_MODIFIER_REGEX =
  /\b(severe|non-?stop|every single day|every night|all week|months|can'?t function|unbearable|completely broken|always happens|terrible)\b/i;
const MILD_MODIFIER_REGEX = /\b(a bit|slightly|thoda|mild|occasionally|sometimes)\b/i;

function clipEvidence(text: string, maxLen = 148): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function scoreSeverity(
  mentions: number,
  threadCount: number,
  evidenceSamples: string[],
  baseWeight: number,
  severeHintRegex?: RegExp,
): SymptomSeverity {
  const joined = evidenceSamples.join(" ");
  const hasSevereCue = Boolean(severeHintRegex?.test(joined)) || SEVERE_MODIFIER_REGEX.test(joined);
  const hasOnlyMildCue =
    mentions === 1 && threadCount === 1 && MILD_MODIFIER_REGEX.test(joined) && !hasSevereCue;

  if (baseWeight >= 3 || hasSevereCue || (mentions >= 3 && threadCount >= 2)) {
    return "Severe";
  }
  if (hasOnlyMildCue) {
    return "Mild";
  }
  if (mentions >= 2 || threadCount >= 2 || baseWeight >= 2) {
    return "Moderate";
  }
  return "Mild";
}

export function computeThreadsFingerprint(threads: readonly ChatThread[]): string {
  if (threads.length === 0) return "empty:0";
  return threads
    .map((t) => {
      const userCount = t.messages.filter((m) => m.role === "user").length;
      const totalChars = t.messages.reduce((sum, m) => sum + m.content.length, 0);
      return `${t.id}:${t.messages.length}:${userCount}:${totalChars}`;
    })
    .sort()
    .join("|");
}

export function extractMedicalHistoryFromChats(
  threads: readonly ChatThread[],
  options?: {
    checkIns?: readonly GuestCheckIn[];
    memoryFacts?: readonly string[];
    generatedAt?: Date;
  },
): MedicalHistoryReport {
  const nowIso = (options?.generatedAt ?? new Date()).toISOString();
  const fingerprint = computeThreadsFingerprint(threads);

  const orderedThreads = [...threads].sort(
    (a, b) => Date.parse(a.updatedAt) - Date.parse(b.updatedAt),
  );

  let totalUserMessages = 0;
  const symptomAcc = new Map<
    string,
    {
      rule: SymptomRule;
      mentions: number;
      threadIds: Set<string>;
      threadTitles: Set<string>;
      evidences: string[];
      latestEvidence: string;
      firstNotedAt: string;
      lastNotedAt: string;
    }
  >();

  const eventAcc = new Map<string, ExtractedEventTrigger>();
  const timelineProgression: ThreadTimelineNote[] = [];

  for (const thread of orderedThreads) {
    const userMessages = thread.messages.filter(
      (m) => m.role === "user" && m.content.trim().length > 0,
    );
    if (userMessages.length === 0) continue;

    totalUserMessages += userMessages.length;
    const threadSymptoms = new Set<string>();

    for (const msg of userMessages) {
      const text = msg.content.trim();
      const safety = assessTextSafety(text, thread.language);

      for (const rule of SYMPTOM_RULES) {
        const matched =
          rule.id === "crisis-ideation"
            ? safety.crisisDetected || rule.regex.test(text)
            : rule.regex.test(text);
        if (!matched) continue;

        threadSymptoms.add(rule.label);
        const existing = symptomAcc.get(rule.id);
        if (!existing) {
          symptomAcc.set(rule.id, {
            rule,
            mentions: 1,
            threadIds: new Set([thread.id]),
            threadTitles: new Set([thread.title]),
            evidences: [text],
            latestEvidence: clipEvidence(text),
            firstNotedAt: msg.createdAt,
            lastNotedAt: msg.createdAt,
          });
        } else {
          existing.mentions += 1;
          existing.threadIds.add(thread.id);
          existing.threadTitles.add(thread.title);
          existing.evidences.push(text);
          if (Date.parse(msg.createdAt) >= Date.parse(existing.lastNotedAt)) {
            existing.lastNotedAt = msg.createdAt;
            existing.latestEvidence = clipEvidence(text);
          }
          if (Date.parse(msg.createdAt) < Date.parse(existing.firstNotedAt)) {
            existing.firstNotedAt = msg.createdAt;
          }
        }
      }

      for (const evRule of EVENT_RULES) {
        if (!evRule.regex.test(text)) continue;
        if (!eventAcc.has(evRule.id)) {
          eventAcc.set(evRule.id, {
            id: evRule.id,
            title: evRule.title,
            category: evRule.category,
            behavioralImpact: evRule.behavioralImpact,
            evidence: clipEvidence(text),
            threadTitle: thread.title,
            notedAt: msg.createdAt,
          });
        } else {
          const prev = eventAcc.get(evRule.id)!;
          if (Date.parse(msg.createdAt) >= Date.parse(prev.notedAt)) {
            eventAcc.set(evRule.id, {
              ...prev,
              evidence: clipEvidence(text),
              threadTitle: thread.title,
              notedAt: msg.createdAt,
            });
          }
        }
      }
    }

    const combinedSnippet = clipEvidence(userMessages.map((m) => m.content).join(" · "), 140);
    timelineProgression.push({
      threadId: thread.id,
      threadTitle: thread.title,
      updatedAt: thread.updatedAt,
      messageCount: thread.messages.length,
      summary: combinedSnippet,
      topSymptoms: [...threadSymptoms].slice(0, 3),
    });
  }

  const severityRank: Record<SymptomSeverity, number> = { Severe: 3, Moderate: 2, Mild: 1 };
  const symptoms: ExtractedSymptomRecord[] = [...symptomAcc.values()]
    .map((entry) => ({
      id: entry.rule.id,
      label: entry.rule.label,
      category: entry.rule.category,
      severity: scoreSeverity(
        entry.mentions,
        entry.threadIds.size,
        entry.evidences,
        entry.rule.baseWeight,
        entry.rule.severeHintRegex,
      ),
      mentions: entry.mentions,
      threadIds: [...entry.threadIds],
      threadTitles: [...entry.threadTitles],
      latestEvidence: entry.latestEvidence,
      firstNotedAt: entry.firstNotedAt,
      lastNotedAt: entry.lastNotedAt,
    }))
    .sort((a, b) => severityRank[b.severity] - severityRank[a.severity] || b.mentions - a.mentions);

  const eventsAndTriggers = [...eventAcc.values()].sort(
    (a, b) => Date.parse(b.notedAt) - Date.parse(a.notedAt),
  );

  const hasSymptom = (id: string) => symptoms.find((s) => s.id === id);
  const hasEvent = (id: string) => eventsAndTriggers.find((e) => e.id === id);

  const clinicalConsiderations: ClinicalScreeningConsideration[] = [];

  const traumaSym = hasSymptom("trauma-hypervigilance");
  const traumaEvent = hasEvent("event-trauma") ?? hasEvent("event-bullying");
  if (traumaSym || (traumaEvent && (hasSymptom("panic-anxiety") || hasSymptom("insomnia-sleep")))) {
    clinicalConsiderations.push({
      id: "consider-ptsd",
      title: "Trauma / Post-Traumatic Stress (PTSD) Evaluation",
      priority:
        traumaSym?.severity === "Severe" || (traumaSym && traumaEvent) ? "High" : "Moderate",
      matchingSignals: [
        ...(traumaSym ? [traumaSym.label] : []),
        ...(hasSymptom("insomnia-sleep") ? ["Sleep disturbance / nightmares"] : []),
        ...(hasSymptom("panic-anxiety") ? ["Autonomic hyperarousal"] : []),
      ],
      linkedEvents: traumaEvent ? [traumaEvent.title] : [],
      rationale: traumaEvent
        ? `Conversation history links distressing event exposure (${traumaEvent.title.toLowerCase()}) with ${traumaSym ? "flashbacks/hypervigilance" : "heightened anxiety and sleep loss"}. Recommend trauma-informed clinician screening.`
        : "User messages reference trauma-related hypervigilance, nightmares, or intrusive recall. Warranted for structured PTSD screening with a licensed clinician.",
      clinicianQuestions: [
        "When did the distressing event occur, and do specific cues trigger sudden physical panic or intrusive recall?",
        "Are nightmares, avoidance of reminders, or feeling constantly on guard interfering with daily classes or sleep?",
      ],
    });
  }

  const insomniaSym = hasSymptom("insomnia-sleep");
  if (insomniaSym) {
    clinicalConsiderations.push({
      id: "consider-insomnia",
      title: "Insomnia / Circadian Sleep-Wake Evaluation",
      priority: insomniaSym.severity === "Severe" ? "High" : "Moderate",
      matchingSignals: [
        `${insomniaSym.label} (${insomniaSym.severity})`,
        ...(hasSymptom("burnout-overwhelm") ? ["Daytime cognitive fatigue"] : []),
      ],
      linkedEvents: hasEvent("event-academic") ? ["Late-night academic workload"] : [],
      rationale: `Sleep disruption was noted ${insomniaSym.mentions} time(s) across ${insomniaSym.threadIds.length} conversation(s). Sleep deficit frequently amplifies mood volatility, panic, and concentration issues.`,
      clinicianQuestions: [
        "Is the main difficulty falling asleep due to racing thoughts, waking mid-night, or irregular bedtimes?",
        "How long has sleep averaged below restorative levels (e.g., <6 hours/night)?",
      ],
    });
  }

  const adhdSym = hasSymptom("attention-executive");
  if (adhdSym) {
    clinicalConsiderations.push({
      id: "consider-adhd",
      title: "ADHD / Attention & Executive Dysfunction Screening",
      priority: adhdSym.severity === "Severe" || adhdSym.mentions >= 2 ? "Moderate" : "Explore",
      matchingSignals: [
        adhdSym.label,
        ...(hasSymptom("burnout-overwhelm") ? ["Task-start paralysis / overwhelm"] : []),
      ],
      linkedEvents: [],
      rationale:
        "Recurring focus scatter, restlessness, forgetfulness, or task-initiation freeze appeared across messages. A psychiatrist can clarify whether this reflects underlying ADHD vs. secondary fatigue/anxiety.",
      clinicianQuestions: [
        "Have attention, forgetfulness, or restlessness patterns been present since earlier childhood across both home and school?",
        "Does distraction persist even on rested weekends without upcoming exam deadlines?",
      ],
    });
  }

  const autismSym = hasSymptom("sensory-social");
  if (autismSym) {
    clinicalConsiderations.push({
      id: "consider-autism",
      title: "Autism-Spectrum / Sensory & Social Processing Screening",
      priority: autismSym.severity === "Severe" || autismSym.mentions >= 2 ? "Moderate" : "Explore",
      matchingSignals: [
        autismSym.label,
        ...(hasSymptom("behavioral-withdrawal") ? ["Post-social exhaustion / shutdown"] : []),
      ],
      linkedEvents: hasEvent("event-bullying") ? ["Peer social friction"] : [],
      rationale:
        "User described sensory overwhelm (noise/crowds/lights), masking fatigue, or shutdown responses. A neurodevelopmental specialist can evaluate sensory and communication profiles formally.",
      clinicianQuestions: [
        "Which sensory inputs (sound, bright lighting, textures, crowded halls) reliably trigger exhaustion or shutdown?",
        "Has camouflaging or 'masking' in social groups felt draining over several years?",
      ],
    });
  }

  const anxietySym = hasSymptom("panic-anxiety");
  if (anxietySym) {
    clinicalConsiderations.push({
      id: "consider-anxiety",
      title: "Anxiety Spectrum / Panic Disorder Assessment",
      priority: anxietySym.severity === "Severe" ? "High" : "Moderate",
      matchingSignals: [
        `${anxietySym.label} (${anxietySym.severity})`,
        ...(hasSymptom("burnout-overwhelm") ? ["Sustained cognitive overwhelm"] : []),
      ],
      linkedEvents: eventsAndTriggers.slice(0, 2).map((e) => e.title),
      rationale:
        "Repeated somatic anxiety signals (racing heart, chest tightness, spiralling dread) merit clinician review to separate situational stress from generalized anxiety or panic episodes.",
      clinicianQuestions: [
        "Do physical surges (racing heart, chest tightness, dizziness) arrive abruptly out of nowhere or only before specific stressors?",
        "Are worry loops causing avoidance of classes, social events, or daily routines?",
      ],
    });
  }

  const moodSym = hasSymptom("depressed-mood");
  const withdrawalSym = hasSymptom("behavioral-withdrawal");
  if (moodSym || withdrawalSym) {
    clinicalConsiderations.push({
      id: "consider-mood",
      title: "Depressive / Adjustment Mood Pattern Evaluation",
      priority: moodSym?.severity === "Severe" || (moodSym && withdrawalSym) ? "High" : "Moderate",
      matchingSignals: [
        ...(moodSym ? [`${moodSym.label} (${moodSym.severity})`] : []),
        ...(withdrawalSym ? [withdrawalSym.label] : []),
      ],
      linkedEvents: eventsAndTriggers.slice(0, 2).map((e) => e.title),
      rationale:
        "Sustained low mood, emotional numbness, crying spells, or isolating behavior were noted. Worth formal clinical evaluation for duration, severity, and support planning.",
      clinicianQuestions: [
        "Have low mood, low drive, or loss of enjoyment lasted continuously for two weeks or longer?",
        "Are appetite, daily energy, or self-care routines noticeably shifting compared to baseline?",
      ],
    });
  }

  const behavioralChanges: string[] = [];
  for (const ev of eventsAndTriggers) {
    behavioralChanges.push(`${ev.title}: ${ev.behavioralImpact}`);
  }
  if (withdrawalSym) {
    behavioralChanges.push(
      `Social & behavioral shift (${withdrawalSym.severity}): "${withdrawalSym.latestEvidence}"`,
    );
  }
  if (options?.checkIns && options.checkIns.length > 0) {
    const scored = options.checkIns.filter((c) => typeof c.mood === "number");
    const avgMood =
      scored.length > 0
        ? (scored.reduce((s, c) => s + c.mood, 0) / scored.length).toFixed(1)
        : null;
    const sleeps = options.checkIns
      .map((c) => c.sleepHours)
      .filter((s): s is number => typeof s === "number");
    const avgSleep =
      sleeps.length > 0 ? (sleeps.reduce((a, b) => a + b, 0) / sleeps.length).toFixed(1) : null;
    if (avgMood || avgSleep) {
      behavioralChanges.push(
        `Self-logged baseline (${options.checkIns.length} check-ins): average mood ${avgMood ?? "N/A"}/5${avgSleep ? `, average sleep ${avgSleep}h` : ""}.`,
      );
    }
  }

  let chiefPresentation =
    "No conversation history recorded yet. As you chat across sessions, MindBridge will automatically compile reported symptoms, severity, life triggers, and clinician intake notes here.";
  if (totalUserMessages > 0) {
    const topLabels = symptoms.slice(0, 3).map((s) => `${s.label} (${s.severity})`);
    const triggerClause =
      eventsAndTriggers.length > 0
        ? ` Primary reported stressors include ${eventsAndTriggers
            .slice(0, 2)
            .map((e) => e.title.toLowerCase())
            .join(" and ")}.`
        : "";
    chiefPresentation =
      topLabels.length > 0
        ? `Across ${orderedThreads.length} saved chat session(s) (${totalUserMessages} user messages), recurring themes center on ${topLabels.join(", ")}.${triggerClause}`
        : `Across ${orderedThreads.length} chat session(s) (${totalUserMessages} user messages), general emotional reflection and daily stress management were discussed without acute symptom clusters yet.${triggerClause}`;
  }

  const clinicianTakeaways: string[] = [];
  if (hasSymptom("crisis-ideation")) {
    clinicianTakeaways.push(
      "PRIORITY SAFETY FLAG: Self-harm or acute crisis phrasing appeared in chat history—verify immediate safety plan and support network first.",
    );
  }
  if (clinicalConsiderations.length > 0) {
    clinicianTakeaways.push(
      `Top clinician evaluation targets: ${clinicalConsiderations
        .slice(0, 3)
        .map((c) => c.title)
        .join("; ")}.`,
    );
  }
  if (options?.memoryFacts && options.memoryFacts.length > 0) {
    clinicianTakeaways.push(
      `User context highlights: ${options.memoryFacts.slice(0, 2).join(" | ")}`,
    );
  }
  if (clinicianTakeaways.length === 0 && totalUserMessages > 0) {
    clinicianTakeaways.push(
      "Continue periodic check-ins; longitudinal trajectory will sharpen as additional conversations accumulate.",
    );
  }

  return {
    updatedAt: nowIso,
    sourceFingerprint: fingerprint,
    analyzedThreadCount: orderedThreads.filter((t) => t.messages.some((m) => m.role === "user"))
      .length,
    analyzedMessageCount: totalUserMessages,
    synthesisSource: "local-clinical-parser",
    chiefPresentation,
    behavioralChanges,
    symptoms,
    eventsAndTriggers,
    clinicalConsiderations,
    timelineProgression: timelineProgression.reverse(),
    clinicianTakeaways,
  };
}

export function mergeAiClinicalIntake(
  base: MedicalHistoryReport,
  aiPatch: AiClinicalSynthesisPatch | null | undefined,
): MedicalHistoryReport {
  if (!aiPatch) return base;

  const mergedSymptoms = [...base.symptoms];
  for (const extra of aiPatch.additionalSymptoms ?? []) {
    const cleanLabel = extra.label?.trim();
    if (!cleanLabel) continue;
    const alreadyExists = mergedSymptoms.some(
      (s) =>
        s.label.toLowerCase().includes(cleanLabel.toLowerCase()) ||
        cleanLabel.toLowerCase().includes(s.label.toLowerCase()),
    );
    if (!alreadyExists) {
      mergedSymptoms.push({
        id: `ai-sym-${mergedSymptoms.length + 1}`,
        label: cleanLabel,
        category: extra.category ?? "Mood & Motivation",
        severity: extra.severity ?? "Moderate",
        mentions: 1,
        threadIds: [],
        threadTitles: ["AI Clinical Synthesis"],
        latestEvidence:
          extra.evidence?.trim() || "Synthesized from multi-turn conversation pattern.",
        firstNotedAt: base.updatedAt,
        lastNotedAt: base.updatedAt,
      });
    }
  }

  const mergedEvents = [...base.eventsAndTriggers];
  for (const extraEv of aiPatch.additionalEvents ?? []) {
    const cleanTitle = extraEv.title?.trim();
    if (!cleanTitle) continue;
    const alreadyExists = mergedEvents.some(
      (e) => e.title.toLowerCase() === cleanTitle.toLowerCase(),
    );
    if (!alreadyExists) {
      mergedEvents.push({
        id: `ai-ev-${mergedEvents.length + 1}`,
        title: cleanTitle,
        category: "Traumatic / Distressing Event",
        behavioralImpact: extraEv.behavioralImpact?.trim() || "Noted trigger impacting baseline.",
        evidence: extraEv.evidence?.trim() || "Identified across conversation history.",
        threadTitle: "Cross-session pattern",
        notedAt: base.updatedAt,
      });
    }
  }

  const mergedConsiderations = [...base.clinicalConsiderations];
  for (const extraCon of aiPatch.additionalConsiderations ?? []) {
    const cleanTitle = extraCon.title?.trim();
    if (!cleanTitle) continue;
    const alreadyExists = mergedConsiderations.some(
      (c) =>
        c.title.toLowerCase().includes(cleanTitle.toLowerCase()) ||
        cleanTitle.toLowerCase().includes(c.title.toLowerCase()),
    );
    if (!alreadyExists) {
      mergedConsiderations.push({
        id: `ai-con-${mergedConsiderations.length + 1}`,
        title: cleanTitle,
        priority: extraCon.priority ?? "Explore",
        matchingSignals: [],
        linkedEvents: [],
        rationale: extraCon.rationale.trim(),
        clinicianQuestions: extraCon.clinicianQuestions?.slice(0, 3) ?? [],
      });
    }
  }

  const mergedBehavioral =
    aiPatch.behavioralChanges && aiPatch.behavioralChanges.length > 0
      ? [
          ...new Set([
            ...aiPatch.behavioralChanges.map((b) => b.trim()).filter(Boolean),
            ...base.behavioralChanges,
          ]),
        ].slice(0, 8)
      : base.behavioralChanges;

  const mergedTakeaways =
    aiPatch.clinicianTakeaways && aiPatch.clinicianTakeaways.length > 0
      ? [
          ...new Set([
            ...aiPatch.clinicianTakeaways.map((t) => t.trim()).filter(Boolean),
            ...base.clinicianTakeaways,
          ]),
        ].slice(0, 6)
      : base.clinicianTakeaways;

  return {
    ...base,
    synthesisSource: "gemini-clinical-intake",
    chiefPresentation: aiPatch.chiefPresentation?.trim() || base.chiefPresentation,
    behavioralChanges: mergedBehavioral,
    symptoms: mergedSymptoms,
    eventsAndTriggers: mergedEvents,
    clinicalConsiderations: mergedConsiderations,
    clinicianTakeaways: mergedTakeaways,
  };
}
