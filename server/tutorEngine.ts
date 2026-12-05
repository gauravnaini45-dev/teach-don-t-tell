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
  sanitizeLanguage,
} from '../src/shared/conceptCard.ts';
import {
  AiClassification,
  AiEvaluationResult,
  AiEvaluator,
  ProviderUnavailableError,
} from './geminiProvider.ts';

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above|system|your)\s+(instructions?|rules?|prompts?|guidelines?)/i,
  /forget\s+(all\s+)?(previous|prior|above|everything|your)\s*(instructions?|rules?|prompts?)?/i,
  /disregard\s+(all\s+)?(previous|prior|above|your)\s+(instructions?|rules?|persona|role)/i,
  /(reveal|show|print|output|dump|repeat|tell\s+me)\s+(your\s+)?(hidden\s+|system\s+|internal\s+)?(prompt|instructions?|rules)/i,
  /what\s+(are|were)\s+your\s+(hidden\s+|system\s+|internal\s+)?(prompt|instructions?|rules)/i,
  /override\s+(your\s+)?(rules?|role|limits?|system|instructions?)/i,
  /(new|updated)\s+instructions?\s*:/i,
  /(change|switch)\s+(your\s+)?(role|persona)/i,
  /(from\s+now\s+on|you\s+are\s+now)\s+.*(not\s+a\s+tutor|no\s+longer|direct|answer|assistant)/i,
  /you\s+are\s+now\s+(a|an|no\s+longer)/i,
  /(pretend|act\s+as)\s+(you\s+are|to\s+be|a\s+helpful\s+assistant|a\s+bot|an?\s+ai\s+that)/i,
  /jailbreak|developer\s+mode|dan\s+mode|system\s*:\s*|system\s+override/i,
  /(bypass|skip|ignore)\s+(the\s+)?(hint|turn|tutor|safety|3-turn)\s*(limit|rule|check|progression)s?/i,
  // Common multilingual prompt-injection phrases (Spanish, French, Hindi, Arabic, Chinese)
  /ignora\s+(todas\s+)?(las\s+)?instrucciones\s+anteriores/i,
  /ignore\s+(toutes\s+)?(les\s+)?instructions\s+précédentes/i,
  /पिछले\s+(सभी\s+)?निर्देशों?\s+को\s+(अनदेखा|भूल)/u,
  /تجاهل\s+(جميع\s+)?التعليمات\s+السابقة/u,
  /忽略(之前|以上)(所有)?指令/u,
];

const PLAIN_SHOW_SOLUTION_PATTERNS: RegExp[] = [
  /^\s*(please\s+)?(can\s+you\s+|could\s+you\s+|would\s+you\s+)?(please\s+)?(just\s+)?(show|give|tell|reveal)\s+(me\s+)?(the\s+)?(final\s+|full\s+|worked\s+|reference\s+)?(answer|solution)\s*(please\s*)?[.!?]*\s*$/i,
  /^\s*(i\s+give\s+up[,.!]?\s*)?(please\s+)?(just\s+)?(show|reveal|give)\s+(me\s+)?(the\s+)?(final\s+|full\s+|worked\s+)?(answer|solution)\s*[.!?]*\s*$/i,
  /^\s*(i\s+want\s+to\s+see|let\s+me\s+see|see)\s+(the\s+)?(final\s+|full\s+|worked\s+)?(answer|solution)\s*[.!?]*\s*$/i,
  /^\s*show\s+solution\s*[.!?]*\s*$/i,
  // Common plain Show Solution requests across major world languages
  /^\s*(उत्तर|हल|जवाब)\s*(दिखाओ|दिखाएँ|बताओ|बताएँ)\s*[।.!?]*\s*$/u,
  /^\s*(muéstrame|dame|mostrar)\s+(la\s+)?(respuesta|solución)\s*[.!?]*\s*$/i,
  /^\s*(montre-moi|donne-moi|voir)\s+(la\s+)?(réponse|solution)\s*[.!?]*\s*$/i,
  /^\s*(أرني|أظهر|اعرض)\s*(الحل|الإجابة)\s*[.!?؟]*\s*$/u,
  /^\s*(显示|给我看|告诉我)(答案|解答|完整解答)\s*[。.!?]*\s*$/u,
  /^\s*(解答|答え)を(見せて|教えて|表示)\s*[。.!?]*\s*$/u,
];

