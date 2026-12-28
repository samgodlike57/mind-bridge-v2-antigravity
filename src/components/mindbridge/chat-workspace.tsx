import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Brain,
  Check,
  Download,
  Edit3,
  Heart,
  History,
  LifeBuoy,
  Loader2,
  LockKeyhole,
  MessageCircleHeart,
  Mic,
  MicOff,
  Plus,
  Send,
  Sparkles,
  Square,
  Stethoscope,
  Trash2,
  Wind,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { MessageResponse } from "@/components/ai-elements/message";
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
import type { ChatThread, CompanionLanguage } from "@/lib/guest-data";
import { assessTextSafety } from "@/lib/triage";
import { useVoiceDictation } from "@/lib/use-voice-dictation";
import { CrisisCard } from "./crisis-card";
import { GuardianGate } from "./guardian-gate";
import { MedicalHistoryPanel } from "./medical-history-panel";
import { useMindBridge } from "./mindbridge-provider";

const STARTER_PROMPTS: Record<CompanionLanguage, readonly string[]> = {
  en: [
    "My head feels noisy and I don't know where to start",
    "I didn't sleep well and everything feels heavier today",
    "Studies / exams have been stressing me out lately",
    "I had a tough experience recently and haven't felt like myself",
  ],
  hinglish: [
    "Aaj dimag bahut noisy lag raha hai, samajh nahi aa raha kya karun",
    "Raat ko neend theek se nahi aayi aur sab heavy lag raha hai",
    "Exams aur padhai ka pressure kaafi badh gaya hai",
    "Kuch dino se focus aur mood dono off chal rahe hain",
  ],
};

interface ChatWorkspaceProps {
  threadId?: string;
  initialStarter?: string;
  initialView?: "chat" | "medical-history";
}

