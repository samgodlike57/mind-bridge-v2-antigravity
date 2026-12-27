# MindBridge — Private-First Mental Health Reflection & Check-In Companion

> **Project Report & Technical Documentation**
>
> A calm, glassmorphic, privacy-first web application designed to help young people (ages 7+) and adults check in daily with their mood and sleep, navigate difficult moments with interactive grounding exercises, organize thoughts in English or casual Hinglish, and export non-diagnostic summaries for clinical visits.

---

## 1. Executive Summary & Problem Statement

Many digital mental-health tools feel overly clinical, visually harsh, or immediately demand account creation before a user feels safe enough to write a single word. **MindBridge** addresses these barriers through four core engineering principles:

1. **Zero-Friction Guest-First Privacy:** Everything works immediately inside the browser without requiring sign-up. Optional Supabase email/password accounts allow cross-device sync only when explicitly opted into—with user-selected migration of existing browser data.
2. **Color-Theory Calm & Glassmorphism:** Rather than stark clinical whites or loud neon gradients, MindBridge uses three low-arousal palettes (**Sage Mist**, **Still Water**, **Warm Oat**), frosted translucent layers, Light/Dark themes, and a **Low-Stimulation Mode** to reduce visual fatigue.
3. **Bilingual Supportive Reflection (English & Hinglish):** Multi-thread conversations persist under dedicated URLs, stream responses server-side via SSE, and gracefully fall back to a deterministic reflective engine when no external LLM gateway key is configured.
4. **Safety-First Guardrails & Clinician Preparation:** Conservative English/Hinglish crisis detection surfaces verified 24×7 Indian support contacts immediately, while browser-side PDF generation lets users bring structured, non-diagnostic observations (mood trends, triggers, sleep, and discussion questions) to licensed professionals.

> **Important Scope Notice:** MindBridge is strictly a self-reflection and observation-organizing companion. It does **not** diagnose conditions, assign clinical scores, prescribe medication, or automatically notify caregivers/third parties.

---

## 2. Architecture Overview

```mermaid
flowchart LR
    UI["Browser UI (TanStack Start + React 19)"] --> Provider["MindBridgeProvider State & Sync"]
    Provider --> GuestStore["Browser localStorage (Guest-First Default)"]
    Provider --> Supabase["Supabase Auth + Postgres RLS (Optional Sync)"]
    Provider --> PdfGen["Client-Side PDF 1.4 Generator (On-Device)"]
    UI -->|POST /api/chat SSE| ChatAPI["TanStack Server Route: /api/chat"]
    ChatAPI -->|When LOVABLE_API_KEY set| Gateway["Lovable AI Gateway (Streaming LLM)"]
    ChatAPI -->|Offline / Keyless / Crisis| Fallback["Deterministic Empathetic Companion"]
    UI -->|POST /api/account/delete| DeleteAPI["Owner-Scoped Cascade Delete API"]
```

### Technology Stack

| Layer                         | Technologies                                                                                                                       |
| :---------------------------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| **Framework & Routing**       | TanStack Start, TanStack Router (file-based SSR + client navigation), React 19, TypeScript (strict mode)                           |
| **Styling & Design System**   | Tailwind CSS v4, custom CSS tokens (`Sage Mist`, `Still Water`, `Warm Oat`), frosted glass UI, Lucide Icons                        |
| **Interactive Data & Charts** | Recharts (`ComposedChart` mood & sleep trends), Web Audio API (gentle pause chimes), custom zero-dependency PDF 1.4 byte generator |
| **Backend & Database**        | TanStack Start server handlers (`/api/chat`, `/api/account/delete`), Supabase Auth & PostgreSQL (Row-Level Security)               |
| **AI Companion Layer**        | Live Google Gemini SSE streaming (`gemini-3.5-flash-lite` primary, Groq/OpenAI/Gateway fallbacks) + bilingual structured companion |
| **Build, Analytics & Testing**| Vite 8, Nitro (Vercel serverless), `@vercel/analytics` + GA4 (`G-DLYCNFY8X9`), Vitest, Testing Library, ESLint, Prettier           |

