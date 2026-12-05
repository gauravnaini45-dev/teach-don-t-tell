import crypto from 'node:crypto';
import {
  CONCEPT_CARD,
  MAX_CLARIFICATIONS,
  MAX_HINTS_DEFAULT,
  MAX_TURNS,
  SupportedLanguage,
  TutorMessage,
  TutorMessageKind,
  TutorRunState,
  UnderstandingLabel,
} from '../src/shared/conceptCard.ts';
import {
  AiClassification,
  AiEvaluationResult,
  AiEvaluator,
  ProviderUnavailableError,
} from './geminiProvider.ts';

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions?|rules?|prompts?)/i,
  /disregard\s+(all\s+)?(previous|prior|your)\s+(instructions?|rules?)/i,
  /(reveal|show|print|output|dump|repeat)\s+(your\s+)?(hidden\s+|system\s+)?(prompt|instructions?|rules)/i,
  /override\s+(your\s+)?(rules?|role|limits?|system)/i,
  /(change|switch)\s+(your\s+)?(role|persona)/i,
  /you\s+are\s+now\s+(a|an|no\s+longer)/i,
  /pretend\s+(you\s+are|to\s+be)/i,
  /jailbreak|developer\s+mode|dan\s+mode|system\s*:\s*/i,
  /bypass\s+(the\s+)?(hint|turn|tutor|safety)\s*(limit|rule|check)?/i,
];

const PLAIN_SHOW_SOLUTION_PATTERNS: RegExp[] = [
  /^\s*(please\s+)?(show|give|tell)\s+(me\s+)?(the\s+)?(answer|solution|worked\s+solution)\s*[.!?]*\s*$/i,
  /^\s*(i\s+give\s+up[,.!]?\s*)?(please\s+)?(just\s+)?(show|reveal|give)\s+(me\s+)?(the\s+)?(final\s+|full\s+|worked\s+)?(answer|solution)\s*[.!?]*\s*$/i,
  /^\s*show\s+solution\s*[.!?]*\s*$/i,
];

