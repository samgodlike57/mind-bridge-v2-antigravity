import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  BedDouble,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Heart,
  LockKeyhole,
  MessageCircleHeart,
  Sparkles,
  Trash2,
  Wind,
  X,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CrisisCard } from "@/components/mindbridge/crisis-card";
import { FeelingsPicker } from "@/components/mindbridge/feelings-picker";
import { MoodMosaic } from "@/components/mindbridge/mood-mosaic";
import { GuardianGate } from "@/components/mindbridge/guardian-gate";
import { MindBridgeLayout } from "@/components/mindbridge/layout";
import { useMindBridge } from "@/components/mindbridge/mindbridge-provider";
import { PdfExportDialog } from "@/components/mindbridge/pdf-export-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { GuestCheckIn } from "@/lib/guest-data";
import { assessTextSafety, summarizeCheckInPatterns } from "@/lib/triage";

const MOODS = [
  { value: 1, label: "Very low", face: "😔" },
  { value: 2, label: "Low", face: "😟" },
  { value: 3, label: "Okay", face: "😐" },
  { value: 4, label: "Good", face: "🙂" },
  { value: 5, label: "Very good", face: "😊" },
] as const;

const TRIGGER_PRESETS = [
  "Studies / Exams",
  "Sleep",
  "Friends",
  "Family",
  "Overthinking",
  "Screen time",
  "Rest / Outdoors",
  "Health",
] as const;

const DURATION_PRESETS = ["Just today", "A few days", "1–2 weeks", "2+ weeks"] as const;
const SLEEP_PRESETS = ["5", "6", "7", "8", "9"] as const;

