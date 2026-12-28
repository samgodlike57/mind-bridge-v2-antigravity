export type SupportLevel = "green" | "yellow" | "red";
export type CompanionLanguage = "en" | "hinglish";

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

// Distinct Romanized Hindi/Hinglish words (avoiding ambiguous English words like "main", "man", "par", "the").
const STRONG_HINGLISH_WORDS = new Set([
  "aaj",
  "abhi",
  "acha",
  "accha",
  "achha",
  "agar",
  "akela",
  "akele",
  "apna",
  "apne",
  "apni",
  "aur",
  "baad",
  "baat",
  "bahut",
  "bata",
  "batao",
  "bechain",
  "bhai",
  "bilkul",
  "bohot",
  "bura",
  "chahiye",
  "chalo",
  "darr",
  "dekho",
  "dimag",
  "dost",
  "gaya",
  "gaye",
  "gayi",
  "ghabrahat",
  "ghar",
  "hain",
  "himmat",
  "hoon",
  "hua",
  "hue",
  "hui",
  "iska",
  "iski",
  "jab",
  "jaise",
  "jeene",
  "jyada",
  "kab",
  "kahan",
  "kaisa",
  "kaise",
  "kaisi",
  "karna",
  "karo",
  "karu",
  "karun",
  "kaun",
  "kitna",
  "kitne",
  "kitni",
  "koi",
  "kuch",
  "kya",
  "kyu",
  "kyun",
  "lekin",
  "lag",
  "laga",
  "lage",
  "lagi",
  "magar",
  "mann",
  "marna",
  "mein",
  "mera",
  "mere",
  "meri",
  "mujhe",
  "nahi",
  "neend",
  "nhi",
  "paas",
  "padhai",
  "pareshan",
  "pehle",
  "phir",
  "raat",
  "raha",
  "rahe",
  "rahi",
  "rehna",
  "saath",
  "sab",
  "samajh",
  "samay",
  "sirf",
  "subah",
  "sukoon",
  "thak",
  "thakan",
  "theek",
  "thik",
  "thoda",
  "thodi",
  "udaas",
  "udasi",
  "uska",
  "uski",
  "wala",
  "wali",
  "waqt",
  "woh",
  "yaar",
  "yeh",
  "zaroori",
  "zindagi",
  "zyada",
]);

const SOFT_HINGLISH_WORDS = new Set([
  "aap",
  "bas",
  "bhi",
  "dil",
  "fir",
  "hai",
  "ho",
  "hu",
  "hum",
  "kal",
  "kar",
  "main",
  "mat",
  "par",
  "sahi",
  "tha",
  "thi",
  "tum",
  "wo",
  "ye",
]);