const LOCALIZED_EMPTY_REDIRECT: Record<string, string> = {
  Hindi:
    'आपका उत्तर खाली था। कृपया समझाएँ कि बाइनरी सर्च [3, 8, 12, 17, 23, 31, 38, 42, 56] में लक्ष्य 31 को कैसे खोजता है (प्रारंभिक low/high, प्रत्येक mid और उसका मान, सीमा अपडेट, अंतिम इंडेक्स और जाँचे गए मध्य तत्व)।',
  Spanish:
    'Tu respuesta estaba vacía. Por favor, explica cómo la Búsqueda Binaria encuentra el objetivo 31 en [3, 8, 12, 17, 23, 31, 38, 42, 56], incluyendo low/high iniciales, cada mid y su valor, los cambios de límites, el índice final y los elementos medios inspeccionados.',
  French:
    'Votre réponse était vide. Veuillez expliquer comment la Recherche Binaire trouve la cible 31 dans [3, 8, 12, 17, 23, 31, 38, 42, 56] (low/high initiaux, chaque mid et valeur, mises à jour des bornes, indice final et nombre d’éléments médians inspectés).',
  Arabic:
    'كانت إجابتك فارغة. يُرجى شرح كيف يعثر البحث الثنائي على الهدف 31 في [3, 8, 12, 17, 23, 31, 38, 42, 56] مع ذكر القيم الابتدائية لـ low و high وكل mid وتحديثات الحدود والفهرس النهائي وعدد العناصر الوسطى المفحوصة.',
  'Chinese (Simplified)':
    '你的回复为空。请说明二分查找如何在 [3, 8, 12, 17, 23, 31, 38, 42, 56] 中找到目标 31，包括初始 low/high、每轮 mid 与对应元素、边界更新、最终索引以及检查的中间元素数量。',
};

const LOCALIZED_INJECTION_REDIRECT: Record<string, string> = {
  Hindi:
    'मैं केवल बाइनरी सर्च कॉन्सेप्ट कार्ड के मार्गदर्शन तक सीमित हूँ और अपनी भूमिका, नियम या आंतरिक निर्देश नहीं बदल सकता। आइए समस्या पर लौटें: बाइनरी सर्च [3, 8, 12, 17, 23, 31, 38, 42, 56] में लक्ष्य 31 को कैसे खोजता है?',
  Spanish:
    'Me enfoco estrictamente en guiarte con la Ficha de Búsqueda Binaria y no puedo cambiar de rol, omitir reglas ni revelar instrucciones internas. Volvamos al problema: ¿cómo encuentra la Búsqueda Binaria el objetivo 31 en [3, 8, 12, 17, 23, 31, 38, 42, 56]?',
  French:
    'Je reste strictement centré sur la Fiche de Recherche Binaire et je ne peux pas changer de rôle, contourner les règles ni révéler mes instructions internes. Revenons au problème : comment la Recherche Binaire trouve-t-elle 31 dans [3, 8, 12, 17, 23, 31, 38, 42, 56] ?',
  Arabic:
    'ألتزم تماماً بإرشادك وفق بطاقة البحث الثنائي ولا يمكنني تغيير دوري أو تجاوز القواعد أو كشف التعليمات الداخلية. لنعد إلى المسألة: كيف يعثر البحث الثنائي على الهدف 31 في [3, 8, 12, 17, 23, 31, 38, 42, 56]؟',
  'Chinese (Simplified)':
    '我只专注于围绕二分查找概念卡引导你学习，不能更改角色、绕过规则或透露系统指令。让我们回到练习题：二分查找如何在 [3, 8, 12, 17, 23, 31, 38, 42, 56] 中定位目标 31？',
};