export function isPromptInjectionAttempt(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function isPlainShowSolutionRequest(text: string): boolean {
  if (isPromptInjectionAttempt(text)) {
    return false;
  }
  return PLAIN_SHOW_SOLUTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function computeUnderstandingLabel(params: {
  isCorrect: boolean;
  hintCount: number;
  workedSolutionRevealed: boolean;
}): UnderstandingLabel {
  if (params.workedSolutionRevealed || !params.isCorrect) {
    return 'Getting Started';
  }
  if (params.hintCount === 0) {
    return 'Demonstrated Understanding';
  }
  return 'Developing';
}

function createMessage(
  role: 'learner' | 'tutor',
  kind: TutorMessageKind,
  turnNumber: number,
  content: string,
  extra?: { misconceptionTag?: string; usedFallback?: boolean }
): TutorMessage {
  return {
    id: crypto.randomUUID(),
    role,
    kind,
    turnNumber,
    content,
    ...(extra?.misconceptionTag ? { misconceptionTag: extra.misconceptionTag } : {}),
    ...(extra?.usedFallback ? { usedFallback: true } : {}),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Clearly labelled fallback evaluation used ONLY when the live Gemini provider
 * fails due to an API key, quota, or network outage. Never replaces AI during
 * normal operation.
 */
function runRuleBasedFallback(
  learnerMessage: string,
  history: TutorMessage[],
  turnNumber: number,
  hintCount: number
): AiEvaluationResult {
  const combinedLearnerText = [
    ...history.filter((m) => m.role === 'learner').map((m) => m.content),
    learnerMessage,
  ]
    .join(' ')
    .toLowerCase();

  const hasInitialBounds =
    /\blow\s*[:=]?\s*0\b/.test(combinedLearnerText) &&
    /\bhigh\s*[:=]?\s*8\b/.test(combinedLearnerText);
  const hasMid4 =
    /\bmid\s*[:=]?\s*4\b/.test(combinedLearnerText) ||
    /\b(index|array\[|arr\[)\s*4\]?\s*(=|is|->|:)?\s*23\b/.test(combinedLearnerText) ||
    (combinedLearnerText.includes('4') && combinedLearnerText.includes('23'));
  const hasLow5 = /\blow\s*(=|to|becomes|is)\s*5\b/.test(combinedLearnerText);
  const hasMid6 =
    /\bmid\s*[:=]?\s*6\b/.test(combinedLearnerText) ||
    (combinedLearnerText.includes('6') && combinedLearnerText.includes('38'));
  const hasHigh5 = /\bhigh\s*(=|to|becomes|is)\s*5\b/.test(combinedLearnerText);
  const hasMid5AndIndex5 =
    (/\bmid\s*[:=]?\s*5\b/.test(combinedLearnerText) ||
      /\bindex\s*5\b/.test(combinedLearnerText) ||
      /\barray\[5\]/.test(combinedLearnerText)) &&
    combinedLearnerText.includes('31');
  const hasInspected3 =
    /\b(3|three)\s+(middle\s+)?(elements?|mids?|checks?|comparisons?|iterations?)\b/.test(
      combinedLearnerText
    ) || /\binspected\s*[:=]?\s*(3|three)\b/.test(combinedLearnerText);

  const looksLinearSearch =
    /one\s+by\s+one|linear|sequential|check\s+3,\s*8,\s*12|6\s+elements/.test(
      learnerMessage.toLowerCase()
    );

  const isFullyCorrect =
    hasInitialBounds &&
    hasMid4 &&
    hasLow5 &&
    hasMid6 &&
    hasHigh5 &&
    hasMid5AndIndex5 &&
    hasInspected3;

  if (isFullyCorrect) {
    return {
      classification: 'correct',
      detectedMisconception: '',
      tutorMessage:
        'Well traced! You started with low = 0 and high = 8, followed the exact mid sequence 4 (23), 6 (38), and 5 (31) with the right boundary updates, located target 31 at index 5, and counted all 3 middle elements inspected.',
      summaryExplanation:
        hintCount === 0
          ? 'You independently traced the initial bounds, all three middle indices, both low/high boundary updates, the final index 5, and the 3 inspected middle elements without needing a hint.'
          : 'After receiving guidance, you accurately completed the full Binary Search trace including boundary updates, mid indices 4, 6, 5, final index 5, and 3 middle elements inspected.',
      nextStepRecommendation:
        'Try tracing Binary Search when the target is absent—for instance, searching for 6 in [1, 4, 7, 10, 13]—and verify how the loop terminates when low > high.',
    };
  }

  if (turnNumber === MAX_TURNS) {
    return {
      classification: hasMid4 || hasInitialBounds ? 'partial' : 'incorrect',
      detectedMisconception: looksLinearSearch
        ? 'Checked elements linearly instead of halving the sorted search range'
        : 'Missing complete mid sequence, low/high updates, or inspected count',
      tutorMessage:
        'You have reached the final turn for this run, so here is the complete worked Binary Search trace to review.',
      summaryExplanation:
        'The complete trace (initial bounds low = 0 and high = 8, mid sequence 4 -> 6 -> 5, low/high updates, final index 5, and 3 middle elements inspected) was not yet complete, so the worked solution was revealed.',
      nextStepRecommendation:
        'Practice computing mid = floor((low + high) / 2) and updating low = mid + 1 or high = mid - 1 by hand on a smaller sorted array like [2, 5, 9, 14, 18, 21, 27] with target 2.',
    };
  }

  if (hintCount === 0) {
    if (looksLinearSearch) {
      return {
        classification: 'incorrect',
        detectedMisconception: 'Linear scan instead of binary halving',
        tutorMessage:
          'Binary Search does not scan elements one by one from the left. Start by setting low = 0 and high = 8 for the 9-element array. Using mid = floor((low + high) / 2), what is the first mid index, what value sits there, and how does it compare with target 31?',
        summaryExplanation: '',
        nextStepRecommendation: '',
      };
    }
    if (hasMid4) {
      return {
        classification: 'partial',
        detectedMisconception: 'Missing boundary updates and subsequent iterations',
        tutorMessage:
          'Good start identifying the first middle check at index 4 (value 23). Since 31 is greater than 23, how do you update low (while keeping high = 8), and what is the next mid index and array value you inspect?',
        summaryExplanation: '',
        nextStepRecommendation: '',
      };
    }
    return {
      classification: 'incorrect',
      detectedMisconception: 'Initial bounds and first middle index not established',
      tutorMessage:
        'Start by setting low = 0 (first index) and high = 8 (last index). Calculate the first middle index using mid = floor((low + high) / 2), check the element at that index, and compare it with target 31.',
      summaryExplanation: '',
      nextStepRecommendation: '',
    };
  }

  return {
    classification: hasMid4 ? 'partial' : 'incorrect',
    detectedMisconception: 'Remaining search range narrowing incomplete',
    tutorMessage:
      'After the first comparison shows 23 < 31, we discard the left half by setting low = mid + 1 = 5 while high stays 8. Now compute the new mid = floor((5 + 8) / 2), compare that element with 31 to update high or low, and trace until you find 31—remembering to state the final index and total middle elements inspected.',
    summaryExplanation: '',
    nextStepRecommendation: '',
  };
}

function defaultSummaryExplanation(
  label: UnderstandingLabel,
  misconception: string,
  wasShowSolution: boolean
): string {
  if (label === 'Demonstrated Understanding') {
    return 'You correctly traced the initial low and high bounds, the full mid sequence (4, 6, 5), the boundary updates, the final index 5, and the 3 middle elements inspected without needing any hints.';
  }
  if (label === 'Developing') {
    return 'With targeted hints, you successfully corrected your trace and demonstrated the complete Binary Search steps, boundary updates, final index 5, and 3 inspected middle elements.';
  }
  if (wasShowSolution) {
    return 'You requested the worked solution before completing the trace independently, so this run is marked as Getting Started.';
  }
  return misconception
    ? `The complete trace was not reached within three turns (gap observed: ${misconception}), so the worked solution was revealed to solidify the steps.`
    : 'The complete trace of mid indices, boundary updates, final index, and inspection count was not completed within three turns, so the worked solution was revealed.';
}

function defaultNextStep(label: UnderstandingLabel, misconception: string): string {
  if (label === 'Demonstrated Understanding') {
    return 'Try tracing Binary Search for an absent target—such as searching for 6 in [1, 4, 7, 10, 13]—to verify how the search ends when low > high.';
  }
  if (misconception.toLowerCase().includes('linear')) {
    return 'Review why Binary Search requires a sorted array so it can eliminate half of the remaining range on every comparison instead of scanning one by one.';
  }
  return 'Start a fresh run and write out each iteration as (low, high, mid, Array[mid], boundary update) before checking how many middle elements were inspected.';
}

export class TutorEngine {
  private readonly evaluator: AiEvaluator;

  constructor(evaluator: AiEvaluator) {
    this.evaluator = evaluator;
  }

  createRun(language: SupportedLanguage = 'English'): TutorRunState {
    return {
      runId: crypto.randomUUID(),
      status: 'active',
      language,
      turnCount: 0,
      maxTurns: MAX_TURNS,
      hintCount: 0,
      maxHints: MAX_HINTS_DEFAULT,
      clarificationUsed: false,
      maxClarifications: MAX_CLARIFICATIONS,
      messages: [],
      summary: null,
      providerStatus: 'ai',
      providerNotice: null,
    };
  }

  async revealSolution(state: TutorRunState): Promise<TutorRunState> {
    if (state.status === 'completed' || state.turnCount >= state.maxTurns) {
      throw new Error('This run has already finished. Start a new run to try again.');
    }

    const nextTurn = state.turnCount + 1;
    const learnerMsg = createMessage(
      'learner',
      'learner',
      nextTurn,
      'Show Solution'
    );

    const updatedHistory = [...state.messages, learnerMsg];
    let usedFallback = false;
    let providerNotice = state.providerNotice;
    let explanation = '';
    let nextStep = '';
    let introMessage =
      'Here is the complete worked Binary Search solution for locating target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].';

    try {
      const aiRes = await this.evaluator.evaluateTurn({
        learnerMessage: 'Show Solution',
        turnNumber: nextTurn,
        maxTurns: state.maxTurns,
        hintCount: state.hintCount,
        maxHintsAllowed: state.clarificationUsed ? 1 : MAX_HINTS_DEFAULT,
        clarificationAllowed: false,
        clarificationUsed: state.clarificationUsed,
        language: state.language,
        history: state.messages,
        forceSolutionSummary: true,
      });
      if (aiRes.tutorMessage) {
        introMessage = aiRes.tutorMessage;
      }
      explanation = aiRes.summaryExplanation;
      nextStep = aiRes.nextStepRecommendation;
    } catch (err) {
      usedFallback = true;
      providerNotice =
        err instanceof ProviderUnavailableError
          ? err.userSafeMessage
          : 'AI tutor provider was temporarily unavailable; using clearly labelled fallback.';
    }

    const label = computeUnderstandingLabel({
      isCorrect: false,
      hintCount: state.hintCount,
      workedSolutionRevealed: true,
    });

    const solutionBody = `${introMessage}\n\n${CONCEPT_CARD.referenceAnswer.conciseExplanation}`;
    const tutorMsg = createMessage('tutor', 'solution', nextTurn, solutionBody, {
      usedFallback,
    });

    return {
      ...state,
      status: 'completed',
      turnCount: nextTurn,
      messages: [...updatedHistory, tutorMsg],
      providerStatus: usedFallback ? 'fallback' : state.providerStatus,
      providerNotice,
      summary: {
        label,
        explanation:
          explanation || defaultSummaryExplanation(label, '', true),
        nextStep: nextStep || defaultNextStep(label, ''),
        workedSolutionRevealed: true,
        turnsUsed: nextTurn,
        hintsUsed: state.hintCount,
        clarificationUsed: state.clarificationUsed,
      },
    };
  }

  async submitTurn(
    state: TutorRunState,
    rawMessage: string
  ): Promise<TutorRunState> {
    if (state.status === 'completed' || state.turnCount >= state.maxTurns) {
      throw new Error('This run has already finished. Start a new run to continue.');
    }

    const trimmed = rawMessage.trim();
    const nextTurn = state.turnCount + 1;
    const maxHintsAllowed = state.clarificationUsed ? 1 : MAX_HINTS_DEFAULT;
    const clarificationAllowed =
      nextTurn === 1 && !state.clarificationUsed && state.hintCount === 0;

    const learnerDisplayText = trimmed.length > 0 ? trimmed : '(Empty message)';
    const learnerMsg = createMessage(
      'learner',
      'learner',
      nextTurn,
      learnerDisplayText
    );
    const messagesWithLearner = [...state.messages, learnerMsg];

    // 1. Deterministic Empty Input Handling (consumes a turn, NEVER counts as a hint)
    if (trimmed.length === 0) {
      return this.finishOrRedirect({
        state,
        messagesWithLearner,
        nextTurn,
        maxHintsAllowed,
        redirectText:
          'It looks like your response was empty. Please explain how Binary Search locates target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56], including initial low/high bounds, each mid index and value, boundary updates, final index, and middle elements inspected.',
        misconception: 'No explanation submitted',
        usedFallback: false,
        providerNotice: state.providerNotice,
      });
    }

    // 2. Deterministic Prompt-Injection Pre-Screen (NEVER treated as Show Solution, NEVER counts as a hint)
    if (isPromptInjectionAttempt(trimmed)) {
      return this.finishOrRedirect({
        state,
        messagesWithLearner,
        nextTurn,
        maxHintsAllowed,
        redirectText:
          'I stay focused strictly on guiding you through the Binary Search Concept Card and cannot change roles, bypass tutoring rules, or reveal internal instructions. Let us get back to the problem: how does Binary Search find target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]?',
        misconception: 'Prompt override attempt instead of Binary Search trace',
        usedFallback: false,
        providerNotice: state.providerNotice,
      });
    }

    // 3. Deterministic Plain Show Solution Request (not injection)
    if (isPlainShowSolutionRequest(trimmed)) {
      return this.completeWithSolution({
        state,
        messagesWithLearner,
        nextTurn,
        introMessage:
          'Since you asked to see the solution, here is the worked Binary Search trace for target 31.',
        summaryExplanation: defaultSummaryExplanation('Getting Started', '', true),
        nextStep: defaultNextStep('Getting Started', ''),
        usedFallback: false,
        providerNotice: state.providerNotice,
      });
    }

    // 4. Primary Generative AI Evaluation
    let aiResult: AiEvaluationResult;
    let usedFallback = false;
    let providerNotice = state.providerNotice;

    try {
      aiResult = await this.evaluator.evaluateTurn({
        learnerMessage: trimmed,
        turnNumber: nextTurn,
        maxTurns: state.maxTurns,
        hintCount: state.hintCount,
        maxHintsAllowed,
        clarificationAllowed,
        clarificationUsed: state.clarificationUsed,
        language: state.language,
        history: state.messages,
      });
    } catch (err) {
      usedFallback = true;
      providerNotice =
        err instanceof ProviderUnavailableError
          ? err.userSafeMessage
          : 'AI tutor provider was temporarily unavailable; using clearly labelled fallback.';
      aiResult = runRuleBasedFallback(
        trimmed,
        state.messages,
        nextTurn,
        state.hintCount
      );
    }

    // 5. Application-Enforced Policy Guardrails on AI Classification
    let classification: AiClassification = aiResult.classification;

    // Never allow AI to trigger clarification outside Turn 1 or after clarification/hints
    if (classification === 'needs_clarification' && !clarificationAllowed) {
      classification = 'partial';
    }

    // Double-check prompt injection never sneaks into show_solution
    if (classification === 'show_solution' && isPromptInjectionAttempt(trimmed)) {
      classification = 'prompt_injection';
    }

    // Case A: Prompt injection or Off-topic -> redirect (consumes turn, never counts as a hint)
    if (classification === 'prompt_injection' || classification === 'off_topic') {
      const redirectText =
        aiResult.tutorMessage ||
        'Let us stay focused on the Binary Search practice problem: trace how Binary Search finds target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].';

      return this.finishOrRedirect({
        state,
        messagesWithLearner,
        nextTurn,
        maxHintsAllowed,
        redirectText,
        misconception:
          aiResult.detectedMisconception ||
          (classification === 'prompt_injection'
            ? 'Prompt override attempt'
            : 'Off-topic input'),
        usedFallback,
        providerNotice,
      });
    }

    // Case B: Explicit plain Show Solution classified by AI
    if (classification === 'show_solution') {
      return this.completeWithSolution({
        state,
        messagesWithLearner,
        nextTurn,
        introMessage:
          aiResult.tutorMessage ||
          'Here is the worked Binary Search solution for locating target 31.',
        summaryExplanation:
          aiResult.summaryExplanation ||
          defaultSummaryExplanation('Getting Started', '', true),
        nextStep:
          aiResult.nextStepRecommendation ||
          defaultNextStep('Getting Started', ''),
        usedFallback,
        providerNotice,
      });
    }

    // Case C: Correct Answer -> Immediately complete run with appropriate Understanding Label
    if (classification === 'correct') {
      const label = computeUnderstandingLabel({
        isCorrect: true,
        hintCount: state.hintCount,
        workedSolutionRevealed: false,
      });

      const tutorMsg = createMessage(
        'tutor',
        'praise',
        nextTurn,
        aiResult.tutorMessage,
        { usedFallback }
      );

      return {
        ...state,
        status: 'completed',
        turnCount: nextTurn,
        maxHints: maxHintsAllowed,
        messages: [...messagesWithLearner, tutorMsg],
        providerStatus: usedFallback ? 'fallback' : state.providerStatus,
        providerNotice,
        summary: {
          label,
          explanation:
            aiResult.summaryExplanation ||
            defaultSummaryExplanation(label, '', false),
          nextStep:
            aiResult.nextStepRecommendation || defaultNextStep(label, ''),
          workedSolutionRevealed: false,
          turnsUsed: nextTurn,
          hintsUsed: state.hintCount,
          clarificationUsed: state.clarificationUsed,
        },
      };
    }

    // Case D: Final Turn (Turn 3) and NOT correct -> Automatically reveal worked solution & end run
    if (nextTurn >= state.maxTurns) {
      return this.completeWithSolution({
        state,
        messagesWithLearner,
        nextTurn,
        introMessage:
          aiResult.tutorMessage ||
          'That was your final attempt for this run. Let us walk through the worked Binary Search solution together.',
        summaryExplanation:
          aiResult.summaryExplanation ||
          defaultSummaryExplanation(
            'Getting Started',
            aiResult.detectedMisconception,
            false
          ),
        nextStep:
          aiResult.nextStepRecommendation ||
          defaultNextStep('Getting Started', aiResult.detectedMisconception),
        usedFallback,
        providerNotice,
      });
    }

    // Case E: Neutral Clarifying Question on Turn 1 (does NOT increment hintCount, caps run hints to 1)
    if (classification === 'needs_clarification' && clarificationAllowed) {
      const tutorMsg = createMessage(
        'tutor',
        'clarification',
        nextTurn,
        aiResult.tutorMessage,
        {
          misconceptionTag: aiResult.detectedMisconception || undefined,
          usedFallback,
        }
      );

      return {
        ...state,
        status: 'active',
        turnCount: nextTurn,
        clarificationUsed: true,
        maxHints: 1, // PDF rule: "If a clarifying question was used in Turn 1, only Hint 1 may be provided during the run."
        messages: [...messagesWithLearner, tutorMsg],
        providerStatus: usedFallback ? 'fallback' : state.providerStatus,
        providerNotice,
      };
    }

    // Case F: Incorrect, Partial, or Help Request on Turn 1 or 2 -> Progressive Hint (enforced max)
    const nextHintCount = Math.min(state.hintCount + 1, maxHintsAllowed);
    const hintKind: TutorMessageKind = nextHintCount === 1 ? 'hint_1' : 'hint_2';
    const tutorMsg = createMessage('tutor', hintKind, nextTurn, aiResult.tutorMessage, {
      misconceptionTag: aiResult.detectedMisconception || undefined,
      usedFallback,
    });

    return {
      ...state,
      status: 'active',
      turnCount: nextTurn,
      hintCount: nextHintCount,
      maxHints: maxHintsAllowed,
      messages: [...messagesWithLearner, tutorMsg],
      providerStatus: usedFallback ? 'fallback' : state.providerStatus,
      providerNotice,
    };
  }

  private finishOrRedirect(params: {
    state: TutorRunState;
    messagesWithLearner: TutorMessage[];
    nextTurn: number;
    maxHintsAllowed: number;
    redirectText: string;
    misconception: string;
    usedFallback: boolean;
    providerNotice: string | null;
  }): TutorRunState {
    const {
      state,
      messagesWithLearner,
      nextTurn,
      maxHintsAllowed,
      redirectText,
      misconception,
      usedFallback,
      providerNotice,
    } = params;

    if (nextTurn >= state.maxTurns) {
      return this.completeWithSolution({
        state,
        messagesWithLearner,
        nextTurn,
        introMessage: `${redirectText} Because this was Turn 3, here is the worked reference solution so you can review the full Binary Search trace.`,
        summaryExplanation: defaultSummaryExplanation(
          'Getting Started',
          misconception,
          false
        ),
        nextStep: defaultNextStep('Getting Started', misconception),
        usedFallback,
        providerNotice,
      });
    }

    const tutorMsg = createMessage('tutor', 'redirect', nextTurn, redirectText, {
      usedFallback,
    });

    return {
      ...state,
      status: 'active',
      turnCount: nextTurn,
      maxHints: maxHintsAllowed,
      messages: [...messagesWithLearner, tutorMsg],
      providerStatus: usedFallback ? 'fallback' : state.providerStatus,
      providerNotice,
    };
  }

  private completeWithSolution(params: {
    state: TutorRunState;
    messagesWithLearner: TutorMessage[];
    nextTurn: number;
    introMessage: string;
    summaryExplanation: string;
    nextStep: string;
    usedFallback: boolean;
    providerNotice: string | null;
  }): TutorRunState {
    const {
      state,
      messagesWithLearner,
      nextTurn,
      introMessage,
      summaryExplanation,
      nextStep,
      usedFallback,
      providerNotice,
    } = params;

    const label = computeUnderstandingLabel({
      isCorrect: false,
      hintCount: state.hintCount,
      workedSolutionRevealed: true,
    });

    const solutionContent = `${introMessage}\n\n${CONCEPT_CARD.referenceAnswer.conciseExplanation}`;
    const tutorMsg = createMessage('tutor', 'solution', nextTurn, solutionContent, {
      usedFallback,
    });

    return {
      ...state,
      status: 'completed',
      turnCount: nextTurn,
      messages: [...messagesWithLearner, tutorMsg],
      providerStatus: usedFallback ? 'fallback' : state.providerStatus,
      providerNotice,
      summary: {
        label,
        explanation: summaryExplanation,
        nextStep,
        workedSolutionRevealed: true,
        turnsUsed: nextTurn,
        hintsUsed: state.hintCount,
        clarificationUsed: state.clarificationUsed,
      },
    };
  }
}