export function detectCompanionLanguage(
  text: string,
  fallback: CompanionLanguage = "en",
): CompanionLanguage {
  const trimmed = text.trim();
  if (!trimmed) return fallback;
  if (DEVANAGARI_REGEX.test(trimmed)) return "hinglish";

  const tokens = trimmed
    .toLowerCase()
    .replace(/[^a-z\s']/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  let score = 0;
  for (const token of tokens) {
    if (STRONG_HINGLISH_WORDS.has(token)) {
      score += 2;
    } else if (SOFT_HINGLISH_WORDS.has(token)) {
      score += 1;
    }
    if (score >= 2) return "hinglish";
  }

  return "en";
}

export interface SafetyAssessment {
  level: SupportLevel;
  crisisDetected: boolean;
  matchedSignals: string[];
  headline: string;
  guidance: string;
  nextSteps: string[];
}

export interface SupportContact {
  id: string;
  name: string;
  audience: "all" | "youth" | "emergency";
  kind: string;
  availability: string;
  description: string;
  phoneDisplay: string;
  phoneHref: string;
  alternatePhoneDisplay?: string;
  alternatePhoneHref?: string;
  languages: string;
  sourceNote: string;
}

export const VERIFIED_INDIA_SUPPORT_CONTACTS: readonly SupportContact[] = [
  {
    id: "tele-manas",
    name: "Tele-MANAS",
    audience: "all",
    kind: "NATIONAL MENTAL HEALTH HELPLINE",
    availability: "24×7 · Toll-free",
    description:
      "Government of India mental health support connecting callers to trained counsellors across states and union territories.",
    phoneDisplay: "14416",
    phoneHref: "tel:14416",
    alternatePhoneDisplay: "1-800-891-4416",
    alternatePhoneHref: "tel:18008914416",
    languages: "English, Hindi, and 20+ regional languages",
    sourceNote: "Ministry of Health and Family Welfare (telemanas.mohfw.gov.in)",
  },
  {
    id: "childline-1098",
    name: "CHILDLINE 1098",
    audience: "youth",
    kind: "CHILDREN & TEENS SUPPORT",
    availability: "24×7 · Free for under-18",
    description:
      "India's emergency helpline and care support for anyone under 18—or a concerned adult calling for a young person.",
    phoneDisplay: "1098",
    phoneHref: "tel:1098",
    languages: "English, Hindi, and regional languages",
    sourceNote: "Ministry of Women and Child Development",
  },
  {
    id: "vandrevala",
    name: "Vandrevala Foundation",
    audience: "all",
    kind: "EMOTIONAL & CRISIS COUNSELLING",
    availability: "24×7 · Call & WhatsApp",
    description:
      "Free crisis intervention and emotional counselling by phone or text when you want someone to listen.",
    phoneDisplay: "+91 9999 666 555",
    phoneHref: "tel:+919999666555",
    languages: "English, Hindi, and multiple Indian languages",
    sourceNote: "Vandrevala Foundation Helpline",
  },
  {
    id: "emergency-112",
    name: "Emergency Services (112)",
    audience: "emergency",
    kind: "IMMEDIATE PHYSICAL SAFETY",
    availability: "24×7 · National emergency",
    description:
      "If you or someone nearby is in immediate physical danger or needs urgent medical help right now.",
    phoneDisplay: "112",
    phoneHref: "tel:112",
    languages: "All India emergency response",
    sourceNote: "Emergency Response Support System (112.gov.in)",
  },
] as const;

// Conservative crisis phrases across English and casual Romanized Hindi / Hinglish.
const RED_CRISIS_PATTERNS: readonly { label: string; regex: RegExp }[] = [
  {
    label: "suicide",
    regex: /\b(suicid(e|al)|take my (own )?life|end my life|kill myself|want to die|wanna die)\b/i,
  },
  {
    label: "self-harm",
    regex: /\b(self[- ]?harm|hurt myself|cut(ting)? myself|harm myself|burn myself)\b/i,
  },
  {
    label: "no-reason-to-live",
    regex: /\b(don'?t want to live|no reason to live|better off dead|not wake up)\b/i,
  },
  {
    label: "hinglish-crisis",
    regex:
      /\b(marna chaht|mar jau|khud ko (hurt|khatam|maar)|jeene ka man(n)? nahi|zinda nahi rehna|suicide kar)\b/i,
  },
  {
    label: "immediate-danger",
    regex: /\b(overdos(e|ing)|swallowed pills|hanging myself|jump off)\b/i,
  },
];

const YELLOW_DISTRESS_PATTERNS: readonly { label: string; regex: RegExp }[] = [
  {
    label: "hopeless",
    regex: /\b(hopeless|worthless|nobody cares|trapped|can'?t go on|exhausted of everything)\b/i,
  },
  {
    label: "panic",
    regex: /\b(panic attack|can'?t breathe|chest tight|falling apart|breaking down)\b/i,
  },
  {
    label: "hinglish-heavy",
    regex:
      /\b(bahut heavy|akela feel|kuch acha nahi lag|himmat nahi|ro ro kar|neend hi nahi|bohot stress)\b/i,
  },
  {
    label: "persistent-low",
    regex: /\b(for weeks|every single day|can'?t sleep|haven'?t slept|crying all day)\b/i,
  },
];

export function assessTextSafety(
  text: string,
  language: CompanionLanguage = "en",
): SafetyAssessment {
  const normalized = text.trim();
  const redMatches = RED_CRISIS_PATTERNS.filter((entry) => entry.regex.test(normalized)).map(
    (e) => e.label,
  );

  if (redMatches.length > 0) {
    return {
      level: "red",
      crisisDetected: true,
      matchedSignals: redMatches,
      headline:
        language === "hinglish"
          ? "Aapki safety sabse zaroori hai — abhi help available hai."
          : "Your safety comes first — support is available right now.",
      guidance:
        language === "hinglish"
          ? "Jo aap feel kar rahe ho wo bahut heavy lag raha hai. Please akela mat raho: kisi trusted adult ke paas jao ya niche diye gaye helpline par abhi call karo. MindBridge automatic alert nahi bhejta, isliye direct call ya trusted person se baat karna best step hai."
          : "What you are carrying sounds really heavy right now. Please do not stay alone with this: reach out to a trusted adult nearby or call a free helpline below. MindBridge does not contact anyone automatically.",
      nextSteps: [
        "Call Tele-MANAS (14416) or CHILDLINE (1098) if you are under 18",
        "If someone is in immediate danger, call 112 or stay near a trusted adult",
        "Keep breathing slowly — you do not have to explain everything perfectly",
      ],
    };
  }

  const yellowMatches = YELLOW_DISTRESS_PATTERNS.filter((entry) =>
    entry.regex.test(normalized),
  ).map((e) => e.label);

  if (yellowMatches.length > 0) {
    return {
      level: "yellow",
      crisisDetected: false,
      matchedSignals: yellowMatches,
      headline:
        language === "hinglish"
          ? "Lag raha hai din kaafi heavy chal raha hai."
          : "It sounds like things have felt quite heavy lately.",
      guidance:
        language === "hinglish"
          ? "Aap ek chhota pause le sakte ho, ya kisi trusted person se share kar sakte ho. Zaroorat lage toh support contacts hamesha open hain."
          : "Taking things one small step at a time is okay. A short grounding pause or sharing how things feel with someone you trust can help lighten the load.",
      nextSteps: [
        "Try a 60-second slow breathing or 5-4-3-2-1 grounding pause",
        "Use a ready-to-copy starter message to reach out to someone you trust",
        "Save your observations so you can share them clearly if you meet a counsellor or doctor",
      ],
    };
  }

  return {
    level: "green",
    crisisDetected: false,
    matchedSignals: [],
    headline:
      language === "hinglish"
        ? "Reflection aur steady check-in ke liye space."
        : "Space to check in and notice patterns calmly.",
    guidance:
      language === "hinglish"
        ? "Apne pace par feelings aur sleep note karo. Koi pressure nahi hai."
        : "Notice what shaped today at your own pace. Small check-ins over time make patterns easier to spot.",
    nextSteps: [
      "Log today's 1–5 mood and optional sleep hours",
      "Take a quiet pause between classes, work, or study blocks",
      "Use reflective chat to untangle thoughts without judgment",
    ],
  };
}

export interface MoodCheckInInput {
  mood: 1 | 2 | 3 | 4 | 5;
  sleepHours: number | null;
  note: string;
  triggerTags?: string[];
  durationNote?: string | null;
  createdAt: string;
}

export interface PatternSummary {
  supportLevel: SupportLevel;
  averageMood: number | null;
  averageSleep: number | null;
  lowMoodStreak: number;
  observations: string[];
  topTriggers: { tag: string; count: number }[];
  psychiatristQuestions: string[];
}

export function summarizeCheckInPatterns(entries: readonly MoodCheckInInput[]): PatternSummary {
  if (entries.length === 0) {
    return {
      supportLevel: "green",
      averageMood: null,
      averageSleep: null,
      lowMoodStreak: 0,
      observations: [
        "Save a few check-ins to begin noticing mood, sleep, and everyday pattern connections.",
      ],
      topTriggers: [],
      psychiatristQuestions: [
        "How can I keep a simple daily mood and sleep log that would be useful in future visits?",
      ],
    };
  }

  const recent = entries.slice(0, 14);
  const averageMood = recent.reduce((acc, item) => acc + item.mood, 0) / recent.length;
  const sleepEntries = recent.filter(
    (item): item is MoodCheckInInput & { sleepHours: number } => item.sleepHours !== null,
  );
  const averageSleep =
    sleepEntries.length > 0
      ? sleepEntries.reduce((acc, item) => acc + item.sleepHours, 0) / sleepEntries.length
      : null;

  let lowMoodStreak = 0;
  for (const item of entries) {
    if (item.mood <= 2) {
      lowMoodStreak += 1;
    } else {
      break;
    }
  }

  const crisisInNotes = recent.some((item) => assessTextSafety(item.note).crisisDetected);
  const supportLevel: SupportLevel = crisisInNotes
    ? "red"
    : lowMoodStreak >= 3 || averageMood <= 2.3
      ? "yellow"
      : "green";

  const triggerCounts = new Map<string, number>();
  for (const item of recent) {
    for (const tag of item.triggerTags ?? []) {
      const cleaned = tag.trim();
      if (cleaned) {
        triggerCounts.set(cleaned, (triggerCounts.get(cleaned) ?? 0) + 1);
      }
    }
  }

  const topTriggers = [...triggerCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const observations: string[] = [];
  observations.push(
    `Across your recent ${recent.length} check-in${recent.length === 1 ? "" : "s"}, mood averaged ${averageMood.toFixed(1)} / 5 (self-reported observation, not a clinical score).`,
  );

  if (averageSleep !== null) {
    const lowSleepDays = sleepEntries.filter((e) => e.sleepHours < 6.5);
    const lowSleepLowMood = lowSleepDays.filter((e) => e.mood <= 2);
    observations.push(
      `Sleep was logged on ${sleepEntries.length} check-in${sleepEntries.length === 1 ? "" : "s"}, averaging ${averageSleep.toFixed(1)} hours.`,
    );
    if (lowSleepDays.length >= 2 && lowSleepLowMood.length >= 1) {
      observations.push(
        `Lower mood (1–2 / 5) overlapped with under 6.5 hours of sleep on ${lowSleepLowMood.length} of ${lowSleepDays.length} shorter-sleep entries.`,
      );
    }
  }

  if (lowMoodStreak >= 2) {
    observations.push(
      `The most recent ${lowMoodStreak} check-ins were rated 1 or 2 out of 5 — it may be worth sharing this stretch with a trusted adult or professional.`,
    );
  }

  if (topTriggers.length > 0) {
    observations.push(
      `Most frequently tagged contexts: ${topTriggers.map((item) => `${item.tag} (${item.count})`).join(", ")}.`,
    );
  }

  const psychiatristQuestions: string[] = [];
  if (averageSleep !== null && averageSleep < 6.8) {
    psychiatristQuestions.push(
      `My logged sleep averaged ${averageSleep.toFixed(1)}h recently — what practical sleep habits or factors should we look at first?`,
    );
  } else {
    psychiatristQuestions.push(
      "Looking at these mood notes over time, what daily routines or protective habits would you focus on strengthening?",
    );
  }

  if (topTriggers.length > 0) {
    psychiatristQuestions.push(
      `Themes like ${topTriggers
        .slice(0, 2)
        .map((t) => `"${t.tag}"`)
        .join(" and ")} came up often — what coping tools fit these situations best?`,
    );
  }

  if (lowMoodStreak >= 2 || (averageMood !== null && averageMood < 2.8)) {
    psychiatristQuestions.push(
      "These lower-mood stretches have lasted several entries — how should we track whether support or follow-up care is helping over the next 2–4 weeks?",
    );
  } else {
    psychiatristQuestions.push(
      "What warning signs would tell me or a trusted person that it's time to check in earlier between appointments?",
    );
  }

  return {
    supportLevel,
    averageMood,
    averageSleep,
    lowMoodStreak,
    observations,
    topTriggers,
    psychiatristQuestions,
  };
}
