# SocraticLab — AI Learning Companion (Teach, Don't Tell)

SocraticLab is a full-stack Socratic AI tutor grounded strictly in the **Binary Search Concept Card**. Instead of handing out answers immediately, it evaluates a learner's written trace, detects specific misconceptions, asks neutral clarifying questions or delivers progressive hints, and unlocks an animated visual trace and evidence-based understanding summary at the right moment.

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion (`motion/react`), Lucide icons
- **Backend**: Node.js, Express (`server.ts`), Vite middleware in development
- **Generative AI**: `@google/genai` SDK calling `gemini-4-hydrogen` exclusively from the Express backend with structured JSON (`responseSchema`)
- **Testing**: Node built-in test runner (`node:test`) with `tsx`

## Setup & Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env` (see `.env.example`):
   ```bash
   GEMINI_API_KEY="your_gemini_api_key"
   ```
3. Start the full-stack development server (port `3000`):
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```
5. Run automated tests:
   ```bash
   npm test
   ```

## AI Architecture & Prompt Structure

- **Server-Only API Key**: `@google/genai` is imported and instantiated exclusively in `server/geminiProvider.ts`. The browser communicates strictly via `/api/runs/*` routes.
- **Structured JSON Output**: Every Gemini turn enforces a typed `responseSchema` returning `classification`, `detectedMisconception`, `tutorMessage`, `summaryExplanation`, and `nextStepRecommendation`.
- **Concept Grounding**: The system instruction embeds the Binary Search Concept Card, practice problem (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`), reference iterations, and evaluation checkpoints as the sole source of truth.
- **Prompt-Injection Hardening**: Learner messages are isolated inside `<learner_input>` tags and pre-screened on the server so instruction-override or prompt-extraction attempts are redirected, consume a turn, never count as a hint, and never trigger `Show Solution`.

## Application-Enforced Tutoring Flow

All turn, hint, clarification, and understanding-label rules are enforced deterministically in `server/tutorEngine.ts`:

- **Max 3 learner turns** per run (every submission counts, including empty, off-topic, and injection attempts).
- **Max 1 neutral clarifying question** (Turn 1 only, contains zero clues, does not lower the final understanding level, and caps remaining hints to 1).
- **Max 2 progressive hints** (tailored to the observed misconception without revealing the final answer).
- **Show Solution**: Supported via both the explicit **Show Solution** button and plain text requests (e.g., *"Show me the answer"*), ending the run immediately with **Getting Started**.
- **Understanding Labels**:
  - `Demonstrated Understanding` — Correct before receiving any hint
  - `Developing` — Correct after receiving one or more hints
  - `Getting Started` — Required the worked solution
- **Start New Run**: Resets turn count, hint count, clarification state, conversation history, assessment state, and visualizer state cleanly.

## Stretch Capabilities Included

- **Animated Binary Search Visualizer**: Always displays the practice array and target; offers a non-spoiler Boundary Scratchpad during active runs and unlocks a 3-step animated worked trace after completion.
- **Sandboxed Code Lab**: Optional browser Web Worker sandbox with shadowed network globals and a 1.5-second timeout running all 6 Concept Card test cases client-side (never executing untrusted code on the server).
- **Multilingual Tutoring**: Supports English, Hindi, Spanish, and French while preserving exact flow limits and understanding labels.

## Privacy & Known Limitations

- **No Personal Data**: Sessions are anonymous and ephemeral in server memory (60-minute TTL); no accounts or student records are stored.
- **Labelled Provider Fallback**: If the Gemini API is temporarily unavailable or quota-limited, the backend activates a clearly labelled rule-based fallback and displays a transparent banner in the UI.
- **Single-Concept Scope**: By design, SocraticLab restricts tutoring strictly to the supplied Binary Search Concept Card.