---

## 3. Core Features & Application Routes

| Route                       | View Name                     | Purpose & Key Capabilities                                                                                                                                                                                                                       |
| :-------------------------- | :---------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                         | **Home Dashboard**            | Interactive **3D Resonance Orb** (drag to orbit, click to pulse, optional 432 Hz tone), fast 1-click mood log, **Small Wins Jar**, starter pills into Reflect Chat, and live pattern summary.                                                    |
| `/chat` & `/chat/$threadId` | **Reflect Chat**              | Persistent URL-addressable reflection threads, therapist-session structured guidance (CBT/DBT/ACT-inspired) in English or Hinglish via Gemini/Groq/OpenAI/Gateway or local companion, editable memory drawer, and inline crisis card escalation. |
| `/check-in`                 | **Daily Check-In**            | 1–5 mood rating, **Feelings Explorer** (`FeelingsPicker`) for granular emotion naming, sleep/duration/trigger logging, trend chart, entry editing/deletion, and **Doctor Summary PDF** export.                                                   |
| `/pause`                    | **Small Pause Studio**        | Four nervous-system regulation tabs: **Breathing & Visual Anchor** (includes breath-free mode + muteable phase chime), **5-4-3-2-1 Grounding**, **Thought Untangler**, and **Small Wins Jar**.                                                   |
| `/support`                  | **Get Support**               | Green/Yellow/Red non-diagnostic safety guidance, verified 24×7 India crisis contacts, editable **Personal Safety Plan**, and customizable outreach message scripts (for parents, counselors, friends, or helplines).                             |
| `/account`                  | **Account, Memory & Privacy** | Calming palette switcher, **Low-Stimulation Mode**, memory fact editor, under-18 **Guardian Gate** status, optional account sign-in/sign-up, selective guest-data migration, **Panic Wipe**, and full account deletion.                          |
| `/about`                    | **About & Creators**          | Dedicated interactive showcase crediting **Samraat Yadav** (Lead Developer & Coder), **Atharv Singh Sengar** (Ideator & Co-Founder), and **St. Mary's Orthodox School** Principal & Faculty Mentors.                                             |

### Cross-App Comfort, Realism & Privacy Controls

- **Living Particle Atmosphere & 3D Glass Depth:** Cursor-reactive luminescence, interactive 3D-tilt cards, and an ambient calm canvas that automatically slows/freezes in **Low-Stimulation Mode**.
- **Exhibition Booth Mode (`Shift + E` or Topbar `Exhibit` button):** Floating showcase dock with quick-jump links and optional auto-tour for exhibition demos.
- **Quick Privacy Veil (`Esc` × 2 or Eye Icon):** Instantly overlays a neutral _Study Notes_ cover if someone walks past your screen.
- **Sample Data Preview Mode:** Toggles a clean 14-day synthetic dataset so users or evaluators can explore charts and PDFs without mixing sample entries into real personal data.
- **Panic Wipe:** One-click confirmation to erase all local browser MindBridge records immediately.

---

## 4. Safety Architecture & Data Model

### Support Triage & Verified India Contacts

[`assessTextSafety`](src/lib/triage.ts) evaluates incoming chat text and check-in notes across three non-diagnostic tiers:

- **Green (Reflective):** Routine daily stress and check-ins.
- **Yellow (Gentle Support):** Sustained heavy stretches, persistent low mood, or overwhelming exam/sleep pressure.
- **Red (Urgent Support):** Conservative English and casual Romanized Hindi/Hinglish distress signals trigger immediate deterministic crisis guidance and persistent helpline visibility:
  - **Tele-MANAS:** `14416` / `1-800-891-4416` (24×7 toll-free, Ministry of Health and Family Welfare)
  - **CHILDLINE:** `1098` (24×7 free support for under-18)
  - **Vandrevala Foundation:** `+91 9999 666 555` (24×7 call & WhatsApp counselling)
  - **Emergency Services:** `112`