export function ChatWorkspace({ threadId, initialStarter, initialView }: ChatWorkspaceProps) {
  const navigate = useNavigate();
  const {
    isReady,
    demoMode,
    threads,
    memoryFacts,
    preferences,
    consentSatisfied,
    chatStream,
    medicalHistory,
    isRefreshingMedicalHistory,
    refreshMedicalHistory,
    createThread,
    updateThreadMeta,
    sendMessageToThread,
    stopChatStream,
    dismissSuggestedFact,
    deleteThread,
    addMemoryFact,
    updateMemoryFact,
    deleteMemoryFact,
  } = useMindBridge();

  const activeThread: ChatThread | null = useMemo(() => {
    if (!threadId) return threads[0] ?? null;
    return threads.find((t) => t.id === threadId) ?? null;
  }, [threadId, threads]);

  const [workspaceView, setWorkspaceView] = useState<"chat" | "medical-history">(
    initialView ?? "chat",
  );
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [isMemoryOpen, setIsMemoryOpen] = useState(false);
  const [newFactInput, setNewFactInput] = useState("");
  const [editingFactId, setEditingFactId] = useState<string | null>(null);
  const [editingFactText, setEditingFactText] = useState("");
  const [isRenamingTitle, setIsRenamingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [savedFactBanner, setSavedFactBanner] = useState("");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const autoSentStarterRef = useRef<string | null>(null);

  const activeLanguage: CompanionLanguage = activeThread?.language ?? preferences.language;
  const includeMoodContext = activeThread?.includeMoodContext ?? true;

  useEffect(() => {
    if (initialView) {
      setWorkspaceView(initialView);
    }
  }, [initialView]);

  const {
    isListening,
    isTranscribing,
    recordingSeconds,
    voiceLevel,
    voiceError,
    voiceNotice,
    toggleListening,
    stopListening,
  } = useVoiceDictation(draft, setDraft, activeLanguage);

  const isStreamingThisThread = Boolean(
    chatStream?.isStreaming && (!activeThread || chatStream.threadId === activeThread.id),
  );
  const streamForThread =
    chatStream && activeThread && chatStream.threadId === activeThread.id ? chatStream : null;

  const latestSafety = useMemo(() => {
    if (streamForThread?.safety && streamForThread.safety.level !== "green") {
      return streamForThread.safety;
    }
    if (!activeThread) return null;
    const lastUser = [...activeThread.messages].reverse().find((m) => m.role === "user");
    return lastUser ? assessTextSafety(lastUser.content, activeLanguage) : null;
  }, [streamForThread, activeThread, activeLanguage]);

  const activeThreadTitle = activeThread?.title ?? "";
  useEffect(() => {
    if (activeThreadTitle) {
      setTitleInput(activeThreadTitle);
    }
  }, [activeThreadTitle]);

  useEffect(() => {
    if (workspaceView !== "chat") return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeThread?.messages.length, workspaceView]);

  useEffect(() => {
    if (workspaceView !== "chat" || !streamForThread?.content) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "auto", block: "end" });
  }, [streamForThread?.content, workspaceView]);

  const handleSend = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || chatStream?.isStreaming) return;
      stopListening();
      setSavedFactBanner("");
      setDraft("");
      setWorkspaceView("chat");
      setMobileHistoryOpen(false);
      const createdOrUsed = await sendMessageToThread(activeThread?.id ?? null, trimmed);
      if (createdOrUsed && createdOrUsed.id !== threadId) {
        await navigate({ to: "/chat/$threadId", params: { threadId: createdOrUsed.id } });
      }
    },
    [
      activeThread?.id,
      chatStream?.isStreaming,
      navigate,
      sendMessageToThread,
      stopListening,
      threadId,
    ],
  );

  useEffect(() => {
    if (
      isReady &&
      consentSatisfied &&
      initialStarter &&
      autoSentStarterRef.current !== initialStarter &&
      !chatStream?.isStreaming
    ) {
      autoSentStarterRef.current = initialStarter;
      void handleSend(initialStarter);
    }
  }, [isReady, consentSatisfied, initialStarter, chatStream?.isStreaming, handleSend]);

  async function handleNewThread() {
    setWorkspaceView("chat");
    setMobileHistoryOpen(false);
    const fresh = await createThread({
      title: "A new conversation",
      language: preferences.language,
      includeMoodContext: true,
    });
    await navigate({ to: "/chat/$threadId", params: { threadId: fresh.id } });
  }

  async function handleDeleteThread(id: string) {
    await deleteThread(id);
    if (activeThread?.id === id) {
      const remaining = threads.filter((t) => t.id !== id);
      if (remaining[0]) {
        await navigate({ to: "/chat/$threadId", params: { threadId: remaining[0].id } });
      } else {
        await navigate({ to: "/chat" });
      }
    }
  }

  function handleExportMarkdown() {
    if (!activeThread) return;
    const lines = [
      `# ${activeThread.title}`,
      `_MindBridge non-diagnostic reflection export (${new Date(activeThread.updatedAt).toLocaleString()})_`,
      "",
      ...activeThread.messages.map(
        (m) => `**${m.role === "user" ? "You" : "MindBridge"}:**\n${m.content}`,
      ),
    ].join("\n\n");
    const blob = new Blob([lines], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mindbridge-chat-${activeThread.id.slice(0, 8)}.md`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleSubmitForm(event: FormEvent) {
    event.preventDefault();
    await handleSend(draft);
  }

  if (isReady && !consentSatisfied && !demoMode) {
    return (
      <>
        <section className="page-intro" aria-labelledby="chat-page-title">
          <div className="eyebrow">
            <span /> CONVERSATIONAL COMPANION
          </div>
          <h1 id="chat-page-title">A calm space to talk things out.</h1>
          <p>English or casual Hinglish—non-diagnostic reflection at your own pace.</p>
        </section>
        <GuardianGate featureName="starting a private reflection chat" />
      </>
    );
  }

  const displayedMessages = activeThread?.messages ?? [];
  const missingRequestedThread = Boolean(
    threadId && isReady && !activeThread && threads.length > 0,
  );
  const suggestedFact = streamForThread?.suggestedFact ?? null;

  return (
    <div className="chatbot-workspace-shell">
      <div className="chatbot-mobile-bar glass-panel" role="toolbar" aria-label="Chat controls">
        <Button type="button" size="sm" onClick={handleNewThread} disabled={!isReady}>
          <Plus size={14} /> New chat
        </Button>
        <button
          type="button"
          className={`chat-chip-btn${workspaceView === "medical-history" ? " active" : ""}`}
          onClick={() => {
            setWorkspaceView((v) => (v === "medical-history" ? "chat" : "medical-history"));
            setMobileHistoryOpen(false);
          }}
        >
          <Stethoscope size={13} /> Medical History
          {medicalHistory.symptoms.length > 0 ? ` (${medicalHistory.symptoms.length})` : ""}
        </button>
        <button
          type="button"
          className={`chat-chip-btn${mobileHistoryOpen ? " active" : ""}`}
          onClick={() => setMobileHistoryOpen((v) => !v)}
        >
          <History size={13} /> History ({threads.length})
        </button>
      </div>

      {mobileHistoryOpen && (
        <div className="chatbot-mobile-history-drawer glass-panel" aria-label="Chat history drawer">
          <div className="chatbot-mobile-drawer-head">
            <span className="card-kicker">CHAT HISTORY ({threads.length})</span>
            <button
              type="button"
              className="chat-icon-btn"
              aria-label="Close chat history"
              onClick={() => setMobileHistoryOpen(false)}
            >
              <X size={14} />
            </button>
          </div>
          {threads.length === 0 ? (
            <p className="medical-muted-note">No saved chats yet. Send a message to begin.</p>
          ) : (
            <div className="chat-thread-list">
              {threads.map((thread) => {
                const isSelected = activeThread?.id === thread.id && workspaceView === "chat";
                return (
                  <div key={thread.id} className={`chat-thread-item${isSelected ? " active" : ""}`}>
                    <Link
                      to="/chat/$threadId"
                      params={{ threadId: thread.id }}
                      className="chat-thread-link"
                      onClick={() => {
                        setWorkspaceView("chat");
                        setMobileHistoryOpen(false);
                      }}
                    >
                      <strong>{thread.title}</strong>
                      <span>
                        {thread.messages.length} msg{thread.messages.length === 1 ? "" : "s"} ·{" "}
                        {new Date(thread.updatedAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="chat-workspace-grid chatbot-shell-grid">
        <aside className="chat-thread-rail glass-panel" aria-label="Chat sidebar">
          <div className="chat-rail-create-box">
            <Button
              type="button"
              className="chat-rail-create-btn"
              onClick={handleNewThread}
              disabled={!isReady}
            >
              <Plus size={16} /> New chat
            </Button>
          </div>

          <button
            type="button"
            className={`chat-rail-medical-btn glass-inset${workspaceView === "medical-history" ? " active" : ""}`}
            onClick={() => setWorkspaceView("medical-history")}
          >
            <span className="chat-rail-medical-badge">
              <Stethoscope size={16} />
            </span>
            <span className="chat-rail-medical-text">
              <strong>Medical History</strong>
              <span>
                {isRefreshingMedicalHistory
                  ? "Updating clinical summary…"
                  : medicalHistory.symptoms.length > 0
                    ? `${medicalHistory.symptoms.length} symptoms · Auto-updated`
                    : "Auto-extracted intake report"}
              </span>
            </span>
          </button>

          <div className="chat-rail-history-section">
            <div className="chat-rail-history-head">
              <span className="card-kicker">CHAT HISTORY</span>
              <span>{threads.length} saved</span>
            </div>

            <div className="chat-thread-list">
              {threads.length === 0 ? (
                <div className="chat-thread-empty glass-inset">
                  <MessageCircleHeart size={18} />
                  <p>Start a chat below to build your saved history.</p>
                </div>
              ) : (
                threads.map((thread) => {
                  const isSelected = activeThread?.id === thread.id && workspaceView === "chat";
                  return (
                    <div
                      key={thread.id}
                      className={`chat-thread-item${isSelected ? " active" : ""}`}
                    >
                      <Link
                        to="/chat/$threadId"
                        params={{ threadId: thread.id }}
                        className="chat-thread-link"
                        onClick={() => setWorkspaceView("chat")}
                      >
                        <strong>{thread.title}</strong>
                        <span>
                          {thread.messages.length} msg{thread.messages.length === 1 ? "" : "s"} ·{" "}
                          {thread.language === "hinglish" ? "Hinglish" : "English"} ·{" "}
                          {new Date(thread.updatedAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </Link>
                      {!demoMode && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <button
                              type="button"
                              className="chat-thread-delete"
                              aria-label={`Delete conversation ${thread.title}`}
                            >
                              <Trash2 size={13} />
                            </button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="wipe-dialog">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This permanently deletes &ldquo;{thread.title}&rdquo; and
                                recalculates your Medical History from remaining chats.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Keep thread</AlertDialogCancel>
                              <AlertDialogAction
                                className="wipe-confirm"
                                onClick={() => handleDeleteThread(thread.id)}
                              >
                                Delete thread
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="chat-rail-memory-summary glass-inset">
            <div className="chat-rail-memory-top">
              <span>
                <Brain size={14} /> Editable memory ({memoryFacts.length})
              </span>
              <button type="button" onClick={() => setIsMemoryOpen((v) => !v)}>
                {isMemoryOpen ? "Hide" : "Manage"}
              </button>
            </div>
            <p>Add or edit personal reminders anytime.</p>
          </div>
        </aside>

        <section
          className="chat-main-panel chatbot-stage-panel glass-panel"
          aria-label={
            workspaceView === "medical-history" ? "Medical History Report" : "Active conversation"
          }
        >
          {workspaceView === "medical-history" ? (
            <MedicalHistoryPanel
              report={medicalHistory}
              displayAlias={preferences.displayAlias}
              isDemoData={demoMode}
              isRefreshing={isRefreshingMedicalHistory}
              onRefresh={() => refreshMedicalHistory(true)}
              onBackToChat={() => setWorkspaceView("chat")}
              onStartNewChat={handleNewThread}
            />
          ) : (
            <>
              <div className="chat-toolbar">
                <div className="chat-toolbar-title">
                  {activeThread && isRenamingTitle ? (
                    <form
                      className="chat-rename-form"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await updateThreadMeta(activeThread.id, { title: titleInput });
                        setIsRenamingTitle(false);
                      }}
                    >
                      <Input
                        value={titleInput}
                        onChange={(e) => setTitleInput(e.target.value)}
                        maxLength={120}
                        aria-label="Conversation title"
                      />
                      <Button type="submit" size="sm">
                        Save
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setIsRenamingTitle(false)}
                      >
                        Cancel
                      </Button>
                    </form>
                  ) : (
                    <div className="chat-title-display">
                      <h2>{activeThread ? activeThread.title : "New reflection chat"}</h2>
                      {activeThread && !demoMode && (
                        <button
                          type="button"
                          className="chat-icon-btn"
                          aria-label="Rename conversation"
                          onClick={() => {
                            setTitleInput(activeThread.title);
                            setIsRenamingTitle(true);
                          }}
                        >
                          <Edit3 size={14} />
                        </button>
                      )}
                    </div>
                  )}
                  <div className="chat-meta-subline">
                    <span>
                      <LockKeyhole size={12} />{" "}
                      {streamForThread?.source === "gateway"
                        ? "Therapist-friend AI · Live"
                        : "Grounded Therapist Companion"}
                    </span>
                    <button
                      type="button"
                      className="chat-inline-med-link"
                      onClick={() => setWorkspaceView("medical-history")}
                    >
                      <Stethoscope size={12} /> Medical History updates automatically
                    </button>
                  </div>
                </div>

                <div className="chat-toolbar-controls">
                  <div className="lang-switch" role="group" aria-label="Response language">
                    <button
                      type="button"
                      className={activeLanguage === "en" ? "active" : ""}
                      onClick={() => {
                        if (activeThread && !demoMode) {
                          void updateThreadMeta(activeThread.id, { language: "en" });
                        }
                      }}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      className={activeLanguage === "hinglish" ? "active" : ""}
                      onClick={() => {
                        if (activeThread && !demoMode) {
                          void updateThreadMeta(activeThread.id, { language: "hinglish" });
                        }
                      }}
                    >
                      Hinglish
                    </button>
                  </div>

                  {activeThread && !demoMode && (
                    <button
                      type="button"
                      className={`chat-chip-btn${includeMoodContext ? " active" : ""}`}
                      aria-pressed={includeMoodContext}
                      onClick={() =>
                        void updateThreadMeta(activeThread.id, {
                          includeMoodContext: !includeMoodContext,
                        })
                      }
                      title="Share recent mood check-ins as context"
                    >
                      <Heart size={13} /> Mood: {includeMoodContext ? "On" : "Off"}
                    </button>
                  )}

                  <button
                    type="button"
                    className={`chat-chip-btn${isMemoryOpen ? " active" : ""}`}
                    onClick={() => setIsMemoryOpen((v) => !v)}
                  >
                    <Brain size={13} /> Memory ({memoryFacts.length})
                  </button>

                  {activeThread && activeThread.messages.length > 0 && (
                    <button
                      type="button"
                      className="chat-chip-btn"
                      onClick={handleExportMarkdown}
                      title="Download conversation as Markdown"
                    >
                      <Download size={13} /> Export
                    </button>
                  )}
                </div>
              </div>

              {missingRequestedThread && (
                <div className="chat-notice-banner glass-inset" role="status">
                  <span>
                    We couldn&apos;t find that conversation ID in this browser. Pick a chat from
                    Chat History or start a new one.
                  </span>
                </div>
              )}

              {isMemoryOpen && (
                <section
                  className="memory-drawer glass-inset"
                  aria-label="Editable conversation memory"
                >
                  <div className="memory-drawer-header">
                    <div>
                      <strong>What MindBridge remembers for you</strong>
                      <p>
                        Only items listed here are included in conversation context. Edit or remove
                        anything anytime.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="chat-icon-btn"
                      aria-label="Close memory panel"
                      onClick={() => setIsMemoryOpen(false)}
                    >
                      <X size={15} />
                    </button>
                  </div>

                  {!demoMode && (
                    <form
                      className="memory-add-form"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newFactInput.trim()) return;
                        await addMemoryFact(newFactInput);
                        setNewFactInput("");
                      }}
                    >
                      <Input
                        value={newFactInput}
                        onChange={(e) => setNewFactInput(e.target.value)}
                        placeholder="Add a helpful note (e.g., Prefer short practical advice when anxious)"
                        maxLength={500}
                      />
                      <Button type="submit" size="sm">
                        <Plus size={14} /> Add note
                      </Button>
                    </form>
                  )}

                  {memoryFacts.length === 0 ? (
                    <p className="memory-empty">No saved context notes yet.</p>
                  ) : (
                    <ul className="memory-list">
                      {memoryFacts.map((fact) => (
                        <li key={fact.id} className="memory-item">
                          {editingFactId === fact.id ? (
                            <form
                              className="memory-edit-row"
                              onSubmit={async (e) => {
                                e.preventDefault();
                                await updateMemoryFact(fact.id, editingFactText);
                                setEditingFactId(null);
                              }}
                            >
                              <Input
                                value={editingFactText}
                                onChange={(e) => setEditingFactText(e.target.value)}
                                maxLength={500}
                              />
                              <Button type="submit" size="sm">
                                Save
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingFactId(null)}
                              >
                                Cancel
                              </Button>
                            </form>
                          ) : (
                            <>
                              <span>{fact.fact}</span>
                              {!demoMode && (
                                <div className="memory-item-actions">
                                  <button
                                    type="button"
                                    aria-label="Edit note"
                                    onClick={() => {
                                      setEditingFactId(fact.id);
                                      setEditingFactText(fact.fact);
                                    }}
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Delete note"
                                    onClick={() => void deleteMemoryFact(fact.id)}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              <div
                className="chat-messages-scroll chatbot-stream-scroll"
                role="log"
                aria-live="polite"
              >
                {displayedMessages.length === 0 && !isStreamingThisThread ? (
                  <div className="chat-empty-state">
                    <div className="chat-empty-icon">
                      <Sparkles size={22} />
                    </div>
                    <h3>What&apos;s on your mind today?</h3>
                    <p>
                      Talk openly in English or Hinglish. MindBridge responds like a calm friend
                      &amp; therapist—and automatically updates your Medical History as you talk.
                    </p>
                    <div className="chat-starters-grid">
                      {STARTER_PROMPTS[activeLanguage].map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          className="chat-starter-chip glass-inset"
                          onClick={() => void handleSend(prompt)}
                        >
                          {prompt} <ArrowRight size={13} />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="chat-messages-stack">
                    {displayedMessages.map((msg) => (
                      <article
                        key={msg.id}
                        className={`chat-bubble-row ${msg.role === "user" ? "from-user" : "from-assistant"}`}
                      >
                        <div className="chat-bubble-meta">
                          <span>
                            {msg.role === "assistant" && (
                              <span className="chatbot-avatar-badge" aria-hidden="true">
                                M
                              </span>
                            )}
                            {msg.role === "user" ? "You" : "MindBridge"}
                          </span>
                          <time dateTime={msg.createdAt}>
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </time>
                        </div>
                        <div className="chat-bubble-body">
                          {msg.role === "assistant" ? (
                            <MessageResponse>{msg.content}</MessageResponse>
                          ) : (
                            <p>{msg.content}</p>
                          )}
                        </div>
                      </article>
                    ))}

                    {isStreamingThisThread && (
                      <article className="chat-bubble-row from-assistant">
                        <div className="chat-bubble-meta">
                          <span>
                            <span className="chatbot-avatar-badge" aria-hidden="true">
                              M
                            </span>
                            MindBridge
                          </span>
                          <span>Replying…</span>
                        </div>
                        <div className="chat-bubble-body">
                          {streamForThread?.content ? (
                            <MessageResponse isAnimating>{streamForThread.content}</MessageResponse>
                          ) : (
                            <p className="chat-typing-dots">Thinking through what you shared…</p>
                          )}
                        </div>
                      </article>
                    )}

                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {latestSafety && latestSafety.level !== "green" && (
                <CrisisCard assessment={latestSafety} compact={latestSafety.level === "yellow"} />
              )}

              {suggestedFact && !demoMode && !isStreamingThisThread && (
                <div className="memory-suggestion-bar glass-inset" role="status">
                  <div className="memory-suggestion-copy">
                    <Brain size={15} />
                    <span>
                      Remember for future chats? <strong>&ldquo;{suggestedFact}&rdquo;</strong>
                    </span>
                  </div>
                  <div className="memory-suggestion-actions">
                    <Button
                      type="button"
                      size="sm"
                      onClick={async () => {
                        await addMemoryFact(suggestedFact);
                        setSavedFactBanner("Saved to your editable memory.");
                        dismissSuggestedFact();
                      }}
                    >
                      <Check size={14} /> Save note
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={dismissSuggestedFact}>
                      No thanks
                    </Button>
                  </div>
                </div>
              )}

              {savedFactBanner && (
                <p className="chat-inline-feedback" role="status">
                  {savedFactBanner}
                </p>
              )}

              {streamForThread?.error && (
                <p className="consent-error" role="alert">
                  {streamForThread.error}
                </p>
              )}

              {displayedMessages.length > 0 && !isStreamingThisThread && (
                <div className="chat-quick-next-links">
                  <button
                    type="button"
                    className="chat-inline-med-pill"
                    onClick={() => setWorkspaceView("medical-history")}
                  >
                    <Stethoscope size={13} /> View Medical History ({medicalHistory.symptoms.length}
                    )
                  </button>
                  <Link to="/pause">
                    <Wind size={13} /> 60s grounding pause
                  </Link>
                  <Link to="/check-in">
                    <Heart size={13} /> Log check-in
                  </Link>
                  <Link to="/support">
                    <LifeBuoy size={13} /> Support options
                  </Link>
                </div>
              )}

              <form className="chat-composer chatbot-dock-composer" onSubmit={handleSubmitForm}>
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend(draft);
                    }
                  }}
                  placeholder={
                    activeLanguage === "hinglish"
                      ? "Apni baat likho (English ya Hinglish mein)… Enter to send"
                      : "Message MindBridge… (Enter to send, Shift+Enter for new line)"
                  }
                  maxLength={4000}
                  disabled={!isReady}
                  className="chat-composer-input"
                  aria-label="Message MindBridge"
                />
                <div className="chat-composer-footer">
                  <span
                    className={`chat-composer-hint${voiceError ? " is-error" : isListening || isTranscribing ? " is-active" : ""}`}
                    aria-live="polite"
                  >
                    {voiceNotice || "Private chatbot · Updates Medical History automatically"}
                  </span>
                  <div className="chat-composer-actions">
                    <button
                      type="button"
                      className={`voice-mic-btn glass-button${isListening ? " listening" : ""}`}
                      onClick={() => void toggleListening()}
                      disabled={!isReady || isStreamingThisThread || isTranscribing}
                      aria-pressed={isListening}
                      aria-label={
                        isTranscribing
                          ? "Converting voice note"
                          : isListening
                            ? "Stop recording and convert voice"
                            : "Speak instead of typing"
                      }
                      title={
                        isListening
                          ? "Tap to stop and convert speech to text"
                          : "Speak in English or Hinglish"
                      }
                    >
                      {isTranscribing ? (
                        <>
                          <Loader2 size={15} className="voice-spin" />
                          <span>Converting…</span>
                        </>
                      ) : isListening ? (
                        <>
                          <span className="voice-wave-bars" aria-hidden="true">
                            <i style={{ transform: `scaleY(${0.35 + voiceLevel * 0.65})` }} />
                            <i style={{ transform: `scaleY(${0.5 + voiceLevel * 0.8})` }} />
                            <i style={{ transform: `scaleY(${0.35 + voiceLevel * 0.65})` }} />
                          </span>
                          <MicOff size={14} />
                          <span>
                            Done
                            {recordingSeconds > 0
                              ? ` · ${Math.floor(recordingSeconds / 60)}:${String(recordingSeconds % 60).padStart(2, "0")}`
                              : ""}
                          </span>
                        </>
                      ) : (
                        <>
                          <Mic size={15} />
                          <span>Speak</span>
                        </>
                      )}
                    </button>
                    {isStreamingThisThread ? (
                      <Button type="button" variant="outline" onClick={stopChatStream}>
                        <Square size={14} /> Stop
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        disabled={!isReady || isTranscribing || draft.trim().length === 0}
                      >
                        <Send size={14} /> Send
                      </Button>
                    )}
                  </div>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
