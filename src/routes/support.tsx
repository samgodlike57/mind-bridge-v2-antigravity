import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Copy,
  Heart,
  LifeBuoy,
  MessageSquareHeart,
  Phone,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { MindBridgeLayout } from "@/components/mindbridge/layout";
import { useMindBridge } from "@/components/mindbridge/mindbridge-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  VERIFIED_INDIA_SUPPORT_CONTACTS,
  type CompanionLanguage,
  type SupportLevel,
} from "@/lib/triage";

type RecipientType = "parent" | "counselor" | "friend" | "helpline";
type TopicType = "overwhelmed" | "low-days" | "sleep-anxious" | "urgent";

const SCRIPT_TEMPLATES: Record<
  CompanionLanguage,
  Record<RecipientType, Record<TopicType, string>>
> = {
  en: {
    parent: {
      overwhelmed:
        "Hey, I've been feeling really overwhelmed lately and it's getting hard to manage alone. Can we sit and talk for 10 minutes today without fixing everything right away?",
      "low-days":
        "I've been feeling unusually low for several days now. I'm sharing this because I could use some support and maybe talk to a doctor or counselor together.",
      "sleep-anxious":
        "My mind has been racing at night and I'm barely sleeping well. Could you help me check in with a doctor or counselor about what's been happening?",
      urgent:
        "I'm not feeling safe with my thoughts right now and I really need you with me. Can you stay nearby and help me call a helpline or doctor?",
    },
    counselor: {
      overwhelmed:
        "Hi, things with school and stress have felt really heavy lately. Could I book a brief check-in with you this week to organize next steps?",
      "low-days":
        "I've noticed my mood staying low over the past week or two, and I put together a few notes. Could we talk privately when you have a free slot?",
      "sleep-anxious":
        "I've been feeling very anxious and having trouble sleeping before classes. I'd appreciate guidance on coping strategies or next support steps.",
      urgent:
        "I'm having a really unsafe day and need immediate adult support right now. Can we talk in a private room or reach a helpline together?",
    },
    friend: {
      overwhelmed:
        "Hey, I'm feeling pretty overloaded today. You don't have to solve it, I just didn't want to sit alone with it—free for a quick chat or walk?",
      "low-days":
        "Things have felt heavy for a few days and I've been pulling back. Just wanted to check in with someone I trust.",
      "sleep-anxious":
        "Been super stressed and not sleeping much lately. Can we hang out or talk about something light for a few minutes?",
      urgent:
        "I'm in a really rough headspace right now and shouldn't be alone. Can you call me or help me tell a trusted adult?",
    },
    helpline: {
      overwhelmed:
        "Hello, I'm calling because things have been feeling very overwhelming and stressful lately, and I'd like someone to talk through what to do next.",
      "low-days":
        "Hi, I've been feeling persistently low for days and losing energy. I'm looking for confidential support and advice on next steps.",
      "sleep-anxious":
        "Hello, I'm dealing with a lot of anxiety and poor sleep lately. Could you talk with me for a few minutes and suggest calming steps or local care?",
      urgent:
        "Hello, I'm feeling unsafe right now and having distressing thoughts about hurting myself. I need immediate support on the line.",
    },
  },
  hinglish: {
    parent: {
      overwhelmed:
        "Mummy/Papa, pichle kuch dinon se mujhe kaafi stress aur heavy feel ho raha hai. Kya hum aaj 10 minute aaram se baat kar sakte hain?",
      "low-days":
        "Mujhe lagatar kuch dinon se kaafi low aur thaka hua feel ho raha hai. Main chahta hoon hum milkar kisi doctor ya counselor se baat karne ka sochen.",
      "sleep-anxious":
        "Raat ko dimag bilkul shant nahi hota aur neend bhi kam aa rahi hai. Kya aap mujhe kisi counselor ya doctor se milwane mein help karoge?",
      urgent:
        "Abhi mere thoughts bilkul safe nahi lag rahe aur mujhe akele nahi rehna hai. Please mere paas raho aur hum helpline ya doctor ko call karein.",
    },
    counselor: {
      overwhelmed:
        "Hello Sir/Ma'am, padhai aur stress ki wajah se kaafi overwhelmed feel ho raha hai. Kya is hafte main aapse 10 minutes privately baat kar sakta hoon?",
      "low-days":
        "Pichle 1-2 weeks se mera mood kaafi down chal raha hai. Maine kuch notes likhe hain—kya hum privately next steps discuss kar sakte hain?",
      "sleep-anxious":
        "Mujhe kaafi anxiety aur neend ki dikkat ho rahi hai. Mujhe thodi guidance chahiye ki isse kaise handle karun.",
      urgent:
        "Aaj mujhe bilkul theek aur safe nahi lag raha hai, mujhe abhi immediate adult help chahiye.",
    },
    friend: {
      overwhelmed:
        "Yaar, aaj dimag bahut heavy lag raha hai. Solution nahi chahiye, bas thodi der baat kar sakte hain kya?",
      "low-days":
        "Kuch dinon se mood kaafi low hai aur kisi se baat karne ka mann nahi kar raha tha, isliye tujhe message kiya.",
      "sleep-anxious":
        "Neend nahi aa rahi aur tension ho rahi hai. 5 minute normal baat karein ya walk chalein?",
      urgent:
        "Yaar abhi bilkul achha feel nahi ho raha aur akele rehna safe nahi lag raha. Please call kar ya kisi trusted adult ko batane mein help kar.",
    },
    helpline: {
      overwhelmed:
        "Hello, mujhe pichle kuch dinon se kaafi stress aur overwhelmed lag raha hai. Mujhe kisi se baat karni hai jo samajh sake.",
      "low-days":
        "Namaste, mera mood kaafi dinon se bahut low chal raha hai. Mujhe confidential guidance chahiye ki aage kya step lun.",
      "sleep-anxious":
        "Hello, mujhe bahut anxiety ho rahi hai aur raat ko neend nahi aa rahi. Kya aap thodi der baat karke suggest kar sakte hain?",
      urgent:
        "Hello, mujhe abhi khud ko hurt karne ke thoughts aa rahe hain aur immediate support chahiye.",
    },
  },
};

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Get support — MindBridge" },
      {
        name: "description",
        content:
          "Verified mental health support contacts in India, Green/Yellow/Red self-check guidance, reach-out scripts, and a browser-local safety plan.",
      },
      { property: "og:title", content: "Get support — MindBridge" },
      {
        property: "og:description",
        content:
          "You do not have to figure things out alone. Reach-out tools and Indian helplines.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SupportPage,
});

