import { assessTextSafety, type CompanionLanguage, type SafetyAssessment } from "./triage";

export interface CompanionContextPayload {
  language: CompanionLanguage;
  messages: readonly { role: "user" | "assistant"; content: string }[];
  memoryFacts: readonly string[];
  recentMoodSummary?: string;
  userName?: string;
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

type TherapyTheme =
  "sleep" | "study" | "overwhelm" | "sadness" | "conflict" | "positive" | "general";

function detectTherapyTheme(text: string): TherapyTheme {
  const lower = text.toLowerCase();
  if (
    /\b(sleep(?:ing)?|tired|insomnia|exhausted|neend|raat|thak\w*|awake|nightmares?)\b/i.test(lower)
  ) {
    return "sleep";
  }
  if (
    /\b(exams?|stud(?:y|ies|ying)|school|college|marks|tests?|padhai|homework|pressure|syllabus|grades?)\b/i.test(
      lower,
    )
  ) {
    return "study";
  }
  if (
    /\b(overwhelm(?:ed|ing)?|anxious|anxiety|panic(?:king|ky)?|stress(?:ed|ing)?|racing|ghabra\w*|tension|heart|breath(?:e|ing)?|scared)\b/i.test(
      lower,
    )
  ) {
    return "overwhelm";
  }
  if (
    /\b(sad|lonely|alone|worthless|failure|disappointed|cry(?:ing)?|udaas|akela|guilt|behind|empty)\b/i.test(
      lower,
    )
  ) {
    return "sadness";
  }
  if (
    /\b(parents?|mom|dad|family|friends?|arguments?|fight(?:ing)?|misunderstood|ghar|dost|compar(?:e|ed|ing))\b/i.test(
      lower,
    )
  ) {
    return "conflict";
  }
  if (
    /\b(better|good|calm(?:er)?|happy|proud|relieved|acha|khush|sukoon|walk(?:ed|ing)?|helped|manag(?:e|ing))\b/i.test(
      lower,
    )
  ) {
    return "positive";
  }
  return "general";
}

function summarizeUserHistoryTheme(
  messages: readonly { role: "user" | "assistant"; content: string }[],
): TherapyTheme {
  const combined = messages
    .filter((m) => m.role === "user")
    .slice(-4)
    .map((m) => m.content)
    .join(" ");
  return detectTherapyTheme(combined);
}

export function buildReflectiveFallbackReply(
  payload: CompanionContextPayload,
): CompanionFallbackResult {
  const userMessages = payload.messages.filter((msg) => msg.role === "user");
  const turnNumber = Math.max(1, userMessages.length);
  const lastUserMessage = userMessages.at(-1)?.content.trim() ?? "";
  const safety = assessTextSafety(lastUserMessage, payload.language);
  const suggestedFact = extractSuggestedMemoryFact(lastUserMessage);
  const isHinglish = payload.language === "hinglish";

  if (safety.crisisDetected) {
    const reply = isHinglish
      ? [
          "Main yahin hoon aur aap jo feel kar rahe ho usse bilkul lightly nahi le raha. Abhi aapka safe rehna sabse important hai.",
          "",
          "Please is waqt akele mat raho — kisi trusted adult (parent, family member, teacher) ke paas jao, ya **Tele-MANAS (14416)** / **CHILDLINE (1098)** par call karo. MindBridge automatic alerts nahi bhejta, isliye direct call ya kisi bharosemand insaan ko batana sabse safe step hai.",
          "",
          "Agar abhi bolna mushkil lag raha hai, toh bas ek glass paani piyo aur kisi safe insaan ke paas baith jao.",
        ].join("\n")
      : [
          "Thank you for trusting this space with something so heavy. Your safety matters most right now, and you don't have to carry this alone.",
          "",
          "Please reach out to a trusted adult near you or call a free 24×7 helpline right now — **Tele-MANAS at 14416** or **CHILDLINE at 1098** (if you're under 18), or **112** if there is immediate danger. MindBridge does not notify anyone automatically, so reaching out directly is the safest step.",
          "",
          "If speaking feels difficult right now, you can open **Get support** to copy a short two-line message to send to someone you trust.",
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

  const currentTheme = detectTherapyTheme(lastUserMessage);
  const theme: TherapyTheme =
    currentTheme === "general" && turnNumber > 1
      ? summarizeUserHistoryTheme(payload.messages)
      : currentTheme;

  const displayName = payload.userName?.trim();
  const personalGreeting =
    displayName && turnNumber === 1
      ? isHinglish
        ? `${displayName}, main yahin hoon—aap jo bhi mehsoos kar rahe ho, usse akele uthane ki zaroorat nahi.`
        : `${displayName}, I'm right here with you—take one slow breath, you don't have to hold all of this alone.`
      : "";

  const memoryHint =
    payload.memoryFacts.length > 0
      ? isHinglish
        ? `Mujhe yaad hai aapne pehle bataya tha ("${payload.memoryFacts[0]}"). `
        : `Holding gently onto what you shared before ("${payload.memoryFacts[0]}"), `
      : "";

  const moodHint =
    turnNumber === 1 && payload.recentMoodSummary
      ? isHinglish
        ? `Aapke recent check-in (${payload.recentMoodSummary}) ko dekhte hue, aaj khud par thodi narmi rakhna bilkul zaroori hai.`
        : `Especially after your recent check-in (${payload.recentMoodSummary}), being extra gentle with yourself today makes complete sense.`
      : "";

  // Session Phase shifts cleanly across turns just like a real structured therapy session:
  // Phase 1 (Turn 1): Attuned validation + nervous-system/thought mapping
  // Phase 2 (Turn 2): Evidence-based CBT/ACT/DBT cognitive or somatic intervention
  // Phase 3 (Turn 3+): Collaborative tiny recovery experiment + self-agency integration
  const phase = turnNumber === 1 ? 1 : turnNumber === 2 ? 2 : 3;

  let validation = "";
  let intervention = "";
  let question = "";
  let followUpSuggestions: string[];

  if (theme === "sleep") {
    if (phase === 1) {
      validation = isHinglish
        ? `${memoryHint}Jab neend poori nahi hoti ya raat ko dimag overactive ho jaata hai, toh subah har chhota kaam double heavy lagta hai. Yeh nervous system ki thakan ka normal signal hai, aapki koi kami nahi.`
        : `${memoryHint}When sleep drops off or your mind stays on guard at night, even small daytime demands feel twice as heavy. That is a natural fatigue response from your nervous system—not a personal flaw.`;
      intervention = isHinglish
        ? "**Session check:** Raat ko jab neend nahi aati, aksar mind incomplete worries ko solve karne ki koshish karta hai jab body actually rest maang rahi hoti hai."
        : "**Let's notice the pattern:** Often at night the brain tries to problem-solve tomorrow while the body is asking for down-regulation.";
      question = isHinglish
        ? "Aankhein band karne par sabse zyada kaunsa thought ya worry loop ghoomti rehti hai?"
        : "When you try to rest, what specific thought or unfinished worry tends to loop loudest?";
    } else if (phase === 2) {
      validation = isHinglish
        ? "Jo aapne share kiya usse samajh aata hai ki aapka mind raat ko bhi 'alert mode' off nahi kar paa raha."
        : "What you just named explains why your mind feels stuck in alert mode instead of powering down.";
      intervention = isHinglish
        ? "**Therapy tool (Brain Dump + 4–6 Exhale):** Sone se 20 min pehle worrying thoughts ko ek kagaz par likh kar 'kal 10 baje dekhunga' label kar dena dimag ko permission deta hai chhodne ki. Phir **4 second inhale, 6 second slow exhale** heart rate ko calm karta hai."
        : '**Guided skill (Cognitive Offload + 4–6 Exhale):** Writing the looping worry down and tagging it *"I will look at this at 10 AM tomorrow"* helps your brain stop rehearsing it overnight. Pairing that with a **4s in / 6s out exhale** signals physical safety.';
      question = isHinglish
        ? "Aaj raat inmein se kaunsa chhota experiment aapke liye sabse realistic lagta hai?"
        : "Which of those two tiny shifts feels most doable for tonight—parking the thought on paper, or a 2-minute 4–6 breath wind-down?";
    } else {
      validation = isHinglish
        ? "Bahut achha — recovery ek raat mein perfect hone se nahi, chhote consistent shifts se aati hai."
        : "That awareness itself is real progress. Recovery from exhaustion builds through small repeatable signals of safety, not overnight perfection.";
      intervention = isHinglish
        ? "**Tonight's Anchor:** Bas aaj raat 15 minutes pehle screen brightness kam karke **Small pause → Rest 4–7–8** try karna aur kal check-in mein sleep hours note karna."
        : "**Tonight's Micro-Experiment:** Give yourself permission to aim for just 20 minutes of quiet wind-down using **Small pause (4–7–8)**, then track tomorrow's shift in Daily check-in.";
      question = isHinglish
        ? "Kya aap chahenge ki hum abhi ek quick kinder thought note karein jo aapko raat ko remind kare?"
        : "Before wrapping this piece up, what is one kind, realistic sentence you want to tell yourself if you wake up worried tonight?";
    }
    followUpSuggestions = isHinglish
      ? ["Rest 4–7–8 pause try karo", "Sleep check-in log karo"]
      : ["Try Rest 4–7–8 wind-down", "Log sleep in Daily check-in"];
  } else if (theme === "study") {
    if (phase === 1) {
      validation = isHinglish
        ? `${memoryHint}Padhai aur exams ka pressure bahut heavy lag sakta hai jab poora syllabus ek hi giant wall jaisa dikhe. Jab task bahut bada lagta hai, toh mind freeze ho jaata hai.`
        : `${memoryHint}Academic pressure hits hardest when your brain views the whole syllabus as one giant wall. That frozen or stressed feeling happens when demand looks bigger than today's energy.`;
      intervention = isHinglish
        ? "**Session focus:** Hum abhi poora result solve nahi karenge—pehle samjhenge ki pressure ka main trigger kya hai."
        : "**Session focus:** Instead of trying to fix the entire exam season in one breath, let's zoom into the exact friction point.";
      question = isHinglish
        ? "Abhi sabse zyada darr kis baat se lag raha hai — syllabus ke size se, expectations se, ya lagne se ki time kam hai?"
        : "Right now, is the heaviest pressure coming from the sheer amount of material, outside expectations, or feeling behind on time?";
    } else if (phase === 2) {
      validation = isHinglish
        ? "Thank you itna clearly batane ke liye—yeh pressure kaafi real hai, par perfectionism aur fear aksar reality ko exaggerate kar dete hain."
        : "Naming that makes complete sense—when fear spikes, our brain often slips into *all-or-nothing thinking* (\"if I can't master all of it now, I'm failing\").";
      intervention = isHinglish
        ? "**CBT Reframe + 15-Minute Behavioral Activation:** Socho *'Mujhe aaj poora khatam karna hai'* ko badal kar *'Agle 15 minutes sirf ek concept samajhna kaafi hai'*. Chhota action anxiety ke freeze cycle ko todta hai."
        : '**CBT Reframe + Behavioral Activation:** Try replacing *"I have to catch up on everything today"* with *"Finishing 15 honest minutes on one sub-topic is a full win for right now."* Action breaks perfectionism freeze far better than self-criticism.';
      question = isHinglish
        ? "Agar sirf agle 15 minutes ki baat karein, toh sabse chhota aur easy starting step kya ho sakta hai?"
        : "If you shrink the horizon to just the next 15 minutes, what is the smallest, lowest-friction task you could touch?";
    } else {
      validation = isHinglish
        ? "Solid step! Jab aap pressure ko small manageable blocks mein todte ho, tab confidence wapas aana start hota hai."
        : "That is a grounded, realistic boundary. Breaking overwhelm into tiny wins is exactly how momentum returns.";
      intervention = isHinglish
        ? "**Recovery Checkpoint:** 15 minute ke block ke baad 2 minute paani peene aur shoulders relax karne ka break lena—aur chhote progress ko **Small Wins Jar** mein save karna."
        : "**Recovery Plan:** Do just that one small block, pause for water afterward, and drop it into your **Small Wins Jar** so your brain registers progress instead of only counting what remains.";
      question = isHinglish
        ? "Isse pehle ki aap start karo, kya mind mein koi aur doubt ya self-critical thought aa raha hai?"
        : "As you picture taking that tiny step, is there any lingering doubt or self-critical voice we should gently untangle first?";
    }
    followUpSuggestions = isHinglish
      ? ["Thought Untangler kholo", "15m focus pause lo"]
      : ["Open Thought Untangler", "Try a 60s focus reset"];
  } else if (theme === "overwhelm") {
    if (phase === 1) {
      validation = isHinglish
        ? `${memoryHint}Jab sab kuch ek saath dimag mein ghoomne lagta hai, toh body ka alarm system on ho jaata hai. Aap weak nahi ho—aapka nervous system bas overloaded feel kar raha hai.`
        : `${memoryHint}When everything feels loud at once, your body's alarm system switches on to protect you. Feeling overwhelmed isn't weakness—it's simply an overloaded nervous system asking for space.`;
      intervention = isHinglish
        ? "**Pehle body ko anchor karein:** Sochne se pehle 10 seconds ke liye apne feet zameen par feel karna aur ek lamba exhale lena."
        : "**Start with the body first:** Before analyzing thoughts, letting your shoulders drop and lengthening one exhale helps lower the physical alarm.";
      question = isHinglish
        ? "Is waqt anxiety body mein kahan feel ho rahi hai (chest, stomach, head), ya kaunsi ek baat sabse tez chal rahi hai?"
        : "Notice gently without judging: do you feel this more in your body (tight chest, restless energy), or as one fast-looping thought?";
    } else if (phase === 2) {
      validation = isHinglish
        ? "Us signal ko notice karna hi aadhi tension kam kar deta hai—kyunki ab aap uske andar fasse nahi, usse dekh paa rahe ho."
        : "Noticing that signal creates helpful distance—you are observing the wave rather than being pulled under by it.";
      intervention = isHinglish
        ? "**ACT Defusion + DBT Grounding:** Thought ko fact manne ki jagah bol kar dekho: *'Mujhe yeh thought aa raha hai ki sab bigad jayega.'* Yeh chhota shift panic ko soften karta hai, aur **5-4-3-2-1 Grounding** present moment wapas laata hai."
        : '**ACT Defusion + DBT Grounding:** Instead of treating an anxious prediction as guaranteed truth, try framing it as *"My mind is telling me the story that..."* Pairing this with **5-4-3-2-1 sensory grounding** brings your brain back to immediate safety.';
      question = isHinglish
        ? "Abhi aapke aas-paas koi 3 calm cheezein kaunsi dikh rahi hain, ya is thought ko agar ek friend bolta toh aap unhe kya kehte?"
        : "If a close friend sat beside you saying that exact worried thought, what calm, realistic thing would you remind them of?";
    } else {
      validation = isHinglish
        ? "Bahut achhe se reflect kiya aapne. Apne aap se wahi kindness rakhna recovery ka core hissa hai."
        : "That gentler voice you just found is a real grounding anchor—practicing self-compassion steadily rewires how you meet stress.";
      intervention = isHinglish
        ? "**Next Safe Step:** Agar mood abhi bhi high hai toh **Small pause → Visual Anchor** 1 minute try karein, ya **Thought Untangler** mein isse save kar lein."
        : "**Next Grounding Step:** You can capture that kinder perspective in **Thought Untangler** or use **Small pause (Visual Anchor)** for 60 quiet seconds.";
      question = isHinglish
        ? "Abhi 1 se 10 mein tension pehle se thodi kam hui kya, ya kuch aur share karna hai?"
        : "Checking in lightly: does the weight feel even 10% steadier now, or is there another layer you'd like to talk through?";
    }
    followUpSuggestions = isHinglish
      ? ["5-4-3-2-1 grounding karo", "Visual Anchor kholo"]
      : ["Open 5-4-3-2-1 grounding", "Try Visual Anchor pause"];
  } else if (theme === "sadness" || theme === "conflict") {
    if (phase === 1) {
      validation = isHinglish
        ? `${memoryHint}Jab dil heavy ho ya lagta hai ki koi samajh nahi raha, toh akelapan aur self-doubt bahut real lagte hain. Aapki feelings completely valid hain.`
        : `${memoryHint}Carrying heavy sadness, hurt, or feeling misunderstood takes quiet emotional energy. Your feelings don't need to be justified to deserve warmth and space here.`;
      intervention = isHinglish
        ? "**Safe Reflection:** Aksar jab hum hurt hote hain, toh andar ka critic aur zyada harsh ho jaata hai."
        : "**Gentle check-in:** Often when we feel hurt or disconnected, an inner critic gets louder and blames us for everything.";
      question = isHinglish
        ? "Kya koi specific baat ya moment hua aaj jisne sabse zyada hurt kiya, ya bas ek general heaviness chal rahi hai?"
        : "Did a specific moment or conversation leave this sting today, or has it been a quiet heaviness building up over days?";
    } else if (phase === 2) {
      validation = isHinglish
        ? "Dil par yeh weight mehsoos hona samajh aata hai—especially jab aap try kar rahe ho aur phir bhi unsupported feel ho."
        : "It makes complete sense that this feels painful—especially when you care deeply or feel unseen by people around you.";
      intervention = isHinglish
        ? "**Self-Compassion & Boundary Lens:** Ek rule try karein: *Feeling rejected ya disappointed hona iska matlab yeh nahi ki aap 'not enough' ho.* Kabhi-kabhi doosron ki limitations ya communication gap unke baare mein hota hai, aapki worth ke baare mein nahi."
        : "**Compassion & Perspective Check:** One painful stretch or misunderstanding does not define your worth or your whole story. Separating *what happened* from *harsh labels about yourself* creates breathing room to heal.";
      question = isHinglish
        ? "Aaj ke liye aapko sabse zyada kis cheez ki zaroorat feel ho rahi hai — suna jaana, thoda rest, ya kisi bharosemand insaan se baat karna?"
        : "If you listen closely to what you need right now, is it rest, safe space to vent, or reaching out to someone supportive?";
    } else {
      validation = isHinglish
        ? "Apni needs ko pehchanna hi emotional recovery ki sabse strong shuruat hai."
        : "Listening to what you actually need—instead of pushing it down—is a real turning point in caring for yourself.";
      intervention = isHinglish
        ? "**Gentle Support Action:** Agar kisi friend, counselor, ya parent ko message bhejna hard lag raha hai, toh **Get support** page par readymade **Starter message builder** aapke liye words easy kar sakta hai."
        : "**Supportive Next Step:** If reaching out feels awkward to word from scratch, **Get support → Starter message builder** gives gentle scripts you can copy and personalize in seconds.";
      question = isHinglish
        ? "Kya aaj aap kisi ek trusted insaan ya calming activity ke saath 10 minutes spend kar sakte ho?"
        : "Who is one safe person—or one gentle comforting activity—you could lean on for 10 minutes today?";
    }
    followUpSuggestions = isHinglish
      ? ["Starter message builder dekho", "Check-in save karo"]
      : ["Open Starter message builder", "Log a daily check-in"];
  } else if (theme === "positive") {
    validation = isHinglish
      ? `${memoryHint}Yeh padh kar genuinely achha laga! Therapy aur recovery mein sirf mushkil din nahi, chhote steady wins notice karna bhi mindset ko strength deta hai.`
      : `${memoryHint}I'm really glad there was a steadier or lighter pocket today. In emotional recovery, noticing what works helps build resilience just as much as unpacking hard days.`;
    intervention = isHinglish
      ? "**Positive Savoring:** Jab bhi koi calm ya proud moment aaye, 15 seconds ruk kar notice karein ki body mein kaisa feel hua aur kis action ne madad ki."
      : "**Savoring What Helps:** Pausing for 15 seconds to name *why* a moment felt lighter helps train your brain to recall helpful habits on tougher afternoons.";
    question = isHinglish
      ? "Aaj kis chhoti cheez ne sabse zyada difference banaya — taaki hum usse **Small Wins Jar** ya memory mein rakh sakein?"
      : "What small choice or moment made the biggest difference today, so you can keep it in your **Small Wins Jar** for harder days?";
    followUpSuggestions = isHinglish
      ? ["Small Wins Jar mein save karo", "Daily check-in log karo"]
      : ["Save to Small Wins Jar", "Log a daily check-in"];
  } else {
    if (phase === 1) {
      validation = isHinglish
        ? `${memoryHint}Thank you apne thoughts yahan laane ke liye. Yahan koi judgment ya jaldi nahi hai—jo bhi mann mein hai, simple words mein rakh sakte ho.`
        : `${memoryHint}Thank you for opening up here. There is no rush and no need to filter or polish anything—sharing even a rough outline helps take pressure off.`;
      intervention = isHinglish
        ? "**Session Opening:** Hum ek-ek layer karke dekh sakte hain ki aaj aapke mood aur energy par sabse zyada asar kis cheez ka hai."
        : "**Let's gently orient:** Together we can sort out what feels loudest right now versus what can wait until later.";
      question = isHinglish
        ? "Agar aap aaj ke din ko ek word ya feeling dein, toh woh kya hoga — aur abhi sabse zyada energy kya cheez le rahi hai?"
        : "If you picked one word for how today feels right now, what would it be—and what feels like it's taking up the most mental space?";
    } else {
      validation = isHinglish
        ? "Aap jo describe kar rahe ho woh kaafi meaningful clarity hai—apne feelings ko name dena nervous system ko settle karne mein help karta hai."
        : "Putting words around your experience like that actually helps calm the brain's threat response—naming feelings makes them more workable.";
      intervention = isHinglish
        ? "**Gentle Check-In Lens:** Sochiye, is situation mein kya cheez aapke control mein hai (agle 1 hour ke liye), aur kya aap abhi ke liye side rakh sakte ho?"
        : '**Circle of Control Check:** When things feel tangled, dividing them into *"what I can gently influence in the next hour"* versus *"what I can pause worrying about for tonight"* restores steadiness.';
      question = isHinglish
        ? "Agle ek ghante ke liye sirf ek chhoti si gentle cheez kya ho sakti hai jo aapke liye helpful rahe?"
        : "Looking just at the next hour, what is one gentle thing—rest, clarity, or a small step—that would support you most?";
    }
    followUpSuggestions = isHinglish
      ? ["Feelings Explorer kholo", "Small pause try karo"]
      : ["Open Feelings Explorer", "Take a small pause"];
  }

  const parts = [personalGreeting, validation, moodHint, intervention, question].filter(
    (chunk) => chunk.trim().length > 0,
  );
  return {
    reply: parts.join("\n\n"),
    safety,
    suggestedFact,
    followUpSuggestions,
  };
}