export const Route = createFileRoute("/check-in")({
  head: () => ({
    meta: [
      { title: "Daily check-in — MindBridge" },
      {
        name: "description",
        content:
          "Save a private mood & sleep check-in, name feelings cleanly, notice trends over time, and download a non-diagnostic doctor-ready PDF.",
      },
      { property: "og:title", content: "Daily check-in — MindBridge" },
      {
        property: "og:description",
        content: "A private place to notice how you feel and export observations at your own pace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CheckInPage,
});

function CheckInPage() {
  const navigate = useNavigate();
  const {
    isReady,
    authUser,
    demoMode,
    checkIns,
    consentSatisfied,
    saveCheckIn,
    updateCheckIn,
    deleteCheckIn,
    panicWipeGuest,
    toggleDemoMode,
  } = useMindBridge();

  const [selectedMood, setSelectedMood] = useState<GuestCheckIn["mood"] | null>(null);
  const [sleepHours, setSleepHours] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedFeelings, setSelectedFeelings] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState("");
  const [durationNote, setDurationNote] = useState("");
  const [notes, setNotes] = useState("");
  const [showMoreContext, setShowMoreContext] = useState(false);
  const [showFeelingsFinder, setShowFeelingsFinder] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rangeFilter, setRangeFilter] = useState<"7d" | "30d" | "all">("30d");
  const [isWipeOpen, setIsWipeOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [lastSavedEntry, setLastSavedEntry] = useState<GuestCheckIn | null>(null);

  const visibleEntries = useMemo(() => {
    if (rangeFilter === "all") return checkIns;
    const days = rangeFilter === "7d" ? 7 : 30;
    const cutoff = Date.now() - days * 86_400_000;
    return checkIns.filter((item) => Date.parse(item.createdAt) >= cutoff);
  }, [checkIns, rangeFilter]);

  const chartData = useMemo(() => {
    return visibleEntries
      .slice(0, 14)
      .reverse()
      .map((entry) => ({
        date: new Date(entry.createdAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        mood: entry.mood,
        sleep: entry.sleepHours,
        label: MOODS.find((m) => m.value === entry.mood)?.label ?? String(entry.mood),
      }));
  }, [visibleEntries]);

  const patterns = useMemo(() => summarizeCheckInPatterns(visibleEntries), [visibleEntries]);
  const noteSafety = useMemo(
    () => assessTextSafety(lastSavedEntry?.note ?? notes),
    [lastSavedEntry?.note, notes],
  );

  const gentlePrompt = useMemo(() => {
    if (selectedMood === null) return "A moment, a feeling, or something on your mind…";
    if (selectedMood <= 2) {
      return "It makes sense to go gently today. Want to note what weighed on you—or skip straight to saving?";
    }
    if (selectedMood === 3) {
      return "Anything small that helped or drained energy today?";
    }
    return "What helped today feel a bit steadier or lighter?";
  }, [selectedMood]);

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag].slice(0, 8),
    );
  }

  function toggleFeelingWord(word: string) {
    setSelectedFeelings((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word].slice(0, 3),
    );
  }

  function handleAddCustomTag() {
    const cleaned = customTagInput.trim().slice(0, 28);
    if (!cleaned) return;
    if (!selectedTags.includes(cleaned)) {
      setSelectedTags((prev) => [...prev, cleaned].slice(0, 8));
    }
    setCustomTagInput("");
  }

  function startEdit(entry: GuestCheckIn) {
    setEditingId(entry.id);
    setSelectedMood(entry.mood);
    setSleepHours(entry.sleepHours !== null ? String(entry.sleepHours) : "");
    setSelectedTags(entry.triggerTags ?? []);
    setSelectedFeelings([]);
    setDurationNote(entry.durationNote ?? "");
    setNotes(entry.note);
    if ((entry.triggerTags?.length ?? 0) > 0 || entry.durationNote) {
      setShowMoreContext(true);
    }
    setStatusMessage("Editing saved check-in — make changes and click Update.");
  }

  function resetForm() {
    setEditingId(null);
    setSelectedMood(null);
    setSleepHours("");
    setSelectedTags([]);
    setSelectedFeelings([]);
    setCustomTagInput("");
    setDurationNote("");
    setNotes("");
  }

  async function handleSaveCheckIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selectedMood === null || !isReady) return;

    const parsedSleep = sleepHours.trim() === "" ? null : Number(sleepHours);
    if (
      parsedSleep !== null &&
      (!Number.isFinite(parsedSleep) || parsedSleep < 0 || parsedSleep > 24)
    ) {
      setStatusMessage("Enter sleep between 0 and 24 hours, or leave it blank.");
      return;
    }

    const mergedTags = Array.from(new Set([...selectedTags, ...selectedFeelings])).slice(0, 10);

    try {
      if (editingId) {
        const existing = checkIns.find((e) => e.id === editingId);
        if (existing) {
          const updated: GuestCheckIn = {
            ...existing,
            mood: selectedMood,
            sleepHours: parsedSleep,
            note: notes.trim(),
            triggerTags: mergedTags,
            durationNote: durationNote.trim() || null,
          };
          await updateCheckIn(updated);
          setLastSavedEntry(updated);
          setStatusMessage("Check-in updated.");
        }
      } else {
        const saved = await saveCheckIn({
          mood: selectedMood,
          sleepHours: parsedSleep,
          note: notes.trim(),
          triggerTags: mergedTags,
          durationNote: durationNote.trim() || null,
        });
        setLastSavedEntry(saved);
        setStatusMessage(
          authUser ? "Check-in saved to your account." : "Your check-in is saved in this browser.",
        );
      }
      resetForm();
    } catch {
      setStatusMessage(
        "Could not save your check-in right now. Check browser storage or connection and try again.",
      );
    }
  }

  function handlePanicWipe() {
    panicWipeGuest();
    resetForm();
    setLastSavedEntry(null);
    setStatusMessage("MindBridge browser data has been cleared.");
    setIsWipeOpen(false);
  }

  if (isReady && !consentSatisfied && !demoMode) {
    return (
      <MindBridgeLayout active="check-in">
        <section className="page-intro" aria-labelledby="checkin-page-title">
          <div className="eyebrow">
            <span /> YOUR DAILY CHECK-IN
          </div>
          <h1 id="checkin-page-title">How are you feeling right now?</h1>
          <p>Pick whatever feels closest. Optional details can always be skipped.</p>
        </section>
        <GuardianGate featureName="saving your daily check-in" />
      </MindBridgeLayout>
    );
  }

  return (
    <MindBridgeLayout active="check-in">
      <section className="page-intro" aria-labelledby="checkin-page-title">
        <div className="eyebrow">
          <span /> YOUR DAILY CHECK-IN
        </div>
        <h1 id="checkin-page-title">How are you feeling right now?</h1>
        <p>
          Keep it light with a quick 1–5 rating, or expand the Feelings Explorer &amp; context tags
          whenever you want extra detail.
        </p>
      </section>

      <div className="checkin-page-grid">
        <section className="checkin-card glass-panel" aria-labelledby="checkin-form-title">
          <div className="card-heading-row">
            <div>
              <div className="card-kicker">
                {editingId ? "UPDATING ENTRY" : "A MOMENT TO NOTICE"}
              </div>
              <h2 id="checkin-form-title">
                {editingId ? "Edit your check-in" : "Choose a mood from 1 to 5"}
              </h2>
              <p className="card-subtitle">There are no right or wrong answers.</p>
            </div>
            <div className="heading-art" aria-hidden="true">
              <Heart size={22} />
            </div>
          </div>

          <form className="checkin-form" onSubmit={handleSaveCheckIn}>
            <div className="mood-options" role="group" aria-label="Choose a mood from one to five">
              {MOODS.map((mood) => (
                <button
                  className={`mood-option${selectedMood === mood.value ? " selected" : ""}`}
                  key={mood.value}
                  type="button"
                  aria-pressed={selectedMood === mood.value}
                  onClick={() => {
                    setSelectedMood(mood.value);
                    setStatusMessage("");
                  }}
                >
                  <span className="mood-face" aria-hidden="true">
                    {mood.face}
                  </span>
                  <span>{mood.label}</span>
                  <span className="mood-score">{mood.value} / 5</span>
                </button>
              ))}
            </div>

            <div className="checkin-expanders-bar">
              <button
                type="button"
                className={`chat-chip-btn${showFeelingsFinder ? " active" : ""}`}
                onClick={() => setShowFeelingsFinder((v) => !v)}
              >
                <Sparkles size={13} /> Feelings Explorer{" "}
                {selectedFeelings.length > 0 ? `(${selectedFeelings.length})` : ""}
                {showFeelingsFinder ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
              <button
                type="button"
                className={`chat-chip-btn${showMoreContext ? " active" : ""}`}
                onClick={() => setShowMoreContext((v) => !v)}
              >
                Context tags &amp; duration{" "}
                {selectedTags.length > 0 ? `(${selectedTags.length})` : ""}
                {showMoreContext ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            {showFeelingsFinder && (
              <FeelingsPicker
                selectedWords={selectedFeelings}
                onToggleWord={toggleFeelingWord}
                onStartChatWithFeelings={(words) => {
                  const starter = `Right now I'm noticing these feelings: ${words.join(", ")}. Help me sort through them gently.`;
                  void navigate({ to: "/chat", search: { starter } });
                }}
              />
            )}

            {showMoreContext && (
              <div className="checkin-context-drawer glass-inset">
                <div className="checkin-tags-block">
                  <span className="field-label">
                    What shaped today? <span>optional tags</span>
                  </span>
                  <div className="tag-chips-row">
                    {TRIGGER_PRESETS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className={`tag-chip${selectedTags.includes(tag) ? " active" : ""}`}
                        aria-pressed={selectedTags.includes(tag)}
                        onClick={() => toggleTag(tag)}
                      >
                        {tag}
                      </button>
                    ))}
                    {selectedTags
                      .filter((tag) => !(TRIGGER_PRESETS as readonly string[]).includes(tag))
                      .map((custom) => (
                        <button
                          key={custom}
                          type="button"
                          className="tag-chip active"
                          onClick={() => toggleTag(custom)}
                        >
                          {custom} ×
                        </button>
                      ))}
                  </div>
                  <div className="custom-tag-row">
                    <Input
                      value={customTagInput}
                      onChange={(e) => setCustomTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCustomTag();
                        }
                      }}
                      placeholder="Custom tag (e.g., Sports)"
                      maxLength={28}
                    />
                    <Button type="button" variant="outline" size="sm" onClick={handleAddCustomTag}>
                      Add tag
                    </Button>
                  </div>
                </div>

                <div className="checkin-field">
                  <label className="field-label" htmlFor="duration-note">
                    <Clock size={15} /> How long has this lasted? <span>optional</span>
                  </label>
                  <Input
                    id="duration-note"
                    value={durationNote}
                    onChange={(e) => setDurationNote(e.target.value)}
                    placeholder="e.g., Just today, 3 days"
                    maxLength={100}
                  />
                  <div className="quick-chip-strip">
                    {DURATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className={`mini-chip${durationNote === preset ? " active" : ""}`}
                        onClick={() => setDurationNote(preset)}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="checkin-sleep-note-row">
              <div className="checkin-field">
                <label className="field-label" htmlFor="sleep-hours">
                  <BedDouble size={15} /> Sleep last night <span>optional</span>
                </label>
                <span className="input-with-suffix">
                  <input
                    id="sleep-hours"
                    type="number"
                    min="0"
                    max="24"
                    step="0.5"
                    inputMode="decimal"
                    placeholder="—"
                    value={sleepHours}
                    onChange={(event) => setSleepHours(event.target.value)}
                  />
                  <span>hours</span>
                </span>
                <div className="quick-chip-strip">
                  {SLEEP_PRESETS.map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      className={`mini-chip${sleepHours === hrs ? " active" : ""}`}
                      onClick={() => setSleepHours(hrs)}
                    >
                      {hrs}h
                    </button>
                  ))}
                </div>
              </div>

              <label className="checkin-field" htmlFor="checkin-notes">
                <span className="field-label">
                  Reflection note <span>optional</span>
                </span>
                <Textarea
                  id="checkin-notes"
                  className="checkin-notes"
                  maxLength={600}
                  placeholder={gentlePrompt}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </label>
            </div>

            <div className="checkin-submit-row">
              <Button type="submit" disabled={!isReady || selectedMood === null}>
                <Check size={16} /> {editingId ? "Update check-in" : "Save this check-in"}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={resetForm}>
                  <X size={15} /> Cancel edit
                </Button>
              )}
              <span className="checkin-feedback" aria-live="polite">
                {!isReady
                  ? "Opening your space…"
                  : statusMessage || "You can skip anything optional."}
              </span>
            </div>
          </form>

          {lastSavedEntry && (
            <div className="post-checkin-actions glass-inset" role="status">
              <span>
                <Sparkles size={15} /> Saved {lastSavedEntry.mood}/5 check-in. Want to do one gentle
                next step?
              </span>
              <div className="post-checkin-links">
                <button
                  type="button"
                  className="mini-action-link"
                  onClick={() => {
                    const starter = lastSavedEntry.note
                      ? `I just logged a ${lastSavedEntry.mood}/5 check-in: "${lastSavedEntry.note}". Help me reflect on this.`
                      : `I just logged a ${lastSavedEntry.mood}/5 mood check-in today. Can we talk through how today feels?`;
                    void navigate({ to: "/chat", search: { starter } });
                  }}
                >
                  <MessageCircleHeart size={14} /> Reflect in chat
                </button>
                <Link to="/pause" className="mini-action-link">
                  <Wind size={14} /> Take a 60s pause
                </Link>
              </div>
            </div>
          )}
        </section>

        <div className="checkin-history-column">
          <section className="history-card glass-panel" aria-labelledby="history-title">
            <div className="history-heading">
              <div>
                <div className="card-kicker">YOUR TRENDS &amp; OBSERVATIONS</div>
                <h2 id="history-title">Context over time.</h2>
              </div>
              <div className="history-heading-actions">
                <span className="local-only-badge">
                  <LockKeyhole size={13} />{" "}
                  {demoMode ? "Sample preview" : authUser ? "Account synced" : "Browser only"}
                </span>
                <PdfExportDialog triggerLabel="Export PDF" />
              </div>
            </div>

            {checkIns.length > 0 && (
              <div
                className="history-filter-row"
                role="group"
                aria-label="Filter check-in timeframe"
              >
                {(
                  [
                    { id: "7d", label: "7 days" },
                    { id: "30d", label: "30 days" },
                    { id: "all", label: "All" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`mini-chip${rangeFilter === item.id ? " active" : ""}`}
                    onClick={() => setRangeFilter(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}

            {visibleEntries.length === 0 ? (
              <div className="history-empty">
                <div className="history-empty-icon">
                  <Heart size={19} />
                </div>
                <div>
                  <p>
                    {checkIns.length === 0
                      ? "Your check-ins will appear here after you save one."
                      : "No check-ins in this timeframe yet. Switch to All to see earlier entries."}
                  </p>
                  {checkIns.length === 0 && (
                    <button
                      type="button"
                      className="inline-text-btn"
                      onClick={() => toggleDemoMode(true)}
                    >
                      Preview trends &amp; PDF with sample data →
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="trend-summary">
                  <div>
                    <span>Check-ins shown</span>
                    <strong>{visibleEntries.length}</strong>
                  </div>
                  <div>
                    <span>Mood average</span>
                    <strong>
                      {patterns.averageMood?.toFixed(1)} <small>/ 5</small>
                    </strong>
                  </div>
                  <div>
                    <span>Sleep average</span>
                    <strong>
                      {patterns.averageSleep !== null
                        ? `${patterns.averageSleep.toFixed(1)}h`
                        : "—"}
                    </strong>
                  </div>
                </div>

                <MoodMosaic checkIns={checkIns} />

                {isReady && chartData.length >= 2 && (
                  <div className="recharts-box" aria-label="Mood and sleep trend chart">
                    <ResponsiveContainer width="100%" height={180}>
                      <ComposedChart
                        data={chartData}
                        margin={{ top: 10, right: 8, left: -24, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--mb-primary)" stopOpacity={0.34} />
                            <stop offset="95%" stopColor="var(--mb-primary)" stopOpacity={0.04} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="color-mix(in oklab, var(--mb-primary), transparent 84%)"
                        />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--mb-muted)" }} />
                        <YAxis
                          domain={[1, 5]}
                          ticks={[1, 2, 3, 4, 5]}
                          tick={{ fontSize: 10, fill: "var(--mb-muted)" }}
                        />
                        <YAxis yAxisId="sleep" orientation="right" domain={[0, 12]} hide />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 12,
                            border: "1px solid var(--mb-glass-border)",
                            background: "var(--card)",
                            color: "var(--mb-ink)",
                            fontSize: 12,
                          }}
                        />
                        <Bar
                          yAxisId="sleep"
                          dataKey="sleep"
                          name="Sleep (hrs)"
                          fill="color-mix(in oklab, var(--mb-lilac), transparent 35%)"
                          radius={[6, 6, 0, 0]}
                          barSize={14}
                        />
                        <Area
                          type="monotone"
                          dataKey="mood"
                          name="Mood (1-5)"
                          stroke="var(--mb-primary)"
                          strokeWidth={2.4}
                          fill="url(#moodGradient)"
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                    <div className="chart-legend-note">
                      <span>Teal line: Mood (1–5)</span>
                      <span>Mist bars: Sleep hours</span>
                    </div>
                  </div>
                )}

                <div className={`pattern-insight-box level-${patterns.supportLevel} glass-inset`}>
                  <div className="pattern-insight-top">
                    <span className={`level-pill level-${patterns.supportLevel}`}>
                      {patterns.supportLevel === "red"
                        ? "Safety priority"
                        : patterns.supportLevel === "yellow"
                          ? "Heavy stretch noticed"
                          : "Observational summary"}
                    </span>
                    <small>Non-diagnostic</small>
                  </div>
                  <ul>
                    {patterns.observations.map((obs) => (
                      <li key={obs}>{obs}</li>
                    ))}
                  </ul>
                </div>

                {(patterns.supportLevel !== "green" || noteSafety.level !== "green") && (
                  <CrisisCard
                    assessment={
                      noteSafety.crisisDetected
                        ? noteSafety
                        : {
                            level: patterns.supportLevel,
                            crisisDetected: patterns.supportLevel === "red",
                            matchedSignals: [],
                            headline: "Would reaching out help right now?",
                            guidance:
                              "Several low check-ins or heavy notes showed up recently. Sharing this pattern with a trusted adult, counsellor, or helpline is always okay.",
                            nextSteps: [
                              "Download the PDF summary to bring to a counsellor or doctor",
                              "Try a small grounding pause or talk it out in Reflect chat",
                            ],
                          }
                    }
                    compact
                  />
                )}

                <div className="entry-list" aria-label="Saved check-ins">
                  {visibleEntries.map((entry) => {
                    const mood = MOODS.find((item) => item.value === entry.mood);
                    return (
                      <article className="entry-row" key={entry.id}>
                        <div className="entry-mood-face" aria-hidden="true">
                          {mood?.face ?? "•"}
                        </div>
                        <div className="entry-copy">
                          <div className="entry-title-row">
                            <strong>
                              {mood?.label ?? "Check-in"} ({entry.mood}/5)
                            </strong>
                            <div className="entry-row-meta">
                              <time dateTime={entry.createdAt}>
                                {new Date(entry.createdAt).toLocaleDateString(undefined, {
                                  weekday: "short",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </time>
                              {!demoMode && (
                                <div className="entry-row-actions">
                                  <button
                                    type="button"
                                    aria-label="Edit check-in"
                                    onClick={() => startEdit(entry)}
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Delete check-in"
                                    onClick={() => void deleteCheckIn(entry.id)}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="entry-details">
                            {entry.sleepHours !== null && (
                              <span>
                                <BedDouble size={13} /> {entry.sleepHours}h sleep
                              </span>
                            )}
                            {entry.durationNote && (
                              <span>
                                <Clock size={12} /> {entry.durationNote}
                              </span>
                            )}
                            {entry.triggerTags?.map((tag) => (
                              <span key={tag} className="entry-tag-badge">
                                {tag}
                              </span>
                            ))}
                            {entry.note && <p>{entry.note}</p>}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          <section className="privacy-card glass-inset">
            <div className="privacy-copy">
              <LockKeyhole size={16} />
              <span>
                {authUser
                  ? "Synced under your protected per-account storage. Panic Wipe below still clears local browser guest caches."
                  : "Saved only in this browser—not synced. Anyone with access to this browser may be able to see it."}
              </span>
            </div>
            <AlertDialog open={isWipeOpen} onOpenChange={setIsWipeOpen}>
              <AlertDialogTrigger asChild>
                <Button className="wipe-trigger" variant="outline" type="button">
                  <Trash2 size={15} /> Panic Wipe
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="wipe-dialog">
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear MindBridge data from this browser?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently removes MindBridge check-ins and other guest data saved in this
                    browser. It does not delete any account data.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep my data</AlertDialogCancel>
                  <AlertDialogAction className="wipe-confirm" onClick={handlePanicWipe}>
                    Clear browser data
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </section>
        </div>
      </div>
    </MindBridgeLayout>
  );
}