### Database Schema (Optional Sync Mode)

Defined in [`src/integrations/supabase/types.ts`](src/integrations/supabase/types.ts) with per-user ownership isolation:

- `profiles`: Optional display alias and companion language (`en` | `hinglish`).
- `threads` & `messages`: Conversation history scoped to `user_id` and `thread_id`.
- `mood_logs`: Mood score (1–5), sleep hours, duration note, and trigger note.
- `memory_facts`: User-editable, transparent context notes shared gently with the companion.
- `guardian_consents`: Stored **separately** from journal entries (`confirmed_by_guardian`, `policy_version`, `consented_at`) so guardian consent never grants automatic caregiver read access to private reflections.

> **Compliance Note:** Under India's Digital Personal Data Protection (DPDP) Act framework, under-18 guardian verification (`GuardianGate`) and privacy disclosures should undergo formal legal review before public launch.

---

## 5. Project Structure

```text
src/
├── components/
│   ├── mindbridge/
│   │   ├── chat-workspace.tsx       # Multi-thread chat UI, SSE consumer, memory drawer
│   │   ├── crisis-card.tsx          # Non-judgmental crisis guidance & 24x7 India helplines
│   │   ├── feelings-picker.tsx      # Structured emotion taxonomy selector
│   │   ├── google-analytics.tsx     # Privacy-safe Google Analytics 4 page-view observer
│   │   ├── guardian-gate.tsx        # Separate age & guardian consent verification gate
│   │   ├── layout.tsx               # Responsive shell, palette switcher, veil, disclaimer
│   │   ├── mindbridge-provider.tsx  # Unified guest storage + Supabase sync context
│   │   ├── pdf-export-dialog.tsx    # Date-range & memory inclusion modal for PDF export
│   │   └── quick-veil.tsx           # Double-Esc privacy screen overlay
│   └── ui/                          # Accessible Radix-backed primitive components
├── integrations/supabase/           # Client, server admin client, and DB TypeScript types
├── lib/
│   ├── ai-companion.server.ts       # Server-only AI Gateway streaming + crisis fallback
│   ├── analytics.ts                 # Privacy-scrubbed GA4 loader & path sanitizer
│   ├── companion-fallback.ts        # Empathetic English/Hinglish deterministic replies
│   ├── demo-data.ts                 # Isolated 14-day synthetic sample dataset
│   ├── guest-data.ts                # LocalStorage persistence, palettes, Small Wins, Panic Wipe
│   ├── pdf-report.ts                # Zero-dependency PDF 1.4 generator with vector sparkline
│   └── triage.ts                    # Safety triage & verified Indian support contacts
├── routes/                          # Home, Chat, Check-in, Pause, Support, Account & API routes
├── test/                            # Unit & component tests (Vitest + Testing Library)
└── styles.css                       # Color-theory palettes, glassmorphism, reduced motion
```

---

## 6. Getting Started (Local Development)

### Prerequisites

- **Node.js 20+** (or **Bun 1.x**)
- **Git**

### Setup Steps

```bash
# 1. Clone this repository
git clone https://github.com/samgodlike57/mind-bridge-v2-antigravity.git
cd mind-bridge-v2-antigravity

# 2. Install dependencies
npm install
# (or: bun install)

# 3. Verify environment variables
# Copy .env.example to .env if creating a fresh environment:
cp .env.example .env

# 4. Start the development server
npm run dev
```

