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

export type MonitoringStage = "gathering-baseline" | "watching-patterns" | "sustained-patterns";

export interface ClinicalScreeningConsideration {
  id: string;
  title: string;
  priority: "High" | "Moderate" | "Explore";
  evidenceBasis: "Emerging observation" | "Repeated pattern";
  matchingSignals: string[];
  linkedEvents: string[];
  otherPossibleReasons: string[];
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
  distinctDayCount: number;
  monitoringStage: MonitoringStage;
  monitoringSummary: string;
  synthesisSource: "local-clinical-parser" | "gemini-clinical-intake";
  chiefPresentation: string;
  alternativeExplanations: string[];
  behavioralChanges: string[];
  symptoms: ExtractedSymptomRecord[];
  eventsAndTriggers: ExtractedEventTrigger[];
  clinicalConsiderations: ClinicalScreeningConsideration[];
  timelineProgression: ThreadTimelineNote[];
  clinicianTakeaways: string[];
}

export interface AiClinicalSynthesisPatch {
  chiefPresentation?: string;
  monitoringSummary?: string;
  alternativeExplanations?: string[];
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
    otherPossibleReasons?: string[];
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
      /\b(anxiet|anxious|panic(?:ky|king| attack)?|heart (?:is |was |keeps |started )?racing|chest (?:is |was |feels )?tight|short of breath|dizzy|shaking|trembling|overthinking|spiral(?:ing|ling)?|racing thoughts|mind (?:is |keeps )?racing|ghabrahat|bechain|terrified|constant(?:ly)? dread|feeling dread|darr lag)\b/i,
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
  // Single non-severe mention stays Mild while we keep watching for repetition over time.
  if (mentions >= 2 || threadCount >= 2) {
    return "Moderate";
  }
  return "Mild";
}

// Reject invented or over-pathologizing jargon for everyday curiosity, philosophy, time, or math chats.
const OVER_PATHOLOGIZED_LABEL_REGEX =
  /\b(temporal\s+desynchron|time\s+perception|circadian\s+confusion|chronobiolog|existential\s+rumination|existential\s+crisis|philosoph|numerical\s+fixation|math(?:ematical)?\s+fixation|calculat|arithmoman|disorient|reality\s+testing|magical\s+thinking|absurd|delusion|psychos|schizo|personality\s+disorder|identity\s+disturbance|depersonali|dereali|intellectualiz|hyper-?curiosity|meta-?cogniti)\b/i;

function isOverPathologizedLabel(label: string): boolean {
  return OVER_PATHOLOGIZED_LABEL_REGEX.test(label);
}

function isRepeatedOrExplicitlySevere(
  sym: ExtractedSymptomRecord | undefined,
  extraStrongCue = false,
): boolean {
  if (!sym) return false;
  if (sym.severity === "Severe") return true;
  if (sym.mentions >= 2 || sym.threadIds.length >= 2) return true;
  return extraStrongCue;
}

