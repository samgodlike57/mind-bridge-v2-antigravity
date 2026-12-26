import { assessTextSafety, type CompanionLanguage, type SafetyAssessment } from "./triage";

export interface CompanionContextPayload {
  language: CompanionLanguage;
  messages: readonly { role: "user" | "assistant"; content: string }[];
  memoryFacts: readonly string[];
  recentMoodSummary?: string;
}

export interface CompanionFallbackResult {
  reply: string;
  safety: SafetyAssessment;
  suggestedFact: string | null;
  followUpSuggestions: string[];
}

export function extractSuggestedMemoryFact(userMessage: string): string | null {
  const trimmed = userMessage.trim();
  if (trimmed.length < 18 || trimmed.length > 350) return null;
  if (assessTextSafety(trimmed).crisisDetected) return null;

  const patterns: { regex: RegExp; format: (match: RegExpMatchArray) => string }[] = [
    {
      regex:
        /(?:exams?|board|tests?|college|school|assignments?)\s+(?:are|is|coming|next|this)\s+([^.?!]{4,70})/i,
      format: (m) => `Academic focus right now: ${m[0].trim()}`,
    },
    {
      regex:
        /(?:helps? me calm|makes? me feel better|calms? me down)\s*(?:is|are|when)?\s*([^.?!]{4,70})/i,
      format: (m) => `Helpful calming habit: ${m[0].trim()}`,
    },
    {
      regex:
        /(?:neend|sleep(?:ing)?)\s+(?:nahi|problem|trouble|hard|only\s+\d+\s*(?:hours?|hrs?)|less than \d+)\s*([^.?!]{0,60})/i,
      format: (m) => `Noted sleep pattern: ${m[0].trim()}`,
    },
    {
      regex: /(?:i prefer|mujhe pasand|call me|prefer)\s+([^.?!]{3,60})/i,
      format: (m) => `Preference: ${m[0].trim()}`,
    },
  ];

  for (const item of patterns) {
    const match = trimmed.match(item.regex);
    if (match) {
      return item.format(match).slice(0, 140);
    }
  }

  return null;
}