function SupportPage() {
  const { safetyPlan, saveSafetyPlan, preferences } = useMindBridge();

  const [triageState, setTriageState] = useState<SupportLevel>("yellow");
  const [contactFilter, setContactFilter] = useState<"all" | "youth" | "emergency">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [recipient, setRecipient] = useState<RecipientType>("parent");
  const [topic, setTopic] = useState<TopicType>("overwhelmed");
  const [scriptLang, setScriptLang] = useState<CompanionLanguage>(preferences.language);
  const [customScript, setCustomScript] = useState<string | null>(null);
  const [copiedScript, setCopiedScript] = useState(false);

  const [personName, setPersonName] = useState("");
  const [personRelation, setPersonRelation] = useState("");
  const [personContact, setPersonContact] = useState("");
  const [newCalmingStep, setNewCalmingStep] = useState("");

  const filteredContacts = useMemo(() => {
    if (contactFilter === "all") return VERIFIED_INDIA_SUPPORT_CONTACTS;
    if (contactFilter === "youth") {
      return VERIFIED_INDIA_SUPPORT_CONTACTS.filter(
        (c) => c.audience === "youth" || c.audience === "all",
      );
    }
    return VERIFIED_INDIA_SUPPORT_CONTACTS.filter(
      (c) => c.audience === "emergency" || c.id === "tele-manas",
    );
  }, [contactFilter]);

  const activeScript = customScript ?? SCRIPT_TEMPLATES[scriptLang][recipient][topic];

  function copyNumber(id: string, text: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    });
  }

  function handleAddTrustedPerson(e: FormEvent) {
    e.preventDefault();
    if (!personName.trim()) return;
    saveSafetyPlan({
      ...safetyPlan,
      trustedPeople: [
        ...safetyPlan.trustedPeople,
        {
          id: crypto.randomUUID(),
          name: personName.trim().slice(0, 40),
          relation: personRelation.trim().slice(0, 30) || "Trusted person",
          contact: personContact.trim().slice(0, 40),
        },
      ],
    });
    setPersonName("");
    setPersonRelation("");
    setPersonContact("");
  }

  function handleAddCalmingStep(e: FormEvent) {
    e.preventDefault();
    if (!newCalmingStep.trim()) return;
    saveSafetyPlan({
      ...safetyPlan,
      calmingSteps: [...safetyPlan.calmingSteps, newCalmingStep.trim().slice(0, 140)],
    });
    setNewCalmingStep("");
  }

  return (
    <MindBridgeLayout active="support">
      <section className="page-intro" aria-labelledby="support-page-title">
        <div className="eyebrow">
          <span /> ALWAYS ACCESSIBLE · NO SIGN-IN NEEDED
        </div>
        <h1 id="support-page-title">You don’t have to figure it out alone.</h1>
        <p>
          Verified Indian support lines, a Green/Yellow/Red self-check, ready-to-copy starter
          messages, and a private comfort plan stored only in this browser.
        </p>
      </section>

      <section className="support-page-callout glass-panel" aria-labelledby="urgent-support-title">
        <div className="support-heading">
          <div className="support-icon">
            <ShieldAlert size={19} />
          </div>
          <span className="support-label">IF YOU NEED HELP RIGHT NOW</span>
        </div>
        <h2 id="urgent-support-title">Your safety comes first.</h2>
        <p>
          If you or someone nearby may be in immediate danger, call <strong>112</strong> or tell a
          trusted adult nearby now. MindBridge does not automatically contact caregivers or
          emergency services—reaching out directly is always your choice.
        </p>
        <div className="trusted-person-row">
          <div className="trusted-person-icon">
            <Heart size={16} />
          </div>
          <span>You deserve support, whether or not you have the perfect words.</span>
        </div>
      </section>

      <section className="support-triage-panel glass-panel" aria-labelledby="self-triage-title">
        <div className="card-kicker">NON-DIAGNOSTIC SELF-CHECK</div>
        <h2 id="self-triage-title">How heavy does today feel?</h2>
        <div className="triage-pills-row" role="group" aria-label="Select how today feels">
          <button
            type="button"
            className={`triage-pill green${triageState === "green" ? " active" : ""}`}
            onClick={() => setTriageState("green")}
          >
            <strong>Green · Steady</strong>
            <span>Everyday stress or want to reflect calmly</span>
          </button>
          <button
            type="button"
            className={`triage-pill yellow${triageState === "yellow" ? " active" : ""}`}
            onClick={() => setTriageState("yellow")}
          >
            <strong>Yellow · Heavy stretch</strong>
            <span>Overwhelmed, low for days, or poor sleep</span>
          </button>
          <button
            type="button"
            className={`triage-pill red${triageState === "red" ? " active" : ""}`}
            onClick={() => setTriageState("red")}
          >
            <strong>Red · Unsafe right now</strong>
            <span>Thoughts of self-harm or immediate distress</span>
          </button>
        </div>

        <div className={`triage-guidance-box level-${triageState} glass-inset`}>
          {triageState === "green" && (
            <>
              <strong>Recommended next steps (Green)</strong>
              <p>
                Keep tracking your daily check-in, use Small Pause between busy tasks, or chat
                through whatever is on your mind.
              </p>
              <div className="triage-action-links">
                <Link to="/check-in">
                  Log a check-in <ArrowRight size={14} />
                </Link>
                <Link to="/chat">
                  Open Reflect chat <ArrowRight size={14} />
                </Link>
              </div>
            </>
          )}
          {triageState === "yellow" && (
            <>
              <strong>Recommended next steps (Yellow)</strong>
              <p>
                Slow down with a 4–6 breathing or visual pause, copy a starter message below to tell
                someone you trust, and consider exporting a PDF summary for a counselor or doctor.
              </p>
              <div className="triage-action-links">
                <Link to="/pause">
                  Try Small pause <ArrowRight size={14} />
                </Link>
                <Link to="/check-in">
                  Export PDF for doctor/counselor <ArrowRight size={14} />
                </Link>
              </div>
            </>
          )}
          {triageState === "red" && (
            <>
              <strong>Immediate safety priority (Red)</strong>
              <p>
                Please do not stay alone right now. Call <strong>Tele-MANAS (14416)</strong>,{" "}
                <strong>CHILDLINE (1098)</strong> if you are under 18, or <strong>112</strong> if in
                immediate danger, and stay near a trusted adult.
              </p>
              <div className="triage-action-links">
                <a href="tel:14416">Call Tele-MANAS 14416 →</a>
                <a href="tel:1098">Call CHILDLINE 1098 →</a>
                <a href="tel:112">Call Emergency 112 →</a>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="support-contact-section" aria-labelledby="support-contacts-title">
        <div className="support-section-top">
          <div className="support-section-heading">
            <div className="card-kicker">VERIFIED HELPLINES</div>
            <h2 id="support-contacts-title">Support contacts in India</h2>
            <p>
              Independent services checked against official sources. MindBridge does not contact
              them for you.
            </p>
          </div>
          <div className="history-filter-row" role="group" aria-label="Filter support contacts">
            {(
              [
                { id: "all", label: "All contacts" },
                { id: "youth", label: "Under 18 & Youth" },
                { id: "emergency", label: "Immediate / 24×7" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`mini-chip${contactFilter === f.id ? " active" : ""}`}
                onClick={() => setContactFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="support-contact-grid">
          {filteredContacts.map((contact) => (
            <article className="support-contact-card glass-panel" key={contact.id}>
              <div className="support-contact-top">
                <span className="home-option-icon">
                  <Phone size={18} />
                </span>
                <div>
                  <span className="support-contact-kind">{contact.kind}</span>
                  <div className="support-availability">{contact.availability}</div>
                </div>
              </div>
              <h3>{contact.name}</h3>
              <p>{contact.description}</p>
              <div className="support-meta-line">Languages: {contact.languages}</div>
              <div className="support-card-actions">
                <a className="support-phone-link" href={contact.phoneHref}>
                  Call {contact.phoneDisplay} <ArrowRight size={15} />
                </a>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => copyNumber(contact.id, contact.phoneDisplay)}
                >
                  {copiedId === contact.id ? (
                    <>
                      <Check size={14} /> Copied
                    </>
                  ) : (
                    <>
                      <Copy size={14} /> Copy
                    </>
                  )}
                </Button>
                {contact.alternatePhoneDisplay && contact.alternatePhoneHref && (
                  <a className="support-alt-link" href={contact.alternatePhoneHref}>
                    Alt: {contact.alternatePhoneDisplay}
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
        <p className="support-contact-note">
          <ShieldCheck size={16} /> If a number is busy, try the alternate toll-free line, 112, or a
          trusted adult nearby.
        </p>
      </section>

      <section className="script-builder-card glass-panel" aria-labelledby="script-builder-title">
        <div className="card-heading-row">
          <div>
            <div className="card-kicker">WHAT CAN I SAY?</div>
            <h2 id="script-builder-title">Starter message builder</h2>
            <p className="card-subtitle">
              Starting the conversation is often the hardest part. Pick who you want to message,
              tweak if you want, and copy.
            </p>
          </div>
          <div className="heading-art" aria-hidden="true">
            <MessageSquareHeart size={20} />
          </div>
        </div>

        <div className="script-controls-grid">
          <div>
            <span className="field-label">Who are you reaching out to?</span>
            <div className="quick-chip-strip">
              {(
                [
                  { id: "parent", label: "Parent / Guardian" },
                  { id: "counselor", label: "Teacher / Counselor" },
                  { id: "friend", label: "Close Friend" },
                  { id: "helpline", label: "Helpline" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`mini-chip${recipient === item.id ? " active" : ""}`}
                  onClick={() => {
                    setRecipient(item.id);
                    setCustomScript(null);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="field-label">What fits closest?</span>
            <div className="quick-chip-strip">
              {(
                [
                  { id: "overwhelmed", label: "Overwhelmed" },
                  { id: "low-days", label: "Low for days" },
                  { id: "sleep-anxious", label: "Sleep / Anxiety" },
                  { id: "urgent", label: "Urgent safety" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`mini-chip${topic === item.id ? " active" : ""}`}
                  onClick={() => {
                    setTopic(item.id);
                    setCustomScript(null);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="field-label">Language</span>
            <div className="lang-switch" role="group" aria-label="Script language">
              <button
                type="button"
                className={scriptLang === "en" ? "active" : ""}
                onClick={() => {
                  setScriptLang("en");
                  setCustomScript(null);
                }}
              >
                English
              </button>
              <button
                type="button"
                className={scriptLang === "hinglish" ? "active" : ""}
                onClick={() => {
                  setScriptLang("hinglish");
                  setCustomScript(null);
                }}
              >
                Hinglish
              </button>
            </div>
          </div>
        </div>

        <Textarea
          value={activeScript}
          onChange={(e) => setCustomScript(e.target.value)}
          className="checkin-notes"
          aria-label="Editable reach-out starter message"
        />

        <div className="script-actions-row">
          <Button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(activeScript).then(() => {
                setCopiedScript(true);
                setTimeout(() => setCopiedScript(false), 2000);
              });
            }}
          >
            {copiedScript ? (
              <>
                <Check size={15} /> Copied message
              </>
            ) : (
              <>
                <Copy size={15} /> Copy starter message
              </>
            )}
          </Button>
          {customScript !== null && (
            <Button type="button" variant="outline" onClick={() => setCustomScript(null)}>
              Reset template
            </Button>
          )}
        </div>
      </section>

      <section className="safety-plan-card glass-panel" aria-labelledby="safety-plan-title">
        <div className="card-heading-row">
          <div>
            <div className="card-kicker">BROWSER-ONLY COMFORT PLAN</div>
            <h2 id="safety-plan-title">My trusted people &amp; calming reminders</h2>
            <p className="card-subtitle">
              Saved only in this browser and cleared immediately by Panic Wipe.
            </p>
          </div>
          <div className="heading-art" aria-hidden="true">
            <Users size={20} />
          </div>
        </div>

        <div className="safety-plan-grid">
          <div className="safety-plan-col glass-inset">
            <strong>Trusted people I can call or text</strong>
            {safetyPlan.trustedPeople.length === 0 ? (
              <p className="safety-empty-note">
                Add someone you trust—like an aunt, sibling, teacher, or friend.
              </p>
            ) : (
              <ul className="safety-people-list">
                {safetyPlan.trustedPeople.map((person) => (
                  <li key={person.id}>
                    <div>
                      <strong>{person.name}</strong> ({person.relation})
                      {person.contact && <span> · {person.contact}</span>}
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${person.name}`}
                      onClick={() =>
                        saveSafetyPlan({
                          ...safetyPlan,
                          trustedPeople: safetyPlan.trustedPeople.filter((p) => p.id !== person.id),
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form className="safety-add-person-form" onSubmit={handleAddTrustedPerson}>
              <Input
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="Name"
                maxLength={40}
              />
              <Input
                value={personRelation}
                onChange={(e) => setPersonRelation(e.target.value)}
                placeholder="Role (e.g., Sister)"
                maxLength={30}
              />
              <Input
                value={personContact}
                onChange={(e) => setPersonContact(e.target.value)}
                placeholder="Phone / Note (optional)"
                maxLength={40}
              />
              <Button type="submit" size="sm">
                <Plus size={14} /> Add person
              </Button>
            </form>
          </div>

          <div className="safety-plan-col glass-inset">
            <strong>Things that help me settle</strong>
            <ul className="safety-steps-list">
              {safetyPlan.calmingSteps.map((step, index) => (
                <li key={`${step}-${index}`}>
                  <span>{step}</span>
                  <button
                    type="button"
                    aria-label="Remove calming step"
                    onClick={() =>
                      saveSafetyPlan({
                        ...safetyPlan,
                        calmingSteps: safetyPlan.calmingSteps.filter((_, i) => i !== index),
                      })
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
            <form className="memory-add-form" onSubmit={handleAddCalmingStep}>
              <Input
                value={newCalmingStep}
                onChange={(e) => setNewCalmingStep(e.target.value)}
                placeholder="Add what helps you (e.g., Listen to lo-fi)"
                maxLength={140}
              />
              <Button type="submit" size="sm">
                <Plus size={14} /> Add
              </Button>
            </form>
          </div>
        </div>
      </section>

      <section className="support-next-step glass-inset">
        <LifeBuoy size={18} />
        <p>
          When you’re ready, you can return to your private check-in—nothing here is shared
          automatically.
        </p>
        <Link to="/check-in">
          Go to check-in <ArrowRight size={14} />
        </Link>
      </section>
    </MindBridgeLayout>
  );
}