Open the local URL printed in your terminal (typically `http://localhost:3000` or Vite's printed port) in Google Chrome.

### Environment Variables

| Variable                                                                 | Scope           | Required       | Purpose                                                                                                              |
| :----------------------------------------------------------------------- | :-------------- | :------------- | :------------------------------------------------------------------------------------------------------------------- |
| `SUPABASE_URL`, `VITE_SUPABASE_URL`                                      | Client + SSR    | For Cloud Sync | Supabase API endpoint                                                                                                |
| `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PUBLISHABLE_KEY`              | Client + SSR    | For Cloud Sync | Supabase public anon/publishable key                                                                                 |
| `VITE_GA_MEASUREMENT_ID`                                                 | Client (Build)  | Optional       | Google Analytics 4 ID (`G-XXXXXXXXXX`); sends anonymized route views only                                            |
| `GEMINI_API_KEY` / `GROQ_API_KEY` / `OPENAI_API_KEY` / `LOVABLE_API_KEY` | **Server-only** | Optional       | Enables live therapist-guided LLM streaming in `/api/chat` (uses built-in structured therapy companion when omitted) |
| `SUPABASE_SERVICE_ROLE_KEY`                                              | **Server-only** | Optional       | Enables full `auth.users` deletion alongside profile cascade in `/api/account/delete`                                |

> **Analytics Privacy Safeguard:** When `VITE_GA_MEASUREMENT_ID` is set, [`src/lib/analytics.ts`](src/lib/analytics.ts) strips query parameters, maps `/chat/<threadId>` to `/chat/thread`, disables Google Signals & ad personalization, and never logs mood values, messages, or personal info.

---

## 7. Quality Verification & Build Scripts

| Command            | Action                                                                   |
| :----------------- | :----------------------------------------------------------------------- |
| `npm run dev`      | Starts local Vite + TanStack Start dev server                            |
| `npm run test`     | Executes Vitest unit & component test suite (`src/test/`)                |
| `npm run build`    | Compiles production client + Nitro serverless build for Vercel/Node      |
| `npx tsc --noEmit` | Runs strict TypeScript compiler checks across the codebase               |
| `npm run preview`  | Previews the compiled production bundle locally                          |

### Verified Engineering Checks

- **Automated Tests (`vitest run`):** 5 test suites / 21 tests covering browser guest storage & Panic Wipe (`guest-data.test.ts`), safety triage & multi-page PDF byte output (`triage-and-pdf.test.ts`), under-18 guardian verification (`guardian-gate.test.tsx`), privacy-safe GA4 + Vercel Web Analytics (`analytics.test.tsx`), and core routing/safety exports (`app-routing.test.tsx`).
- **Type Safety:** Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
- **Production Bundle:** Clean client + Nitro serverless build targeting `.vercel/output/` on Vercel.

---

## 8. Hosting & Analytics (Vercel Production Setup)

MindBridge is deployed live at **[mindbridge-care.vercel.app](https://mindbridge-care.vercel.app)** directly from GitHub (`samgodlike57/mind-bridge-v2-antigravity`):

1. **Vercel Hosting (Auto-Deploy on Push):**
   - Import this repository in **Vercel → Add New… → Project** (`Framework Preset: TanStack Start` / Nitro auto-detected).
   - Set **Environment Variables** in Vercel:
     - `GEMINI_API_KEY` — Server-side Google AI Studio key (`gemini-3.5-flash-lite` primary) for real-time therapy-session SSE streaming.
     - `VITE_GA_MEASUREMENT_ID` — GA4 stream ID (`G-DLYCNFY8X9`) for the Google Analytics app & Realtime dashboard.
2. **Hassle-Free Long-Term Analytics (Zero Cookies + Mobile App):**
   - **Vercel Web Analytics (`@vercel/analytics/react`):** Built straight into the app with URL path scrubbing—enable in 1 click under **Vercel Project → Analytics** to view page views, visitors, referrers, and devices with zero ad-blocker drop-off.
   - **Google Analytics 4 (`G-DLYCNFY8X9`):** Runs alongside Vercel Analytics with anonymized route paths (`/chat/thread`) so you can also monitor live Realtime exhibition visitors on your phone.

---

## 9. Disclaimer

MindBridge does **not** provide medical advice, psychiatric diagnosis, emergency response dispatch, or clinical therapy. If you or someone you know is in immediate danger or experiencing thoughts of self-harm, please reach out directly to **Tele-MANAS (`14416`)**, **CHILDLINE (`1098` for under-18)**, **Vandrevala Foundation (`+91 9999 666 555`)**, or **Emergency Services (`112`)**.