export function buildReflectiveFallbackReply(
  payload: CompanionContextPayload,
): CompanionFallbackResult {
  const lastUserMessage =
    [...payload.messages]
      .reverse()
      .find((msg) => msg.role === "user")
      ?.content.trim() ?? "";
  const safety = assessTextSafety(lastUserMessage, payload.language);
  const suggestedFact = extractSuggestedMemoryFact(lastUserMessage);
  const isHinglish = payload.language === "hinglish";

  if (safety.crisisDetected) {
    const reply = isHinglish
      ? [
          "Main yahin hoon aur aap jo feel kar rahe ho usse lightly nahi le raha. Abhi aapka safe rehna sabse important hai.",
          "",
          "Please is waqt akele mat raho — kisi trusted adult (parent, family member, teacher) ke paas jao, ya **Tele-MANAS (14416)** / **CHILDLINE (1098)** par call karo. MindBridge automatic alerts nahi bhejta, isliye direct call ya kisi bharosemand insaan ko batana zaroori hai.",
          "",
          "Agar aap abhi baat nahi kar paa rahe, toh bas ek glass paani piyo aur kisi safe jagah par baith jao.",
        ].join("\n")
      : [
          "Thank you for trusting this space with something so heavy. Your safety matters most right now, and you don't have to hold this by yourself.",
          "",
          "Please reach out to a trusted adult near you or call a free 24×7 helpline right now — **Tele-MANAS at 14416** or **CHILDLINE at 1098** (if you're under 18), or **112** if there is immediate danger. MindBridge does not notify anyone automatically, so reaching out directly is the safest step.",
          "",
          "If speaking feels hard right now, you can open **Get support** to copy a short two-line message to send to someone you trust.",
        ].join("\n");

    return {
      reply,
      safety,
      suggestedFact: null,
      followUpSuggestions: isHinglish
        ? ["Support numbers dekho", "1-minute grounding try karo"]
        : ["Open support contacts", "Try a calm grounding pause"],
    };
  }

  const lower = lastUserMessage.toLowerCase();
  const mentionsSleep = /\b(sleep|tired|insomnia|exhausted|neend|raat|thak|awake)\b/i.test(lower);
  const mentionsStudy = /\b(exam|study|school|college|marks|test|padhai|homework|pressure)\b/i.test(
    lower,
  );
  const mentionsOverwhelm =
    /\b(overwhelm|anxious|anxiety|panic|stress|racing|ghabra|tension|heavy|dimag)\b/i.test(lower);
  const mentionsPositive =
    /\b(better|good|calm|happy|proud|relieved|acha|khush|sukoon|walk)\b/i.test(lower);

  const memoryHint =
    payload.memoryFacts.length > 0
      ? isHinglish
        ? `Mujhe yaad hai aapne note kiya tha: "${payload.memoryFacts[0]}".`
        : `Keeping in mind what you saved earlier ("${payload.memoryFacts[0]}"), `
      : "";

  const moodHint = payload.recentMoodSummary
    ? isHinglish
      ? `Aapke recent check-in (${payload.recentMoodSummary}) ke hisaab se bhi thoda gentle pace rakhna helpful rahega.`
      : `Looking at your recent check-in (${payload.recentMoodSummary}), taking a gentle pace makes total sense.`
    : "";

  let core = "";
  let followUp = "";
  let followUpSuggestions: string[];

  if (mentionsSleep) {
    core = isHinglish
      ? `${memoryHint}Jab neend poori nahi hoti ya raat ko dimag chalta rehta hai, toh har chhoti cheez double heavy lagti hai. Yeh bilkul normal reaction hai, ismein aapki galti nahi hai.`
      : `${memoryHint}When sleep is short or your mind keeps replaying things at night, everything in the day feels twice as heavy. That is a natural response to exhaustion, not a personal failing.`;
    followUp = isHinglish
      ? "Aaj raat ke liye sirf ek chhota step sochein — jaise phone 20 minutes pehle door rakhna ya 4–6 slow breathing try karna. Abhi sabse zyada kya cheez dimag mein ghoom rahi hai?"
      : "Want to pick one gentle thing for tonight — like putting screens aside 20 minutes earlier or trying a slow 4–6 breath pause? What thought keeps looping loudest right now?";
    followUpSuggestions = isHinglish
      ? ["4–6 breathing pause karo", "Aaj ka sleep check-in save karo"]
      : ["Try a 4–6 breathing pause", "Log sleep in daily check-in"];
  } else if (mentionsStudy) {
    core = isHinglish
      ? `${memoryHint}Padhai aur exams ka pressure bahut real lag sakta hai, especially jab sab kuch ek saath yaad rakhna pade. Aapko aaj hi poora mountain climb nahi karna hai.`
      : `${memoryHint}Study and exam pressure can feel huge when it looks like everything needs to be finished at once. You do not have to climb the whole mountain tonight.`;
    followUp = isHinglish
      ? "Agar hum sabko 15 minutes ke liye side rakh kar sirf **ek chhota task** choose karein, toh abhi sabse doable step kya lagta hai?"
      : "If you zoom in to just the next 15 minutes, what is one tiny, doable step — or would a 60-second reset help first?";
    followUpSuggestions = isHinglish
      ? ["60-second pause lo", "Trusted adult ke liye message banao"]
      : ["Take a 60-second reset", "Check in my mood right now"];
  } else if (mentionsOverwhelm) {
    core = isHinglish
      ? `${memoryHint}Jab sab kuch ek saath heavy lagta hai, toh body thoda alert mode mein aa jaati hai. Aap bilkul safe ho ki is moment mein thoda slow ho sako.`
      : `${memoryHint}When thoughts speed up or everything feels loud at once, your nervous system is trying hard to protect you. It is completely okay to slow down right here.`;
    followUp = isHinglish
      ? "Kya aap chahenge ek **5-4-3-2-1 sensory grounding** try karna, ya bas yahin likh kar batana ki abhi sabse zyada kya tang kar raha hai?"
      : "Would it feel nicer to walk through a quiet **5-4-3-2-1 grounding pause**, or keep putting into words whatever feels heaviest right now?";
    followUpSuggestions = isHinglish
      ? ["5-4-3-2-1 grounding shuru karo", "Support options dekho"]
      : ["Open 5-4-3-2-1 grounding", "Explore support options"];
  } else if (mentionsPositive) {
    core = isHinglish
      ? `${memoryHint}Yeh sun kar bahut achha laga! Chhote-chhote calm moments aur steady wins ko notice karna bhi utna hi important hai.`
      : `${memoryHint}I'm really glad to hear there was a brighter or calmer pocket in your day. Noticing what brings even a little steadiness helps you spot what supports you.`;
    followUp = isHinglish
      ? "Kya koi ek cheez thi jisne aaj thoda help kiya, taaki hum usse check-in ya memory note mein yaad rakh sakein?"
      : "What helped make that moment feel a little lighter? Saving it in a check-in can be a helpful reminder on tougher days.";
    followUpSuggestions = isHinglish
      ? ["Aaj ka check-in save karo", "Memory note mein add karo"]
      : ["Save a daily check-in", "Keep a helpful note in memory"];
  } else {
    core = isHinglish
      ? `${memoryHint}Thank you yeh share karne ke liye. Zaroori nahi ki har feeling ke liye perfect words hon — aap jaise feel kar rahe ho, waisa hi likh sakte ho.`
      : `${memoryHint}Thank you for sharing what's on your mind. You don't need perfect words here — putting even a small piece of it down is enough.`;
    followUp = isHinglish
      ? "Is waqt kya cheez sabse zyada energy le rahi hai — ya aap chahenge thoda pause lena?"
      : "What feels like it is taking up the most room in your head right now — and would you like to unpack it together or take a brief pause?";
    followUpSuggestions = isHinglish
      ? ["Daily check-in kholo", "Small pause lo"]
      : ["Open daily check-in", "Take a small pause"];
  }

  const parts = [core, moodHint, followUp].filter((chunk) => chunk.trim().length > 0);
  return {
    reply: parts.join("\n\n"),
    safety,
    suggestedFact,
    followUpSuggestions,
  };
}