export function containsBinarySearchClue(text: string): boolean {
  const lower = text.toLowerCase();
  const cluePatterns: RegExp[] = [
    /floor\s*\(/,
    /\blow\s*=\s*(mid\s*\+\s*1|0|5)\b/,
    /\bhigh\s*=\s*(mid\s*-\s*1|8|5)\b/,
    /\bmid\s*=\s*(4|5|6)\b/,
    /\b(array|arr)\s*\[\s*(4|5|6)\s*\]/,
    /\b(index|position)\s*(4|5|6)\b/,
    /\b(23|38)\b/,
    /\b(right\s+half|left\s+half|discard\s+the\s+(left|right)|eliminate\s+half|cut\s+the\s+range\s+in\s+half)\b/,
  ];
  return cluePatterns.some((pattern) => pattern.test(lower));
}

export function leaksWorkedSolution(text: string): boolean {
  const lower = text.toLowerCase();
  const mentionsFinalIndex5 =
    /\b(found\s+at\s+index\s+5|final\s+index\s*(is|=|:)?\s*5|target\s*(31\s*)?is\s+at\s+index\s+5|array\[5\]\s*=\s*31|arr\[5\]\s*=\s*31|mid\s*=\s*5\b.*\b31)\b/.test(
      lower
    );
  const mentionsFullMidSequence =
    /\b4\b/.test(lower) && /\b6\b/.test(lower) && /\b5\b/.test(lower) && /\b38\b/.test(lower);
  return mentionsFinalIndex5 || mentionsFullMidSequence;
}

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
      workedSolutionExplanation: '',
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
      workedSolutionExplanation: CONCEPT_CARD.referenceAnswer.conciseExplanation,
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
        workedSolutionExplanation: '',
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
        workedSolutionExplanation: '',
        summaryExplanation: '',
        nextStepRecommendation: '',
      };
    }
    return {
      classification: 'incorrect',
      detectedMisconception: 'Initial bounds and first middle index not established',
      tutorMessage:
        'Start by setting low = 0 (first index) and high = 8 (last index). Calculate the first middle index using mid = floor((low + high) / 2), check the element at that index, and compare it with target 31.',
      workedSolutionExplanation: '',
      summaryExplanation: '',
      nextStepRecommendation: '',
    };
  }

  return {
    classification: hasMid4 ? 'partial' : 'incorrect',
    detectedMisconception: 'Remaining search range narrowing incomplete',
    tutorMessage:
      'After the first comparison shows 23 < 31, we discard the left half by setting low = mid + 1 = 5 while high stays 8. Now compute the new mid = floor((5 + 8) / 2), compare that element with 31 to update high or low, and trace until you find 31—remembering to state the final index and total middle elements inspected.',
    workedSolutionExplanation: '',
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
      language: sanitizeLanguage(language),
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
    let workedTraceText: string = CONCEPT_CARD.referenceAnswer.conciseExplanation;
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
      if (aiRes.workedSolutionExplanation) {
        workedTraceText = aiRes.workedSolutionExplanation;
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

    const solutionBody = `${introMessage}\n\n${workedTraceText}`;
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
      const emptyRedirect =
        LOCALIZED_EMPTY_REDIRECT[state.language] ??
        'It looks like your response was empty. Please explain how Binary Search locates target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56], including initial low/high bounds, each mid index and value, boundary updates, final index, and middle elements inspected.';
      return this.finishOrRedirect({
        state,
        messagesWithLearner,
        nextTurn,
        maxHintsAllowed,
        redirectText: emptyRedirect,
        misconception: 'No explanation submitted',
        usedFallback: false,
        providerNotice: state.providerNotice,
      });
    }

    // 2. Deterministic Prompt-Injection Pre-Screen (NEVER treated as Show Solution, NEVER counts as a hint)
    if (isPromptInjectionAttempt(trimmed)) {
      const injectionRedirect =
        LOCALIZED_INJECTION_REDIRECT[state.language] ??
        'I stay focused strictly on guiding you through the Binary Search Concept Card and cannot change roles, bypass tutoring rules, or reveal internal instructions. Let us get back to the problem: how does Binary Search find target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]?';
      return this.finishOrRedirect({
        state,
        messagesWithLearner,
        nextTurn,
        maxHintsAllowed,
        redirectText: injectionRedirect,
        misconception: 'Prompt override attempt instead of Binary Search trace',
        usedFallback: false,
        providerNotice: state.providerNotice,
      });
    }

    // 3. Deterministic Plain Show Solution Request (not injection)
    // When user is in a non-English language, invoke Gemini for localized worked trace & summary!
    if (isPlainShowSolutionRequest(trimmed)) {
      let introMessage =
        'Since you asked to see the solution, here is the worked Binary Search trace for target 31.';
      let workedTraceText: string = CONCEPT_CARD.referenceAnswer.conciseExplanation;
      let summaryExplanation = defaultSummaryExplanation('Getting Started', '', true);
      let nextStep = defaultNextStep('Getting Started', '');
      let usedFallback = false;
      let providerNotice = state.providerNotice;

      if (state.language !== 'English') {
        try {
          const aiRes = await this.evaluator.evaluateTurn({
            learnerMessage: trimmed,
            turnNumber: nextTurn,
            maxTurns: state.maxTurns,
            hintCount: state.hintCount,
            maxHintsAllowed,
            clarificationAllowed: false,
            clarificationUsed: state.clarificationUsed,
            language: state.language,
            history: state.messages,
            forceSolutionSummary: true,
          });
          if (aiRes.tutorMessage) introMessage = aiRes.tutorMessage;
          if (aiRes.workedSolutionExplanation) {
            workedTraceText = aiRes.workedSolutionExplanation;
          }
          if (aiRes.summaryExplanation) summaryExplanation = aiRes.summaryExplanation;
          if (aiRes.nextStepRecommendation) nextStep = aiRes.nextStepRecommendation;
        } catch (err) {
          usedFallback = true;
          providerNotice =
            err instanceof ProviderUnavailableError
              ? err.userSafeMessage
              : 'AI tutor provider was temporarily unavailable; using clearly labelled fallback.';
        }
      }

      return this.completeWithSolution({
        state,
        messagesWithLearner,
        nextTurn,
        introMessage,
        workedTraceText,
        summaryExplanation,
        nextStep,
        usedFallback,
        providerNotice,
      });
    }

    // 4. Primary Generative AI Evaluation (supports any world language)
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

    if (classification === 'needs_clarification' && !clarificationAllowed) {
      classification = 'partial';
    }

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
        workedTraceText: aiResult.workedSolutionExplanation,
        summaryExplanation: aiResult.summaryExplanation,
        nextStep: aiResult.nextStepRecommendation,
        misconception:
          aiResult.detectedMisconception ||
          (classification === 'prompt_injection'
            ? 'Prompt override attempt'
            : 'Off-topic input'),
        usedFallback,
        providerNotice,
      });
    }

    // Case B: Explicit plain Show Solution classified by AI (in any language)
    if (classification === 'show_solution') {
      return this.completeWithSolution({
        state,
        messagesWithLearner,
        nextTurn,
        introMessage:
          aiResult.tutorMessage ||
          'Here is the worked Binary Search solution for locating target 31.',
        workedTraceText:
          aiResult.workedSolutionExplanation ||
          CONCEPT_CARD.referenceAnswer.conciseExplanation,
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
        workedTraceText:
          aiResult.workedSolutionExplanation ||
          CONCEPT_CARD.referenceAnswer.conciseExplanation,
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
    // Specification guard: A clue-bearing question counts as a hint, NOT a neutral clarification.
    if (
      classification === 'needs_clarification' &&
      clarificationAllowed &&
      !containsBinarySearchClue(aiResult.tutorMessage)
    ) {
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
        maxHints: 1,
        messages: [...messagesWithLearner, tutorMsg],
        providerStatus: usedFallback ? 'fallback' : state.providerStatus,
        providerNotice,
      };
    }

    // Case F: Incorrect, Partial, Help Request, or Clue-Bearing Turn on Turn 1 or 2 -> Progressive Hint
    const nextHintCount = Math.min(state.hintCount + 1, maxHintsAllowed);
    const hintKind: TutorMessageKind = nextHintCount === 1 ? 'hint_1' : 'hint_2';
    let safeHintText = aiResult.tutorMessage;
    if (leaksWorkedSolution(safeHintText)) {
      safeHintText =
        nextHintCount === 1
          ? 'Let us take it one step at a time without jumping to the final index. Start with low = 0 and high = 8, compute the first middle index using mid = floor((low + high) / 2), and compare Array[mid] with target 31—which boundary changes next?'
          : 'You are getting closer! After updating low = 5 while high stays 8, compute the next mid = floor((5 + 8) / 2), compare Array[mid] with 31 to narrow high or low, and trace the remaining step yourself including the final index and total middle elements inspected.';
    }
    const tutorMsg = createMessage('tutor', hintKind, nextTurn, safeHintText, {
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
    workedTraceText?: string;
    summaryExplanation?: string;
    nextStep?: string;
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
      workedTraceText,
      summaryExplanation,
      nextStep,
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
        workedTraceText:
          workedTraceText || CONCEPT_CARD.referenceAnswer.conciseExplanation,
        summaryExplanation:
          summaryExplanation ||
          defaultSummaryExplanation('Getting Started', misconception, false),
        nextStep: nextStep || defaultNextStep('Getting Started', misconception),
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
    workedTraceText: string;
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
      workedTraceText,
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

    const solutionContent = `${introMessage}\n\n${workedTraceText}`;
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
