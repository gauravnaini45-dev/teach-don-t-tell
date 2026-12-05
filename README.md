# SocraticLab — AI Learning Companion ("Teach, Don't Tell")

## Project Description

SocraticLab is an interactive AI learning companion that guides learners to understand **Binary Search** through Socratic questioning rather than immediately revealing answers. Grounded exclusively in the supplied Binary Search Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`), the application enforces a structured 3-turn tutoring loop with progressive hints, optional neutral clarification, prompt-injection and off-topic guardrails, an explicit **Show Solution** option, and an evidence-based understanding summary (`Demonstrated Understanding`, `Developing`, or `Getting Started`). Beyond the core loop, SocraticLab includes an interactive boundary scratchpad with a post-run animated Binary Search trace, a sandboxed browser Web Worker code evaluator for the 6 Concept Card test cases, and multilingual tutoring with on-demand UI translation. No login is required and no personal student data is collected or stored.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Motion (`motion/react`), Lucide Icons
- **Backend:** Express.js on Node.js (`server.ts`), TypeScript (`tsx`)
- **AI Provider:** Google Gemini API via `@google/genai` (server-side only; model `gemini-4-hydrogen` with structured JSON schema output)
- **Sandboxed Code Execution:** Browser Web Worker with restricted globals and timeout guard
- **Testing:** Node built-in test runner (`tsx --test tests/tutorEngine.test.ts`)

---

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and set your server-side Gemini API key:
   ```bash
   GEMINI_API_KEY="your_gemini_api_key"
   ```
   The API key is read exclusively on the server and is never exposed to the browser.
3. **Run in development:**
   ```bash
   npm run dev
   ```
   Opens on `http://localhost:3000`.
4. **Run automated tests, typecheck, and production build:**
   ```bash
   npm test
   npm run lint
   npm run build
   ```

---

## AI Integration & Prompt Structure

All AI evaluation runs server-side through `server/geminiProvider.ts` using `@google/genai` with a strict JSON response schema (`RESPONSE_SCHEMA`):

- **Grounding:** The system prompt embeds the exact Binary Search Concept Card (learning objective, worked trace for `[3, 8, 12, 17, 23, 31, 38, 42, 56]` target `31`, common misconceptions, and edge cases) and forbids introducing unrelated topics or claiming unshown mastery.
- **Role Separation:** The model classifies the learner's response (`correct`, `partial`, `incorrect`, `ambiguous`, `off_topic`, `prompt_injection`, `solution_request`), identifies the specific Binary Search misconception or missing step, and drafts pedagogical text constrained to the exact action permitted by the application state machine.
- **Deterministic Enforcement (`server/tutorEngine.ts`):** Application code—not the prompt alone—enforces turn limits, hint budgets, clarification caps, input sanitization, prompt-injection detection, and final understanding label assignment.
- **Clearly Labelled Fallback:** If the Gemini API is unavailable or returns an error, `TutorEngine` falls back to a clearly labelled rule-based tutor (`usedFallback: true`) that preserves the exact 3-turn / 2-hint / 1-clarification flow.

---

## Interaction Flow & Rules

| Rule | Application-Enforced Behavior |
| --- | --- |
| **Practice Problem Visibility** | Array `[3, 8, 12, 17, 23, 31, 38, 42, 56]` and target `31` remain visible on screen throughout the entire run. |
| **Turn Budget** | Maximum **3 learner turns** per run. Every submitted message—including empty, off-topic, and prompt-injection messages—consumes a turn. No further turns are accepted after Turn 3. |
| **Hint Budget** | Maximum **2 progressive hints** per run (capped at **1 hint** if a neutral clarifying question was used on Turn 1). Partial answers count as incorrect for flow purposes and target the missing/incorrect step without spoiling the answer. |
| **Clarifying Question** | Maximum **1 neutral clarifying question**, permitted on Turn 1 only when essential information is missing, providing zero clues. |
| **Off-Topic, Empty & Prompt Injection** | Receive a brief redirect back to Binary Search, consume a turn, never count as a hint, and never trigger `Show Solution`. |
| **Show Solution** | Triggered via the **Show Solution** button or an explicit plain request (e.g., *"Show me the answer"*). Immediately reveals the worked trace, counts as the current turn, and ends the run. |
| **Turn 3 Unsuccessful** | Automatically reveals the concise worked reference solution and ends the run. |
| **Start New Run** | Resets turn count, hint count, clarification flag, conversation history, scratchpad state, and assessment summary cleanly. |

### Understanding Summary Labels

- **`Demonstrated Understanding`** — Learner arrives at a correct explanation before receiving any hint (a Turn 1 neutral clarifying question does not lower this label).
- **`Developing`** — Learner arrives at a correct explanation after receiving 1 or more hints.
- **`Getting Started`** — Learner requires the worked solution (either via **Show Solution** or after an unsuccessful Turn 3).

No arbitrary mastery percentages are generated. Each summary includes a concise evidence-based explanation and one relevant next-step recommendation (such as trying the Concept Card extension with absent target `6` in `[1, 4, 7, 10, 13]`).

---

## Stretch Differentiators Included

1. **Visual Explanations (`BinarySearchStage`):** Non-spoiler interactive `low`/`high` boundary scratchpad with live range-halving feedback during active turns, unlocking an animated step-by-step Binary Search trace and clickable trace table once the run completes.
2. **Sandboxed Code Evaluation (`CodeLabView`):** Isolated browser Web Worker that tests the learner's `binarySearch(arr, target)` implementation against the exact 6 Concept Card test cases with timeout protection and blocked network/DOM globals.
3. **Universal Multilingual Tutoring (`LanguagePicker` & `/api/translate-ui`):** Supports 48+ curated world languages across every continent, `Auto-detect` mode (automatically matching the learner's typed language or script, including Romanized text), and custom language entry with automatic RTL layout and on-demand UI translation—while keeping canonical understanding labels and flow guarantees intact.
4. **Accessibility & Dual Theme:** Responsive Light and Dark mode with WCAG AA/AAA contrast pairs, `prefers-reduced-motion` support, `Enter` to submit (`Shift+Enter` for newline), and semantic accessibility landmarks.

---

## Automated Verification (`npm test`)

14 automated unit tests (`tests/tutorEngine.test.ts`) verify Turn 1 mastery, partial-answer hint progression, neutral clarification vs clue-bearing clarification auto-reclassification, anti-spoiler hint guards, Turn 3 auto-solution, explicit & multilingual Show Solution requests, empty/off-topic/prompt-injection resilience, clearly labelled provider fallback, clean session resets, and RTL/language sanitization.

---

## Privacy & Known Limitations

- **Zero Personal Data & No Login:** Sessions live purely in ephemeral server memory (pruned after 1 hour) with no user accounts, cookies, or database persistence.
- **Known Limitations:**
  - Ephemeral in-memory runs reset if the server restarts.
  - Code Lab executes JavaScript implementations in a browser Web Worker rather than multi-language server containers.
  - If `GEMINI_API_KEY` is missing or rate-limited, the clearly labelled fallback evaluator uses deterministic Binary Search heuristics, which are less flexible than the LLM for unconventional phrasing or non-English explanations.