export function computeThreadsFingerprint(threads: readonly ChatThread[]): string {
  if (threads.length === 0) return "v2:empty:0";
  const body = threads
    .map((t) => {
      const userCount = t.messages.filter((m) => m.role === "user").length;
      const totalChars = t.messages.reduce((sum, m) => sum + m.content.length, 0);
      return `${t.id}:${t.messages.length}:${userCount}:${totalChars}`;
    })
    .sort()
    .join("|");
  return `v2:${body}`;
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
  const distinctDays = new Set<string>();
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
      const dayKey = msg.createdAt.slice(0, 10);
      if (dayKey) distinctDays.add(dayKey);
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

  const analyzedThreadCount = orderedThreads.filter((t) =>
    t.messages.some((m) => m.role === "user"),
  ).length;
  const distinctDayCount = distinctDays.size;

  const hasSymptom = (id: string) => symptoms.find((s) => s.id === id);
  const hasEvent = (id: string) => eventsAndTriggers.find((e) => e.id === id);

  const hasRepeatedSignals = symptoms.some(
    (s) => s.mentions >= 2 || s.threadIds.length >= 2 || s.severity === "Severe",
  );
  const monitoringStage: MonitoringStage =
    totalUserMessages === 0 || (totalUserMessages < 4 && !hasRepeatedSignals)
      ? "gathering-baseline"
      : hasRepeatedSignals && (distinctDayCount >= 2 || analyzedThreadCount >= 2)
        ? "sustained-patterns"
        : "watching-patterns";

  const clinicalConsiderations: ClinicalScreeningConsideration[] = [];

  const traumaSym = hasSymptom("trauma-hypervigilance");
  const traumaEvent = hasEvent("event-trauma") ?? hasEvent("event-bullying");
  if (
    isRepeatedOrExplicitlySevere(traumaSym) ||
    (traumaEvent &&
      (isRepeatedOrExplicitlySevere(hasSymptom("panic-anxiety")) ||
        isRepeatedOrExplicitlySevere(hasSymptom("insomnia-sleep"))))
  ) {
    clinicalConsiderations.push({
      id: "consider-ptsd",
      title: "Trauma / Post-Traumatic Stress (PTSD) Evaluation",
      priority:
        traumaSym?.severity === "Severe" || (traumaSym && traumaEvent) ? "High" : "Moderate",
      evidenceBasis:
        traumaSym && (traumaSym.mentions >= 2 || traumaSym.threadIds.length >= 2)
          ? "Repeated pattern"
          : "Emerging observation",
      matchingSignals: [
        ...(traumaSym ? [traumaSym.label] : []),
        ...(hasSymptom("insomnia-sleep") ? ["Sleep disturbance / nightmares"] : []),
        ...(hasSymptom("panic-anxiety") ? ["Autonomic hyperarousal"] : []),
      ],
      linkedEvents: traumaEvent ? [traumaEvent.title] : [],
      otherPossibleReasons: [
        "Normal acute stress reaction shortly after a frightening event",
        "Temporary sleep disruption amplifying daytime jumpiness",
        "General life pressure unrelated to a lasting trauma disorder",
      ],
      rationale: traumaEvent
        ? `Conversation history links distressing event exposure (${traumaEvent.title.toLowerCase()}) with ${traumaSym ? "flashbacks/hypervigilance" : "heightened anxiety and sleep loss"}. Recommend discussing duration and recovery trajectory with a trauma-informed clinician.`
        : "Messages reference trauma-related hypervigilance, nightmares, or intrusive recall. A clinician can evaluate whether these persist over time or represent a temporary stress response.",
      clinicianQuestions: [
        "When did the distressing event occur, and do specific cues trigger sudden physical panic or intrusive recall?",
        "Are nightmares, avoidance of reminders, or feeling constantly on guard interfering with daily classes or sleep?",
      ],
    });
  }

  const insomniaSym = hasSymptom("insomnia-sleep");
  const hasMultipleThreadsWithSignals = analyzedThreadCount >= 2 && symptoms.length >= 2;
  if (
    isRepeatedOrExplicitlySevere(
      insomniaSym,
      hasMultipleThreadsWithSignals && insomniaSym !== undefined,
    )
  ) {
    clinicalConsiderations.push({
      id: "consider-insomnia",
      title: "Insomnia / Circadian Sleep-Wake Evaluation",
      priority: insomniaSym!.severity === "Severe" ? "High" : "Moderate",
      evidenceBasis:
        insomniaSym!.mentions >= 2 || insomniaSym!.threadIds.length >= 2
          ? "Repeated pattern"
          : "Emerging observation",
      matchingSignals: [
        `${insomniaSym!.label} (${insomniaSym!.severity})`,
        ...(hasSymptom("burnout-overwhelm") ? ["Daytime cognitive fatigue"] : []),
      ],
      linkedEvents: hasEvent("event-academic") ? ["Late-night academic workload"] : [],
      otherPossibleReasons: [
        "Irregular bedtime, late-night phone/screen use, or shifting routines",
        "Evening caffeine, exam cramming, or temporary travel/schedule changes",
        "Short-term stress making it harder to wind down for a few nights",
      ],
      rationale: `Sleep disruption was noted ${insomniaSym!.mentions} time(s) across ${insomniaSym!.threadIds.length} conversation(s). Sleep deficit often mimics or worsens mood, focus, and stress issues—so tracking it over multiple days helps rule out simple routine factors.`,
      clinicianQuestions: [
        "Is the main difficulty falling asleep due to racing thoughts, waking mid-night, or irregular bedtimes?",
        "How long has sleep averaged below restorative levels (e.g., <6 hours/night)?",
      ],
    });
  }

  const adhdSym = hasSymptom("attention-executive");
  if (
    isRepeatedOrExplicitlySevere(
      adhdSym,
      Boolean(
        adhdSym &&
        /\b(constant(?:ly)?|always|every day|since childhood)\b/i.test(adhdSym.latestEvidence),
      ),
    )
  ) {
    clinicalConsiderations.push({
      id: "consider-adhd",
      title: "ADHD / Attention & Executive Dysfunction Screening",
      priority: adhdSym!.severity === "Severe" || adhdSym!.mentions >= 2 ? "Moderate" : "Explore",
      evidenceBasis:
        adhdSym!.mentions >= 2 || adhdSym!.threadIds.length >= 2
          ? "Repeated pattern"
          : "Emerging observation",
      matchingSignals: [
        adhdSym!.label,
        ...(hasSymptom("burnout-overwhelm") ? ["Task-start paralysis / overwhelm"] : []),
      ],
      linkedEvents: [],
      otherPossibleReasons: [
        "Sleep debt, tiredness, or poor recovery reducing focus temporarily",
        "Boredom with a subject, phone/notification fatigue, or multitasking",
        "Temporary stress or exam overload causing mental scatter",
      ],
      rationale:
        "Focus scatter, restlessness, forgetfulness, or task-initiation freeze showed up clearly. Because fatigue, boredom, and stress look very similar to attention disorders, ongoing multi-week observation helps a clinician tell them apart.",
      clinicianQuestions: [
        "Have attention, forgetfulness, or restlessness patterns been present since earlier childhood across both home and school?",
        "Does distraction persist even on rested weekends without upcoming exam deadlines?",
      ],
    });
  }

  const autismSym = hasSymptom("sensory-social");
  if (
    isRepeatedOrExplicitlySevere(
      autismSym,
      Boolean(
        autismSym &&
        /\b(shutdown|meltdown|autism|autistic|masking|every social)\b/i.test(
          autismSym.latestEvidence,
        ),
      ),
    )
  ) {
    clinicalConsiderations.push({
      id: "consider-autism",
      title: "Autism-Spectrum / Sensory & Social Processing Screening",
      priority:
        autismSym!.severity === "Severe" || autismSym!.mentions >= 2 ? "Moderate" : "Explore",
      evidenceBasis:
        autismSym!.mentions >= 2 || autismSym!.threadIds.length >= 2
          ? "Repeated pattern"
          : "Emerging observation",
      matchingSignals: [
        autismSym!.label,
        ...(hasSymptom("behavioral-withdrawal") ? ["Post-social exhaustion / shutdown"] : []),
      ],
      linkedEvents: hasEvent("event-bullying") ? ["Peer social friction"] : [],
      otherPossibleReasons: [
        "General fatigue, migraine/headache sensitivity, or introversion",
        "Being temporarily drained by crowded events or noisy environments",
        "Social anxiety or recent stress lowering sensory tolerance",
      ],
      rationale:
        "User described sensory overwhelm (noise/crowds/lights), masking fatigue, or shutdown responses. A specialist can evaluate whether this is a consistent lifelong profile or a temporary stress/fatigue reaction.",
      clinicianQuestions: [
        "Which sensory inputs (sound, bright lighting, textures, crowded halls) reliably trigger exhaustion or shutdown?",
        "Has camouflaging or 'masking' in social groups felt draining over several years?",
      ],
    });
  }

  const anxietySym = hasSymptom("panic-anxiety");
  if (isRepeatedOrExplicitlySevere(anxietySym)) {
    clinicalConsiderations.push({
      id: "consider-anxiety",
      title: "Anxiety Spectrum / Panic Disorder Assessment",
      priority: anxietySym!.severity === "Severe" ? "High" : "Moderate",
      evidenceBasis:
        anxietySym!.mentions >= 2 || anxietySym!.threadIds.length >= 2
          ? "Repeated pattern"
          : "Emerging observation",
      matchingSignals: [
        `${anxietySym!.label} (${anxietySym!.severity})`,
        ...(hasSymptom("burnout-overwhelm") ? ["Sustained cognitive overwhelm"] : []),
      ],
      linkedEvents: eventsAndTriggers.slice(0, 2).map((e) => e.title),
      otherPossibleReasons: [
        "Normal nervousness ahead of exams, deadlines, or big social moments",
        "High caffeine intake, poor sleep, dehydration, or skipping meals",
        "Physical exertion or momentary excitement mimicking a racing heart",
      ],
      rationale:
        "Repeated or intense somatic anxiety signals merit clinician review to separate normal situational nerves from generalized anxiety or panic episodes.",
      clinicianQuestions: [
        "Do physical surges (racing heart, chest tightness, dizziness) arrive abruptly out of nowhere or only before specific stressors?",
        "Are worry loops causing avoidance of classes, social events, or daily routines?",
      ],
    });
  }

  const moodSym = hasSymptom("depressed-mood");
  const withdrawalSym = hasSymptom("behavioral-withdrawal");
  if (
    isRepeatedOrExplicitlySevere(moodSym) ||
    isRepeatedOrExplicitlySevere(withdrawalSym) ||
    (moodSym && withdrawalSym)
  ) {
    clinicalConsiderations.push({
      id: "consider-mood",
      title: "Depressive / Adjustment Mood Pattern Evaluation",
      priority: moodSym?.severity === "Severe" || (moodSym && withdrawalSym) ? "High" : "Moderate",
      evidenceBasis:
        (moodSym?.mentions ?? 0) >= 2 ||
        (withdrawalSym?.mentions ?? 0) >= 2 ||
        Boolean(moodSym && withdrawalSym)
          ? "Repeated pattern"
          : "Emerging observation",
      matchingSignals: [
        ...(moodSym ? [`${moodSym.label} (${moodSym.severity})`] : []),
        ...(withdrawalSym ? [withdrawalSym.label] : []),
      ],
      linkedEvents: eventsAndTriggers.slice(0, 2).map((e) => e.title),
      otherPossibleReasons: [
        "A temporary rough day, disappointment, or normal grief wave",
        "Physical tiredness, burnout, or needing quiet alone time to recharge",
        "Hormonal shifts, poor sleep, or changing social circles",
      ],
      rationale:
        "Recurring low mood, emotional numbness, crying spells, or isolating behavior were noted. Worth formal clinical evaluation only if it persists across weeks and interferes with daily life.",
      clinicianQuestions: [
        "Have low mood, low drive, or loss of enjoyment lasted continuously for two weeks or longer?",
        "Are appetite, daily energy, or self-care routines noticeably shifting compared to baseline?",
      ],
    });
  }

  const alternativeExplanations: string[] = [];
  if (symptoms.length === 0 && totalUserMessages > 0) {
    alternativeExplanations.push(
      "Normal curiosity, playful banter, philosophy, math/time checks, or exploring how MindBridge responds—none of these indicate a mental health symptom.",
    );
    alternativeExplanations.push(
      "Everyday mood fluctuations, mild tiredness, or casual conversation without persistent distress or disruption to daily life.",
    );
  } else if (symptoms.length > 0) {
    alternativeExplanations.push(
      "Short-term situational factors (deadlines, poor sleep for a night or two, caffeine, routine changes, or a stressful day) can produce similar signals without indicating an illness.",
    );
    if (monitoringStage !== "sustained-patterns") {
      alternativeExplanations.push(
        "Limited observation window so far—single or occasional comments need more time and repeated context before forming any reliable behavioral picture.",
      );
    }
    if (eventsAndTriggers.length > 0) {
      alternativeExplanations.push(
        `Context matters: ${eventsAndTriggers[0]!.title.toLowerCase()} can naturally cause understandable human reactions that aren't necessarily a chronic condition.`,
      );
    }
  }

  let monitoringSummary =
    "No conversations recorded yet. MindBridge watches patterns gradually across multiple sessions rather than jumping to conclusions from a single message.";
  if (totalUserMessages > 0) {
    if (monitoringStage === "gathering-baseline") {
      monitoringSummary =
        symptoms.length === 0
          ? `Gathering baseline (${totalUserMessages} message${totalUserMessages === 1 ? "" : "s"} across ${analyzedThreadCount} chat${analyzedThreadCount === 1 ? "" : "s"}). No distressing symptom patterns noted—casual, curious, philosophical, or everyday chats are kept out of clinical findings.`
          : `Early observation (${totalUserMessages} message${totalUserMessages === 1 ? "" : "s"} across ${analyzedThreadCount} chat${analyzedThreadCount === 1 ? "" : "s"}). Watching for repetition across time and considering everyday non-illness reasons before drawing conclusions.`;
    } else if (monitoringStage === "watching-patterns") {
      monitoringSummary = `Monitoring ongoing responses (${totalUserMessages} messages across ${analyzedThreadCount} chat${analyzedThreadCount === 1 ? "" : "s"}). Looking at consistency, triggers, and repetition rather than treating isolated comments as an illness.`;
    } else {
      monitoringSummary = `Repeated patterns tracked across ${analyzedThreadCount} chats (${distinctDayCount} active day${distinctDayCount === 1 ? "" : "s"}, ${totalUserMessages} messages). Still non-diagnostic—always weigh non-illness explanations alongside these notes.`;
    }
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
    "No conversation history recorded yet. MindBridge monitors repeated themes over time across multiple chats—without jumping to conclusions from a single casual message.";
  if (totalUserMessages > 0) {
    const topLabels = symptoms.slice(0, 3).map((s) => `${s.label} (${s.severity})`);
    const triggerClause =
      eventsAndTriggers.length > 0
        ? ` Reported context includes ${eventsAndTriggers
            .slice(0, 2)
            .map((e) => e.title.toLowerCase())
            .join(" and ")}.`
        : "";
    chiefPresentation =
      topLabels.length > 0
        ? monitoringStage === "gathering-baseline"
          ? `Early baseline across ${analyzedThreadCount} chat(s) (${totalUserMessages} user messages): noted initial signals around ${topLabels.join(", ")}. More conversations over time are needed to see whether these are brief moments or recurring patterns.${triggerClause}`
          : `Across ${analyzedThreadCount} chat session(s) (${totalUserMessages} user messages), recurring themes involve ${topLabels.join(", ")}.${triggerClause} Always review possible everyday, non-illness explanations alongside these observations.`
        : `Across ${analyzedThreadCount} chat session(s) (${totalUserMessages} user messages), conversations look like normal everyday chat, curiosity, questions, or light reflection—no persistent clinical symptom patterns detected.${triggerClause}`;
  }

  const clinicianTakeaways: string[] = [];
  if (hasSymptom("crisis-ideation")) {
    clinicianTakeaways.push(
      "PRIORITY SAFETY FLAG: Self-harm or acute crisis phrasing appeared in chat history—verify immediate safety plan and support network first.",
    );
  }
  if (clinicalConsiderations.length > 0) {
    clinicianTakeaways.push(
      `Patterns worth discussing with a clinician (alongside non-illness causes): ${clinicalConsiderations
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
      "Keep chatting naturally over time; MindBridge avoids premature conclusions and only surfaces patterns that repeat or cause meaningful distress.",
    );
  }

  return {
    updatedAt: nowIso,
    sourceFingerprint: fingerprint,
    analyzedThreadCount,
    analyzedMessageCount: totalUserMessages,
    distinctDayCount,
    monitoringStage,
    monitoringSummary,
    synthesisSource: "local-clinical-parser",
    chiefPresentation,
    alternativeExplanations,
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

  // Guard against instantaneous over-pathologizing on tiny casual chat histories.
  const allowAiSymptomAdditions = base.analyzedMessageCount >= 3 || base.symptoms.length > 0;

  const mergedSymptoms = [...base.symptoms];
  if (allowAiSymptomAdditions) {
    for (const extra of aiPatch.additionalSymptoms ?? []) {
      const cleanLabel = extra.label?.trim();
      if (!cleanLabel || isOverPathologizedLabel(cleanLabel)) continue;
      if (extra.evidence && isOverPathologizedLabel(extra.evidence) && base.symptoms.length === 0) {
        continue;
      }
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
          severity: extra.severity ?? "Mild",
          mentions: 1,
          threadIds: [],
          threadTitles: ["Pattern observation"],
          latestEvidence: extra.evidence?.trim() || "Observed across multiple conversation turns.",
          firstNotedAt: base.updatedAt,
          lastNotedAt: base.updatedAt,
        });
      }
    }
  }

  const mergedEvents = [...base.eventsAndTriggers];
  if (allowAiSymptomAdditions) {
    for (const extraEv of aiPatch.additionalEvents ?? []) {
      const cleanTitle = extraEv.title?.trim();
      if (!cleanTitle || isOverPathologizedLabel(cleanTitle)) continue;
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
  }

  const mergedConsiderations = [...base.clinicalConsiderations];
  if (allowAiSymptomAdditions && mergedSymptoms.length > 0) {
    for (const extraCon of aiPatch.additionalConsiderations ?? []) {
      const cleanTitle = extraCon.title?.trim();
      if (!cleanTitle || isOverPathologizedLabel(cleanTitle)) continue;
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
          evidenceBasis: "Emerging observation",
          matchingSignals: [],
          linkedEvents: [],
          otherPossibleReasons: extraCon.otherPossibleReasons
            ?.map((r) => r.trim())
            .filter(Boolean)
            .slice(0, 3) ?? ["Everyday stress, tiredness, curiosity, or temporary routine changes"],
          rationale: extraCon.rationale.trim(),
          clinicianQuestions: extraCon.clinicianQuestions?.slice(0, 3) ?? [],
        });
      }
    }
  }

  const mergedAlternatives =
    aiPatch.alternativeExplanations && aiPatch.alternativeExplanations.length > 0
      ? [
          ...new Set([
            ...aiPatch.alternativeExplanations.map((a) => a.trim()).filter(Boolean),
            ...base.alternativeExplanations,
          ]),
        ].slice(0, 6)
      : base.alternativeExplanations;

  const mergedBehavioral =
    allowAiSymptomAdditions && aiPatch.behavioralChanges && aiPatch.behavioralChanges.length > 0
      ? [
          ...new Set([
            ...aiPatch.behavioralChanges
              .map((b) => b.trim())
              .filter((b) => b && !isOverPathologizedLabel(b)),
            ...base.behavioralChanges,
          ]),
        ].slice(0, 8)
      : base.behavioralChanges;

  const mergedTakeaways =
    aiPatch.clinicianTakeaways && aiPatch.clinicianTakeaways.length > 0
      ? [
          ...new Set([
            ...aiPatch.clinicianTakeaways
              .map((t) => t.trim())
              .filter((t) => t && !isOverPathologizedLabel(t)),
            ...base.clinicianTakeaways,
          ]),
        ].slice(0, 6)
      : base.clinicianTakeaways;

  const safeChiefPresentation =
    aiPatch.chiefPresentation?.trim() && !isOverPathologizedLabel(aiPatch.chiefPresentation)
      ? aiPatch.chiefPresentation.trim()
      : base.chiefPresentation;

  const safeMonitoringSummary =
    aiPatch.monitoringSummary?.trim() && !isOverPathologizedLabel(aiPatch.monitoringSummary)
      ? aiPatch.monitoringSummary.trim()
      : base.monitoringSummary;

  return {
    ...base,
    synthesisSource: "gemini-clinical-intake",
    monitoringSummary: safeMonitoringSummary,
    chiefPresentation: safeChiefPresentation,
    alternativeExplanations: mergedAlternatives,
    behavioralChanges: mergedBehavioral,
    symptoms: mergedSymptoms,
    eventsAndTriggers: mergedEvents,
    clinicalConsiderations: mergedConsiderations,
    clinicianTakeaways: mergedTakeaways,
  };
}
