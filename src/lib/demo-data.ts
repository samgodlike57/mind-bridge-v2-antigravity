import type { ChatThread, GuestCheckIn, MemoryFact } from "./guest-data";

function daysAgoIso(daysAgo: number, hourUtc = 14): string {
  const date = new Date(Date.now() - daysAgo * 86_400_000);
  date.setUTCHours(hourUtc, 30, 0, 0);
  return date.toISOString();
}

export function getSyntheticDemoCheckIns(): GuestCheckIn[] {
  return [
    {
      id: "demo-checkin-1",
      mood: 4,
      sleepHours: 7.5,
      triggerTags: ["Evening walk", "Friends"],
      durationNote: "Steady today",
      note: "[Sample] Took a 20-minute walk without my phone after finishing practice papers. Felt noticeably lighter.",
      createdAt: daysAgoIso(0),
    },
    {
      id: "demo-checkin-2",
      mood: 3,
      sleepHours: 6.5,
      triggerTags: ["Studies / Exams", "Overthinking"],
      durationNote: "Past 2 days",
      note: "[Sample] Mock test score worried me in the afternoon, though talking through my revision plan helped settle down.",
      createdAt: daysAgoIso(1),
    },
    {
      id: "demo-checkin-3",
      mood: 2,
      sleepHours: 5.5,
      triggerTags: ["Sleep", "Studies / Exams"],
      durationNote: "A few days",
      note: "[Sample] Stayed up late revising and woke up foggy. Small tasks felt heavier than usual.",
      createdAt: daysAgoIso(2),
    },
    {
      id: "demo-checkin-4",
      mood: 2,
      sleepHours: 5.0,
      triggerTags: ["Late screens", "Sleep"],
      durationNote: "A few days",
      note: "[Sample] Couldn't switch my mind off at night; scrolling made time disappear.",
      createdAt: daysAgoIso(3),
    },
    {
      id: "demo-checkin-5",
      mood: 3,
      sleepHours: 7.0,
      triggerTags: ["Family", "Music"],
      durationNote: "Just today",
      note: "[Sample] Quiet morning tea with family and listened to music before studying.",
      createdAt: daysAgoIso(4),
    },
    {
      id: "demo-checkin-6",
      mood: 4,
      sleepHours: 8.0,
      triggerTags: ["Rest", "Outdoors"],
      durationNote: "Weekend",
      note: "[Sample] Caught up on sleep and spent time outside with cousins.",
      createdAt: daysAgoIso(6),
    },
    {
      id: "demo-checkin-7",
      mood: 2,
      sleepHours: 6.0,
      triggerTags: ["Overthinking", "School / College"],
      durationNote: "1-2 weeks on and off",
      note: "[Sample] Felt pressure comparing my speed with classmates before lunch.",
      createdAt: daysAgoIso(8),
    },
    {
      id: "demo-checkin-8",
      mood: 3,
      sleepHours: 7.0,
      triggerTags: ["Routine"],
      durationNote: "Steady",
      note: "[Sample] Kept a shorter checklist of two priorities instead of ten.",
      createdAt: daysAgoIso(10),
    },
    {
      id: "demo-checkin-9",
      mood: 5,
      sleepHours: 8.5,
      triggerTags: ["Friends", "Rest"],
      durationNote: "Good day",
      note: "[Sample] Laughed a lot after badminton practice and slept early.",
      createdAt: daysAgoIso(12),
    },
  ];
}

export function getSyntheticDemoMemoryFacts(): MemoryFact[] {
  return [
    {
      id: "demo-mem-1",
      fact: "[Sample] Prefers short, practical suggestions and casual Hinglish when feeling overloaded.",
      createdAt: daysAgoIso(5),
    },
    {
      id: "demo-mem-2",
      fact: "[Sample] Sleep below 6 hours usually makes morning concentration harder the next day.",
      createdAt: daysAgoIso(3),
    },
    {
      id: "demo-mem-3",
      fact: "[Sample] Taking a quiet walk or drinking water before talking helps calm racing thoughts.",
      createdAt: daysAgoIso(1),
    },
  ];
}

export function getSyntheticDemoThreads(): ChatThread[] {
  return [
    {
      id: "demo-thread-1",
      title: "[Sample] Late-night study pressure",
      language: "hinglish",
      includeMoodContext: true,
      createdAt: daysAgoIso(1, 16),
      updatedAt: daysAgoIso(1, 16),
      messages: [
        {
          id: "demo-msg-1",
          role: "user",
          content:
            "Exams paas aa rahe hain aur raat ko dimag rukta hi nahi, lagta hai kuch yaad nahi rahega.",
          createdAt: daysAgoIso(1, 16),
        },
        {
          id: "demo-msg-2",
          role: "assistant",
          content:
            "Yeh bilkul understandable hai — jab syllabus bada lagta hai aur neend kam hoti hai, toh dimag sab kuch ek saath solve karne ki koshish karta hai.\n\nAbhi poora syllabus solve karne ki zaroorat nahi hai. Kya hum aaj sirf **ek chhota 20-minute topic** ya **60-second pause** choose karein taaki body thodi settle ho sake?",
          createdAt: daysAgoIso(1, 16),
        },
      ],
    },
  ];
}
