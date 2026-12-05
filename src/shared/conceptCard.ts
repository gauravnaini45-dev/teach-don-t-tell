export type UnderstandingLabel =
  | 'Demonstrated Understanding'
  | 'Developing'
  | 'Getting Started';

export type SupportedLanguage = string;

export {
  AUTO_LANGUAGE,
  WORLD_LANGUAGES,
  sanitizeLanguage,
  isRtlLanguage,
  getLanguageDisplay,
  detectBrowserLanguage,
} from './languages.ts';
export type { LanguageOption } from './languages.ts';

export type TutorMessageKind =
  | 'learner'
  | 'clarification'
  | 'hint_1'
  | 'hint_2'
  | 'redirect'
  | 'solution'
  | 'praise';

export interface TutorMessage {
  id: string;
  role: 'learner' | 'tutor';
  kind: TutorMessageKind;
  turnNumber: number;
  content: string;
  misconceptionTag?: string;
  usedFallback?: boolean;
  timestamp: string;
}

export interface ReferenceStep {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  midValue: number;
  decision: string;
  outcome: 'go_right' | 'go_left' | 'found';
  nextLow: number;
  nextHigh: number;
}

export interface UnderstandingSummary {
  label: UnderstandingLabel;
  explanation: string;
  nextStep: string;
  workedSolutionRevealed: boolean;
  turnsUsed: number;
  hintsUsed: number;
  clarificationUsed: boolean;
}

export interface TutorRunState {
  runId: string;
  status: 'active' | 'completed';
  language: SupportedLanguage;
  turnCount: number;
  maxTurns: number;
  hintCount: number;
  maxHints: number;
  clarificationUsed: boolean;
  maxClarifications: number;
  messages: TutorMessage[];
  summary: UnderstandingSummary | null;
  providerStatus: 'ai' | 'fallback';
  providerNotice: string | null;
  stateToken?: string;
}

export interface CodeTestCase {
  id: number;
  input: number[];
  target: number;
  expected: number;
  label: string;
}

export const MAX_TURNS = 3;
export const MAX_HINTS_DEFAULT = 2;
export const MAX_CLARIFICATIONS = 1;

export const CONCEPT_CARD = {
  title: 'Binary Search',
  learningObjective:
    'By the end of the learning interaction, the learner should be able to explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.',
  overview:
    'Binary Search is an efficient searching algorithm used to find an element in a sorted collection. Instead of checking every element one by one, it repeatedly divides the search range into two halves.',
  algorithmSteps: [
    'Initialise low to the first index and high to the last index.',
    'Calculate the middle index: mid = floor((low + high) / 2).',
    'Compare the middle element with the target: if equal, the element has been found; if smaller than the target, continue searching the right half by updating low = mid + 1; if greater than the target, continue searching the left half by updating high = mid - 1.',
    'Repeat while low <= high.',
    'If low > high, the target is not present.',
  ],
  importantPoints: [
    'The input must be sorted in ascending order.',
    'Array indexing starts from zero.',
    'Each iteration eliminates approximately half of the remaining search range.',
    'Time complexity: O(log n).',
    'Auxiliary space for the iterative approach: O(1).',
    'All array elements are assumed to be distinct.',
  ],
  practiceProblem: {
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56] as const,
    target: 31,
    prompt: 'Explain how Binary Search locates the target.',
    requirements: [
      'The initial values of low and high.',
      'The mid index and corresponding array element in every iteration.',
      'How low or high changes after each comparison.',
      'The final index at which the target is found.',
      'The number of middle elements inspected.',
    ],
  },
  referenceAnswer: {
    steps: [
      {
        iteration: 1,
        low: 0,
        high: 8,
        mid: 4,
        midValue: 23,
        decision: '31 is greater than 23. Discard the left half and set low = mid + 1 = 5.',
        outcome: 'go_right',
        nextLow: 5,
        nextHigh: 8,
      },
      {
        iteration: 2,
        low: 5,
        high: 8,
        mid: 6,
        midValue: 38,
        decision: '31 is smaller than 38. Discard the right half and set high = mid - 1 = 5.',
        outcome: 'go_left',
        nextLow: 5,
        nextHigh: 5,
      },
      {
        iteration: 3,
        low: 5,
        high: 5,
        mid: 5,
        midValue: 31,
        decision: '31 equals Array[5]. Target found at index 5.',
        outcome: 'found',
        nextLow: 5,
        nextHigh: 5,
      },
    ] as ReferenceStep[],
    targetElement: 31,
    foundIndex: 5,
    inspectedCount: 3,
    searchSuccessful: true,
    conciseExplanation:
      'Start with low = 0 and high = 8. Iteration 1 checks mid = floor((0 + 8) / 2) = 4, where Array[4] = 23; since 31 > 23, update low = 5. Iteration 2 checks mid = floor((5 + 8) / 2) = 6, where Array[6] = 38; since 31 < 38, update high = 5. Iteration 3 checks mid = floor((5 + 5) / 2) = 5, where Array[5] = 31. Target 31 is found at index 5 after inspecting 3 middle elements.',
  },
  evaluationCheckpoints: [
    'Why Binary Search requires sorted input.',
    'How the middle index is calculated.',
    'Why one half of the search range can be discarded.',
    'How low and high are updated.',
    'Why the algorithm terminates when the target is found or the search range becomes invalid.',
  ],
  codeTestCases: [
    {
      id: 1,
      input: [3, 8, 12, 17, 23, 31, 38, 42, 56],
      target: 31,
      expected: 5,
      label: 'Practice problem array (target in right half)',
    },
    {
      id: 2,
      input: [2, 5, 9, 14, 18, 21, 27],
      target: 2,
      expected: 0,
      label: 'Target at first index (left boundary)',
    },
    {
      id: 3,
      input: [2, 5, 9, 14, 18, 21, 27],
      target: 27,
      expected: 6,
      label: 'Target at last index (right boundary)',
    },
    {
      id: 4,
      input: [1, 4, 7, 10, 13],
      target: 6,
      expected: -1,
      label: 'Absent target (loop terminates with low > high)',
    },
    {
      id: 5,
      input: [],
      target: 9,
      expected: -1,
      label: 'Empty array edge case',
    },
    {
      id: 6,
      input: [8],
      target: 8,
      expected: 0,
      label: 'Single-element array match',
    },
  ] as CodeTestCase[],
} as const;
