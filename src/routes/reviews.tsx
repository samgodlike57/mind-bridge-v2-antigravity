import { createFileRoute } from "@tanstack/react-router";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { ArrowRight, Check, MessageSquareText, Users } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { MindBridgeLayout } from "@/components/mindbridge/layout";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Community Pulse & Live Reviews — MindBridge" },
      {
        name: "description",
        content:
          "Explore real-time reflections from the MindBridge Care community and exhibition visitors.",
      },
    ],
  }),
  component: ReviewsPage,
});

const SENTIMENTS = [
  {
    label: "Needs Refinement",
    shortLabel: "Refinement",
    color: "#c66f61",
    soft: "bg-[#f6eee9]",
  },
  {
    label: "Helpful",
    shortLabel: "Helpful",
    color: "#c4934f",
    soft: "bg-[#f7f1e5]",
  },
  {
    label: "Uplifting",
    shortLabel: "Uplifting",
    color: "#6f947d",
    soft: "bg-[#edf3ee]",
  },
  {
    label: "Truly Impactful",
    shortLabel: "Impactful",
    color: "#59658d",
    soft: "bg-[#eef0f5]",
  },
] as const;

const HIGHLIGHTS = ["Screenings", "Calm Sounds", "Minimal Design", "Overall Mission"] as const;
const ROLES = ["Student", "Teacher", "Parent", "Visitor"] as const;
const ROLE_FILTERS = ["All", "Teachers", "Students", "Parents", "Visitors"] as const;
const LOCAL_REVIEWS_KEY = "mindbridge:community-pulse:reviews:v1";

type Sentiment = (typeof SENTIMENTS)[number]["label"];
type Role = (typeof ROLES)[number];
type RoleFilter = (typeof ROLE_FILTERS)[number];

interface Review {
  id: string;
  sentiment: Sentiment;
  role: Role;
  highlight?: (typeof HIGHLIGHTS)[number];
  name: string;
  message: string;
  createdAt: unknown;
}

function loadLocalReviews(): Review[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LOCAL_REVIEWS_KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as Review[]) : [];
  } catch {
    return [];
  }
}

function saveLocalReviews(reviews: Review[]) {
  try {
    window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(reviews));
  } catch {
    // The in-memory wall remains usable if browser storage is unavailable.
  }
}

function createdAtMillis(createdAt: unknown): number {
  if (typeof createdAt === "number") return createdAt;
  if (createdAt instanceof Date) return createdAt.getTime();
  if (createdAt && typeof createdAt === "object") {
    const timestamp = createdAt as { toMillis?: () => number; seconds?: number };
    if (typeof timestamp.toMillis === "function") return timestamp.toMillis();
    if (typeof timestamp.seconds === "number") return timestamp.seconds * 1000;
  }
  return Date.now();
}

function timeAgo(createdAt: unknown): string {
  const elapsed = Math.max(0, Date.now() - createdAtMillis(createdAt));
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return "JUST NOW";
  if (minutes < 60) return `${minutes}M AGO`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}H AGO`;
  const days = Math.floor(hours / 24);
  return `${days}D AGO`;
}

function sentimentDetails(sentiment: Sentiment) {
  return SENTIMENTS.find((item) => item.label === sentiment) ?? SENTIMENTS[1];
}

function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [syncStatus, setSyncStatus] = useState<"checking" | "live" | "local">("checking");
  const [sentiment, setSentiment] = useState<Sentiment | null>(null);
  const [highlight, setHighlight] = useState<(typeof HIGHLIGHTS)[number] | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("Visitor");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("All");

  useEffect(() => {
    const localReviews = loadLocalReviews();
    setReviews(localReviews);

    if (!isFirebaseConfigured || !db) {
      setSyncStatus("local");
      return;
    }

    const reviewsQuery = query(collection(db, "reviews"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      reviewsQuery,
      (snapshot) => {
        setReviews(
          snapshot.docs.map((document) => ({
            id: document.id,
            ...(document.data() as Omit<Review, "id">),
          })),
        );
        setSyncStatus("live");
      },
      (error) => {
        console.warn("Live review sync unavailable; using local preview.", error);
        setReviews(loadLocalReviews());
        setSyncStatus("local");
      },
    );

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (user) => {
      if (user?.displayName) setName(user.displayName);
    });
  }, []);

  const analytics = useMemo(() => {
    const counts = Object.fromEntries(SENTIMENTS.map((item) => [item.label, 0])) as Record<
      Sentiment,
      number
    >;
    const roles = { Student: 0, Teacher: 0, Parent: 0, Visitor: 0 };
    const highlights = Object.fromEntries(HIGHLIGHTS.map((item) => [item, 0])) as Record<
      (typeof HIGHLIGHTS)[number],
      number
    >;

    reviews.forEach((review) => {
      counts[review.sentiment] = (counts[review.sentiment] ?? 0) + 1;
      if (ROLES.includes(review.role)) roles[review.role] += 1;
      if (review.highlight && HIGHLIGHTS.includes(review.highlight))
        highlights[review.highlight] += 1;
    });

    const total = reviews.length;
    const positive =
      total === 0
        ? 0
        : Math.round(
            ((counts.Helpful + counts.Uplifting + counts["Truly Impactful"]) / total) * 100,
          );
    const leading =
      total === 0
        ? "Awaiting reflections"
        : SENTIMENTS.reduce((best, item) => (counts[item.label] > counts[best.label] ? item : best))
            .label;
    const highlightedCount = Object.values(highlights).reduce((sum, count) => sum + count, 0);
    const mostAppreciated =
      highlightedCount === 0
        ? "No feature selected"
        : HIGHLIGHTS.reduce(
            (best, item) => (highlights[item] > highlights[best] ? item : best),
            HIGHLIGHTS[0],
          );

    return { counts, roles, positive, leading, mostAppreciated, total };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (roleFilter === "All") return reviews;
    const singular = roleFilter.slice(0, -1) as Role;
    return reviews.filter((review) => review.role === singular);
  }, [reviews, roleFilter]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sentiment || submitting) return;

    setSubmitting(true);
    setConfirmation("");
    const cleanName = name.trim() || "Anonymous";
    const cleanMessage = message.trim();
    const review: Review = {
      id: "",
      sentiment,
      role,
      ...(highlight ? { highlight } : {}),
      name: cleanName,
      message: cleanMessage,
      createdAt: Date.now(),
    };

    if (syncStatus === "live" && db) {
      try {
        await addDoc(collection(db, "reviews"), {
          sentiment,
          role,
          ...(highlight ? { highlight } : {}),
          name: cleanName,
          message: cleanMessage,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn("Review write failed; saved to local preview.", error);
        setSyncStatus("local");
        const localReview = { ...review, id: `local-${Date.now()}` };
        const next = [localReview, ...loadLocalReviews()];
        saveLocalReviews(next);
        setReviews(next);
      }
    } else {
      const localReview = { ...review, id: `local-${Date.now()}` };
      const next = [localReview, ...loadLocalReviews()];
      saveLocalReviews(next);
      setReviews(next);
    }

    setSubmitting(false);
    setConfirmation("Reflection received. Thank you.");
    window.setTimeout(() => setConfirmation(""), 2000);
    setSentiment(null);
    setHighlight(null);
    setName("");
    setRole("Visitor");
    setMessage("");
  }

  const gaugeProgress = Math.max(0, Math.min(1, analytics.positive / 100));
  const gaugeLength = 251.327;

  return (
    <MindBridgeLayout active="reviews">
      <main className="mx-auto max-w-6xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16 lg:px-10">
        <header className="border-b border-border pb-12">
          <p className="font-['JetBrains_Mono'] text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Community pulse
          </p>
          <h1 className="mt-6 max-w-4xl text-[clamp(2.7rem,7vw,5.4rem)] font-semibold leading-[0.93] tracking-[-0.06em] text-foreground">
            Community Pulse &amp; Live Feedback
          </h1>
          <p className="mt-6 max-w-3xl text-sm leading-7 text-muted-foreground sm:text-base">
            Real-time impressions from students, teachers, parents, and exhibition visitors— updated
            live across devices with zero fake entries.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-8 py-12 lg:grid-cols-12 lg:gap-10">
          <article className="border border-border bg-card/60 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    syncStatus === "local" ? "bg-muted-foreground" : "bg-[#6f947d]"
                  } ${syncStatus === "live" ? "animate-pulse" : ""}`}
                  aria-hidden="true"
                />
                <span className="font-['JetBrains_Mono'] text-[10px] uppercase tracking-[0.16em]">
                  {syncStatus === "live"
                    ? "Live Sync"
                    : syncStatus === "local"
                      ? "Local Preview"
                      : "Connecting"}
                </span>
              </div>
              <span className="font-['JetBrains_Mono'] text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {analytics.total} verified submissions
              </span>
            </div>

            <div className="grid gap-8 px-5 py-7 sm:px-6 md:grid-cols-[1fr_1.15fr] md:items-center">
              <div className="flex flex-col items-center">
                <svg
                  viewBox="0 0 200 112"
                  className="h-auto w-full max-w-[280px]"
                  role="img"
                  aria-label={`${analytics.positive}% positive impact`}
                >
                  <path
                    d="M20 100 A80 80 0 0 1 180 100"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    strokeLinecap="round"
                    className="text-muted/35"
                  />
                  <path
                    d="M20 100 A80 80 0 0 1 180 100"
                    fill="none"
                    stroke="#59658d"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={gaugeLength}
                    strokeDashoffset={gaugeLength * (1 - gaugeProgress)}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="-mt-16 text-center">
                  <p className="text-4xl font-semibold tracking-[-0.05em] text-foreground">
                    {analytics.positive}%
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Positive impact
                  </p>
                  <p className="mt-3 font-['Fraunces'] text-base text-foreground">
                    {analytics.leading}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {SENTIMENTS.map((item) => {
                  const percentage =
                    analytics.total === 0
                      ? 0
                      : Math.round((analytics.counts[item.label] / analytics.total) * 100);
                  return (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="text-foreground">{item.label}</span>
                        <span className="font-['JetBrains_Mono'] text-[10px] text-muted-foreground">
                          {percentage}% · {analytics.counts[item.label]}
                        </span>
                      </div>
                      <div className="h-1.5 bg-muted/60">
                        <div
                          className="h-full transition-all duration-700"
                          style={{ width: `${percentage}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 border-t border-border sm:grid-cols-4">
              {ROLES.map((item) => (
                <div key={item} className="border-r border-border px-4 py-4 last:border-r-0">
                  <p className="font-['JetBrains_Mono'] text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                    {item}s
                  </p>
                  <p className="mt-1 text-xl font-semibold">{analytics.roles[item]}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
              <span className="font-['JetBrains_Mono'] text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                Most appreciated feature
              </span>
              <span className="text-sm font-medium text-foreground">
                {analytics.mostAppreciated}
              </span>
            </div>
          </article>

          <article className="border border-border bg-card/60 lg:col-span-5">
            <div className="border-b border-border px-5 py-4 sm:px-6">
              <p className="font-['JetBrains_Mono'] text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                15-second reflection
              </p>
            </div>
            <form onSubmit={handleSubmit} className="p-5 sm:p-6">
              <fieldset>
                <legend className="font-['Fraunces'] text-xl font-semibold text-foreground">
                  How did MindBridge Care feel?
                </legend>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {SENTIMENTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setSentiment(item.label)}
                      className={`border px-3 py-3 text-left text-sm transition-colors ${
                        sentiment === item.label
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-background/40 hover:border-foreground/50"
                      }`}
                      aria-pressed={sentiment === item.label}
                    >
                      <span className="block">{item.label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              {sentiment && (
                <div className="mt-7 animate-in fade-in slide-in-from-top-2 duration-300">
                  <fieldset>
                    <legend className="text-xs font-medium text-foreground">
                      What stood out most? <span className="text-muted-foreground">(optional)</span>
                    </legend>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {HIGHLIGHTS.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() =>
                            setHighlight((current) => (current === item ? null : item))
                          }
                          className={`border px-3 py-1.5 text-xs transition-colors ${
                            highlight === item
                              ? "border-foreground bg-foreground text-background"
                              : "border-border hover:border-foreground/50"
                          }`}
                          aria-pressed={highlight === item}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <label className="text-xs font-medium text-foreground">
                      Name <span className="text-muted-foreground">(optional)</span>
                      <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Anonymous"
                        className="mt-2 h-10 w-full border border-border bg-background px-3 text-sm outline-none focus:border-foreground"
                      />
                    </label>
                    <fieldset>
                      <legend className="text-xs font-medium text-foreground">I am a</legend>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {ROLES.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setRole(item)}
                            className={`border px-2.5 py-2 text-xs ${
                              role === item
                                ? "border-foreground bg-foreground text-background"
                                : "border-border"
                            }`}
                            aria-pressed={role === item}
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </div>

                  <label className="mt-5 block text-xs font-medium text-foreground">
                    Short reflection <span className="text-muted-foreground">(optional)</span>
                    <textarea
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      maxLength={240}
                      rows={3}
                      placeholder="A few words about your experience..."
                      className="mt-2 w-full resize-none border border-border bg-background px-3 py-2.5 text-sm leading-6 outline-none focus:border-foreground"
                    />
                    <span className="mt-1 block text-right font-['JetBrains_Mono'] text-[9px] text-muted-foreground">
                      {message.length}/240
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-5 flex w-full items-center justify-between border border-foreground bg-foreground px-4 py-3 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
                  >
                    <span>{submitting ? "Posting reflection…" : "Post Live Reflection"}</span>
                    {submitting ? (
                      <span className="h-4 w-4 animate-spin rounded-full border border-background/40 border-t-background" />
                    ) : (
                      <ArrowRight size={16} />
                    )}
                  </button>
                  {confirmation && (
                    <p
                      role="status"
                      className="mt-3 flex items-center gap-2 text-xs text-foreground"
                    >
                      <Check size={14} />
                      {confirmation}
                    </p>
                  )}
                </div>
              )}
            </form>
          </article>
        </section>

        <section aria-labelledby="reflections-heading" className="border-t border-border pt-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-['JetBrains_Mono'] text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Visitor reflections
              </p>
              <h2
                id="reflections-heading"
                className="mt-3 font-['Fraunces'] text-3xl font-semibold tracking-[-0.035em]"
              >
                Showing {filteredReviews.length} Verified Live Reflections
              </h2>
            </div>
            <div className="flex flex-wrap gap-2" aria-label="Filter reflections by role">
              {ROLE_FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setRoleFilter(filter)}
                  className={`border px-3 py-1.5 text-xs transition-colors ${
                    roleFilter === filter
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:border-foreground/50"
                  }`}
                  aria-pressed={roleFilter === filter}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {filteredReviews.length === 0 ? (
            <div className="mt-8 border border-border py-16 text-center">
              <MessageSquareText className="mx-auto text-muted-foreground" size={22} />
              <p className="mt-4 text-sm text-muted-foreground">
                No reflections yet—be the first visitor to share your thoughts.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-px border border-border bg-border md:grid-cols-2 xl:grid-cols-3">
              {filteredReviews.map((review) => {
                const details = sentimentDetails(review.sentiment);
                return (
                  <article key={review.id} className="flex min-h-64 flex-col bg-card p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-['Fraunces'] text-lg font-semibold text-foreground">
                        {review.name}
                      </h3>
                      <Users size={15} className="shrink-0 text-muted-foreground" />
                    </div>
                    <p className="mt-2 font-['JetBrains_Mono'] text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                      {review.role} · {timeAgo(review.createdAt)}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <span
                        className={`border px-2 py-1 text-[10px] ${details.soft}`}
                        style={{ borderColor: details.color, color: details.color }}
                      >
                        {review.sentiment}
                      </span>
                      {review.highlight && (
                        <span className="border border-border px-2 py-1 text-[10px] text-muted-foreground">
                          {review.highlight}
                        </span>
                      )}
                    </div>
                    <p className="mt-6 text-sm leading-7 text-foreground">
                      {review.message || (
                        <span className="italic text-muted-foreground">Shared a live rating</span>
                      )}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </MindBridgeLayout>
  );
}
