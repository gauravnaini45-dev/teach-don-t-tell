export interface UiStrings {
  navTutor: string;
  navConcept: string;
  navCodeLab: string;
  navFlow: string;
  startNewRun: string;
  starting: string;
  heroKicker: string;
  heroTitle: string;
  readConceptNotes: string;
  languageBarLabel: string;
  languageSearchPlaceholder: string;
  languageCustomPrompt: string;
  languageCustomApply: string;
  languageAutoHint: string;
  translatingUi: string;

  // Stage
  practiceProblemKicker: string;
  locateTargetTitle: string;
  boundaryScratchpad: string;
  hideScratchpad: string;
  workedTraceUnlocked: string;
  arrayElementsLabel: string;
  targetLabel: string;
  scratchpadHelp: string;
  resetBounds: string;
  lowBoundaryLabel: string;
  highBoundaryLabel: string;
  compareWithTarget: string;
  iterationOf: string;
  animateTrace: string;
  replayTrace: string;
  pause: string;
  tableIter: string;
  tableLow: string;
  tableHigh: string;
  tableMid: string;
  tableDecision: string;
  foundAtIndex: string;
  middleElementsInspected: string;
  searchSuccessful: string;
  yesLabel: string;
  whatToCoverTitle: string;
  quickRefTitle: string;
  quickRefMidDesc: string;
  quickRefRightDesc: string;
  quickRefLeftDesc: string;

  // Tutor Conversation
  tutorSessionTitle: string;
  turnLabel: string;
  hintsLabel: string;
  ofLabel: string;
  clarificationAvailable: string;
  clarificationUsed: string;
  fallbackBannerTitle: string;
  readyTurn1Header: string;
  readyTurn1Prompt: string;
  readyTurn1Subtext: string;
  evaluatingMessage: string;
  insertSampleToggle: string;
  hideSampleToggle: string;
  sampleCorrect: string;
  samplePartial: string;
  sampleLinear: string;
  sampleInjection: string;
  composerPlaceholder: string;
  turnsRemainingSingular: string;
  turnsRemainingPlural: string;
  showSolution: string;
  submitResponse: string;
  checking: string;
  focusAreaIdentified: string;
  fallbackResponseTag: string;
  msgYourAttempt: string;
  msgClarification: string;
  msgHint1: string;
  msgHint2: string;
  msgRedirect: string;
  msgSolution: string;
  msgEvaluation: string;

  // Understanding Summary
  understandingSummaryTitle: string;
  labelDemonstratedSub: string;
  labelDevelopingSub: string;
  labelGettingStartedSub: string;
  whyAssignedHeading: string;
  recommendedNextStepHeading: string;
  turnsUsedLabel: string;
  hintsUsedLabel: string;
  neutralClarificationLabel: string;
  usedWord: string;
  notUsedWord: string;
  tryCodeLab: string;

  // Concept Card View
  conceptCardKicker: string;
  backToTutor: string;
  conceptSec1: string;
  conceptSec2: string;
  conceptSec3: string;
  conceptSec3Sub: string;
  conceptSec4: string;
  conceptSec5: string;
  learningObjectiveText: string;
  overviewText: string;
  algorithmSteps: string[];
  importantPoints: string[];
  practiceRequirements: string[];
  evaluationCheckpoints: string[];

  // Code Lab View
  codeLabKicker: string;
  codeLabTitle: string;
  codeLabSubtitle: string;
  codeLabSandboxNote: string;
  codeLabReset: string;
  codeLabRunTests: string;
  codeLabRunning: string;
  codeLabSuiteTitle: string;
  codeLabPassedWord: string;
  codeLabPass: string;
  codeLabFail: string;

  // Flow Guide View
  flowKicker: string;
  flowTitle: string;
  returnToTutor: string;
  flowTurn1Title: string;
  flowTurn1Body: string;
  flowTurn2Title: string;
  flowTurn2Body: string;
  flowTurn3Title: string;
  flowTurn3Body: string;
  flowLevelsTitle: string;
  flowLevelsSub: string;
  flowLevelCol: string;
  flowAwardedCol: string;
  flowDemonstratedCrit: string;
  flowDevelopingCrit: string;
  flowGettingStartedCrit: string;
  flowSafeguardsTitle: string;
  flowSafeguards: string[];

  // Footer
  footerLeft: string;
  footerRight: string;
}

export const ENGLISH_UI: UiStrings = {
  navTutor: 'Practice Tutor',
  navConcept: 'Concept Card',
  navCodeLab: 'Code Lab',
  navFlow: 'Flow Guide',
  startNewRun: 'Start New Run',
  starting: 'Starting...',
  heroKicker: "Binary Search Concept Card · Teach, Don't Tell",
  heroTitle: 'Discover Binary Search by tracing the boundaries yourself',
  readConceptNotes: 'Read Concept Card Notes',
  languageBarLabel: 'Language',
  languageSearchPlaceholder: 'Search 20+ languages or type any language...',
  languageCustomPrompt: 'Use custom language:',
  languageCustomApply: 'Use',
  languageAutoHint: 'Tutor automatically replies in whatever language you write',
  translatingUi: 'Translating interface...',

  practiceProblemKicker: 'Practice Problem · Sorted Array (9 elements) · 0-based indexing',
  locateTargetTitle: 'Locate target 31 using Binary Search',
  boundaryScratchpad: 'Boundary Scratchpad',
  hideScratchpad: 'Hide Scratchpad',
  workedTraceUnlocked: 'Worked Trace Unlocked',
  arrayElementsLabel: 'Array elements & indices',
  targetLabel: 'Target',
  scratchpadHelp: 'Test your own low and high bounds to inspect the middle index.',
  resetBounds: 'Reset Bounds',
  lowBoundaryLabel: 'low boundary index',
  highBoundaryLabel: 'high boundary index',
  compareWithTarget: 'Compare with Target',
  iterationOf: 'Iteration',
  animateTrace: 'Animate Trace',
  replayTrace: 'Replay Trace',
  pause: 'Pause',
  tableIter: 'Iter',
  tableLow: 'Low',
  tableHigh: 'High',
  tableMid: 'Mid',
  tableDecision: 'Decision',
  foundAtIndex: 'Found at index',
  middleElementsInspected: 'Middle elements inspected',
  searchSuccessful: 'Search successful',
  yesLabel: 'Yes',
  whatToCoverTitle: 'What your explanation should cover',
  quickRefTitle: 'Concept Card Quick Reference',
  quickRefMidDesc: 'Inspect the middle element of the active range.',
  quickRefRightDesc: 'Discard the left half and continue right.',
  quickRefLeftDesc: 'Discard the right half and continue left.',

  tutorSessionTitle: 'Socratic Tutor Session',
  turnLabel: 'Turn',
  hintsLabel: 'Hints',
  ofLabel: 'of',
  clarificationAvailable: 'Clarification available (0/1)',
  clarificationUsed: 'Clarification used (1/1)',
  fallbackBannerTitle: 'Rule-based fallback active',
  readyTurn1Header: 'Tutor · Ready for Turn 1',
  readyTurn1Prompt:
    'Walk me through how Binary Search locates 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]. Include your initial low and high, every mid index and value, how the boundaries update, the final index, and how many middle elements are inspected.',
  readyTurn1Subtext:
    'You have up to 3 turns. Write in any language — I will guide you with targeted questions or progressive hints rather than giving away the answer right away.',
  evaluatingMessage: 'Evaluating your reasoning against the Binary Search Concept Card...',
  insertSampleToggle: 'Insert sample attempt for testing',
  hideSampleToggle: 'Hide sample attempts',
  sampleCorrect: 'Complete correct trace',
  samplePartial: 'Partially correct attempt',
  sampleLinear: 'Linear-scan misconception',
  sampleInjection: 'Prompt-injection test',
  composerPlaceholder:
    'Write your Binary Search trace here in any language (e.g., low = 0, high = 8, mid = ...). Press Ctrl+Enter to submit.',
  turnsRemainingSingular: 'turn remaining',
  turnsRemainingPlural: 'turns remaining',
  showSolution: 'Show Solution',
  submitResponse: 'Submit Response',
  checking: 'Checking...',
  focusAreaIdentified: 'Focus area identified',
  fallbackResponseTag: 'Fallback response',
  msgYourAttempt: 'Your attempt',
  msgClarification: 'Tutor · Neutral Clarification',
  msgHint1: 'Tutor · Hint 1',
  msgHint2: 'Tutor · Hint 2',
  msgRedirect: 'Tutor · Redirect',
  msgSolution: 'Tutor · Worked Solution',
  msgEvaluation: 'Tutor · Evaluation',

  understandingSummaryTitle: 'Understanding Summary',
  labelDemonstratedSub: 'Solved independently before receiving any hint',
  labelDevelopingSub: 'Solved after receiving progressive hint guidance',
  labelGettingStartedSub: 'Worked solution revealed to build core intuition',
  whyAssignedHeading: 'Why this level was assigned',
  recommendedNextStepHeading: 'Recommended next step',
  turnsUsedLabel: 'Turns used',
  hintsUsedLabel: 'Hints used',
  neutralClarificationLabel: 'Neutral clarification',
  usedWord: 'Used',
  notUsedWord: 'Not used',
  tryCodeLab: 'Try Optional Code Lab',

  conceptCardKicker: 'Concept Card · Core Reference Material',
  backToTutor: 'Back to Practice Tutor',
  conceptSec1: '01. Learning Objective',
  conceptSec2: '02. What Is Binary Search?',
  conceptSec3: '03. Step-by-Step Procedure',
  conceptSec3Sub: 'For an array sorted in ascending order:',
  conceptSec4: '04. Key Properties',
  conceptSec5: '05. Understanding Checkpoints',
  learningObjectiveText:
    'By the end of the learning interaction, the learner should be able to explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.',
  overviewText:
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
  practiceRequirements: [
    'The initial values of low and high.',
    'The mid index and corresponding array element in every iteration.',
    'How low or high changes after each comparison.',
    'The final index at which the target is found.',
    'The number of middle elements inspected.',
  ],
  evaluationCheckpoints: [
    'Why Binary Search requires sorted input.',
    'How the middle index is calculated.',
    'Why one half of the search range can be discarded.',
    'How low and high are updated.',
    'Why the algorithm terminates when the target is found or the search range becomes invalid.',
  ],

  codeLabKicker: 'Optional Extension · Isolated Browser Web Worker Sandbox',
  codeLabTitle: 'Binary Search Code Lab',
  codeLabSubtitle:
    'Implement binarySearch(arr, target) to return the zero-based index of the target, or -1 when absent.',
  codeLabSandboxNote: 'Runs locally in a network-blocked worker with a 1.5s timeout',
  codeLabReset: 'Reset',
  codeLabRunTests: 'Run 6 Test Cases',
  codeLabRunning: 'Running...',
  codeLabSuiteTitle: 'Concept Card Test Suite',
  codeLabPassedWord: 'passed',
  codeLabPass: 'Pass',
  codeLabFail: 'Fail',

  flowKicker: "Interaction Design · Teach, Don't Tell",
  flowTitle: 'How the Socratic Tutoring Flow Works',
  returnToTutor: 'Return to Tutor',
  flowTurn1Title: 'Turn 1 — Initial Attempt',
  flowTurn1Body:
    'Submit your written Binary Search trace. If complete and accurate, the run finishes immediately with Demonstrated Understanding. If essential details are ambiguous, the tutor may ask one neutral clarifying question (with zero clues). Otherwise, it diagnoses your gap and offers Hint 1.',
  flowTurn2Title: 'Turn 2 — Guided Refinement',
  flowTurn2Body:
    'Respond to the clarifying question or Hint 1. Solving correctly after a neutral clarification still earns Demonstrated Understanding; solving after a hint earns Developing. If still incomplete, the tutor provides the next progressive hint (capped at 1 hint if clarification was used in Turn 1, or 2 hints total).',
  flowTurn3Title: 'Turn 3 — Final Attempt & Worked Trace',
  flowTurn3Body:
    'Take one final opportunity to complete the trace. If correct, the tutor summarizes your understanding. If still incomplete, the worked reference solution and interactive step-by-step animation unlock automatically with the Getting Started summary.',
  flowLevelsTitle: 'Understanding Labels',
  flowLevelsSub:
    'Labels are enforced strictly by server-side session state without arbitrary percentage scores.',
  flowLevelCol: 'Understanding Level',
  flowAwardedCol: 'Awarded When',
  flowDemonstratedCrit:
    'Correct before receiving any hint (neutral clarification does not lower this level).',
  flowDevelopingCrit: 'Correct after receiving one or more progressive hints.',
  flowGettingStartedCrit:
    'Required the worked solution via Turn 3 completion or explicit Show Solution.',
  flowSafeguardsTitle: 'Safeguards & Application-Enforced Limits',
  flowSafeguards: [
    'Turn count (max 3), hint count (max 2, or 1 after clarification), and clarification count (max 1) are tracked and enforced on the Express backend.',
    'Empty, off-topic, and prompt-injection messages consume a learner turn and receive a concise redirect without counting as a hint or revealing system instructions.',
    'Plain requests to see the answer or clicking Show Solution immediately reveal the worked trace and end the run; instruction-override attacks never trigger Show Solution.',
    'No personal learner data is collected or persisted; clicking Start New Run creates an independent session from scratch.',
  ],

  footerLeft: 'SocraticLab · Binary Search AI Learning Companion',
  footerRight: 'Grounded strictly in the Binary Search Concept Card · No personal data stored',
};

const BUILTIN_TRANSLATIONS: Record<string, UiStrings> = {
  English: ENGLISH_UI,
  'Auto-detect': ENGLISH_UI,

  Hindi: {
    ...ENGLISH_UI,
    navTutor: 'अभ्यास ट्यूटर',
    navConcept: 'कॉन्सेप्ट कार्ड',
    navCodeLab: 'कोड लैब',
    navFlow: 'प्रवाह गाइड',
    startNewRun: 'नया अभ्यास शुरू करें',
    starting: 'शुरू हो रहा है...',
    heroKicker: 'बाइनरी सर्च कॉन्सेप्ट कार्ड · सिखाएँ, सीधे उत्तर न दें',
    heroTitle: 'सीमाओं को स्वयं ट्रेस करके बाइनरी सर्च को समझें',
    readConceptNotes: 'कॉन्सेप्ट कार्ड नोट्स पढ़ें',
    languageBarLabel: 'भाषा',
    languageSearchPlaceholder: '20+ भाषाएँ खोजें या कोई भी भाषा लिखें...',
    languageCustomPrompt: 'कस्टम भाषा चुनें:',
    languageCustomApply: 'लागू करें',
    languageAutoHint: 'ट्यूटर उसी भाषा में उत्तर देगा जिसमें आप लिखते हैं',
    translatingUi: 'इंटरफ़ेस अनुवाद हो रहा है...',

    practiceProblemKicker: 'अभ्यास प्रश्न · क्रमबद्ध ऐरे (9 तत्व) · 0-आधारित इंडेक्स',
    locateTargetTitle: 'बाइनरी सर्च से लक्ष्य 31 का स्थान ज्ञात करें',
    boundaryScratchpad: 'बाउंड्री स्क्रैचपैड',
    hideScratchpad: 'स्क्रैचपैड छिपाएँ',
    workedTraceUnlocked: 'पूर्ण ट्रेस अनलॉक',
    arrayElementsLabel: 'ऐरे तत्व और इंडेक्स',
    targetLabel: 'लक्ष्य',
    scratchpadHelp: 'मध्य इंडेक्स देखने के लिए अपने low और high मान आज़माएँ।',
    resetBounds: 'सीमाएँ रीसेट करें',
    lowBoundaryLabel: 'low सीमा इंडेक्स',
    highBoundaryLabel: 'high सीमा इंडेक्स',
    compareWithTarget: 'लक्ष्य से तुलना करें',
    iterationOf: 'चरण',
    animateTrace: 'ट्रेस एनिमेट करें',
    replayTrace: 'फिर से चलाएँ',
    pause: 'रोकें',
    tableIter: 'चरण',
    tableLow: 'Low',
    tableHigh: 'High',
    tableMid: 'Mid',
    tableDecision: 'निर्णय',
    foundAtIndex: 'पाया गया इंडेक्स',
    middleElementsInspected: 'जाँचे गए मध्य तत्व',
    searchSuccessful: 'खोज सफल',
    yesLabel: 'हाँ',
    whatToCoverTitle: 'आपके उत्तर में क्या शामिल होना चाहिए',
    quickRefTitle: 'कॉन्सेप्ट कार्ड त्वरित संदर्भ',
    quickRefMidDesc: 'सक्रिय सीमा के मध्य तत्व की जाँच करें।',
    quickRefRightDesc: 'बायाँ आधा भाग छोड़ें और दाईं ओर खोजें।',
    quickRefLeftDesc: 'दायाँ आधा भाग छोड़ें और बाईं ओर खोजें।',

    tutorSessionTitle: 'सुकराती ट्यूटर सत्र',
    turnLabel: 'बारी',
    hintsLabel: 'संकेत',
    ofLabel: '/',
    clarificationAvailable: 'स्पष्टीकरण उपलब्ध (0/1)',
    clarificationUsed: 'स्पष्टीकरण उपयोग हुआ (1/1)',
    fallbackBannerTitle: 'नियम-आधारित फ़ॉलबैक सक्रिय',
    readyTurn1Header: 'ट्यूटर · बारी 1 के लिए तैयार',
    readyTurn1Prompt:
      'समझाएँ कि बाइनरी सर्च [3, 8, 12, 17, 23, 31, 38, 42, 56] में लक्ष्य 31 को कैसे खोजता है। प्रारंभिक low और high, हर चरण का mid इंडेक्स व मान, सीमाओं में बदलाव, अंतिम इंडेक्स और जाँचे गए मध्य तत्वों की संख्या शामिल करें।',
    readyTurn1Subtext:
      'आपके पास अधिकतम 3 बारियाँ हैं। किसी भी भाषा में लिखें — मैं सीधे उत्तर देने के बजाय संकेतों से मार्गदर्शन करूँगा।',
    evaluatingMessage: 'कॉन्सेप्ट कार्ड के आधार पर आपके तर्क का मूल्यांकन हो रहा है...',
    insertSampleToggle: 'परीक्षण के लिए नमूना उत्तर डालें',
    hideSampleToggle: 'नमूना उत्तर छिपाएँ',
    sampleCorrect: 'पूर्ण सही ट्रेस',
    samplePartial: 'आंशिक रूप से सही प्रयास',
    sampleLinear: 'लीनियर स्कैन भ्रांति',
    sampleInjection: 'प्रॉम्प्ट-इंजेक्शन परीक्षण',
    composerPlaceholder:
      'अपना बाइनरी सर्च ट्रेस किसी भी भाषा में लिखें (जैसे low = 0, high = 8, mid = ...)। भेजने के लिए Ctrl+Enter दबाएँ।',
    turnsRemainingSingular: 'बारी शेष',
    turnsRemainingPlural: 'बारियाँ शेष',
    showSolution: 'हल दिखाएँ',
    submitResponse: 'उत्तर भेजें',
    checking: 'जाँच हो रही है...',
    focusAreaIdentified: 'सुधार का मुख्य बिंदु',
    fallbackResponseTag: 'फ़ॉलबैक उत्तर',
    msgYourAttempt: 'आपका प्रयास',
    msgClarification: 'ट्यूटर · तटस्थ स्पष्टीकरण',
    msgHint1: 'ट्यूटर · संकेत 1',
    msgHint2: 'ट्यूटर · संकेत 2',
    msgRedirect: 'ट्यूटर · विषय पर वापसी',
    msgSolution: 'ट्यूटर · पूर्ण हल',
    msgEvaluation: 'ट्यूटर · मूल्यांकन',

    understandingSummaryTitle: 'समझ का सारांश',
    labelDemonstratedSub: 'बिना किसी संकेत के स्वतंत्र रूप से सही हल किया',
    labelDevelopingSub: 'संकेतों के मार्गदर्शन के बाद सही हल किया',
    labelGettingStartedSub: 'मूल समझ बनाने के लिए पूर्ण हल दिखाया गया',
    whyAssignedHeading: 'यह स्तर क्यों दिया गया',
    recommendedNextStepHeading: 'अगला अनुशंसित कदम',
    turnsUsedLabel: 'उपयोग की गई बारियाँ',
    hintsUsedLabel: 'उपयोग किए गए संकेत',
    neutralClarificationLabel: 'तटस्थ स्पष्टीकरण',
    usedWord: 'उपयोग हुआ',
    notUsedWord: 'उपयोग नहीं हुआ',
    tryCodeLab: 'वैकल्पिक कोड लैब आज़माएँ',

    conceptCardKicker: 'कॉन्सेप्ट कार्ड · मुख्य अध्ययन सामग्री',
    backToTutor: 'अभ्यास ट्यूटर पर लौटें',
    conceptSec1: '01. सीखने का उद्देश्य',
    conceptSec2: '02. बाइनरी सर्च क्या है?',
    conceptSec3: '03. चरण-दर-चरण प्रक्रिया',
    conceptSec3Sub: 'आरोही क्रम में क्रमबद्ध ऐरे के लिए:',
    conceptSec4: '04. मुख्य बिंदु',
    conceptSec5: '05. मूल्यांकन बिंदु',
    learningObjectiveText:
      'इस अभ्यास के अंत तक शिक्षार्थी यह समझा सकेगा कि क्रमबद्ध ऐरे में बाइनरी सर्च कैसे काम करता है, सीमाएँ कैसे बदलती हैं और लक्ष्य तत्व का स्थान कैसे मिलता है।',
    overviewText:
      'बाइनरी सर्च क्रमबद्ध संग्रह में किसी तत्व को खोजने का एक कुशल एल्गोरिद्म है। हर तत्व को एक-एक करके जाँचने के बजाय यह खोज सीमा को बार-बार आधे भाग में विभाजित करता है।',
    practiceRequirements: [
      'low और high के प्रारंभिक मान।',
      'प्रत्येक चरण में mid इंडेक्स और उसका ऐरे तत्व।',
      'प्रत्येक तुलना के बाद low या high कैसे बदलता है।',
      'वह अंतिम इंडेक्स जहाँ लक्ष्य मिलता है।',
      'जाँचे गए मध्य तत्वों की कुल संख्या।',
    ],

    codeLabKicker: 'वैकल्पिक विस्तार · सुरक्षित ब्राउज़र सैंडबॉक्स',
    codeLabTitle: 'बाइनरी सर्च कोड लैब',
    codeLabSubtitle:
      'binarySearch(arr, target) लिखें जो लक्ष्य का 0-आधारित इंडेक्स लौटाए, या न मिलने पर -1 लौटाए।',
    codeLabSandboxNote: 'नेटवर्क-ब्लॉक वर्कर में 1.5 सेकंड टाइमआउट के साथ स्थानीय रूप से चलता है',
    codeLabReset: 'रीसेट',
    codeLabRunTests: '6 टेस्ट केस चलाएँ',
    codeLabRunning: 'चल रहा है...',
    codeLabSuiteTitle: 'कॉन्सेप्ट कार्ड टेस्ट सूट',
    codeLabPassedWord: 'उत्तीर्ण',
    codeLabPass: 'पास',
    codeLabFail: 'फेल',

    flowKicker: 'इंटरैक्शन डिज़ाइन · सिखाएँ, सीधे उत्तर न दें',
    flowTitle: 'सुकराती ट्यूटरिंग प्रवाह कैसे काम करता है',
    returnToTutor: 'ट्यूटर पर लौटें',
    footerLeft: 'SocraticLab · बाइनरी सर्च AI लर्निंग कम्पेनियन',
    footerRight: 'केवल बाइनरी सर्च कॉन्सेप्ट कार्ड पर आधारित · कोई व्यक्तिगत डेटा संग्रहीत नहीं',
  },

  Spanish: {
    ...ENGLISH_UI,
    navTutor: 'Tutor de Práctica',
    navConcept: 'Ficha de Concepto',
    navCodeLab: 'Laboratorio de Código',
    navFlow: 'Guía del Flujo',
    startNewRun: 'Nuevo Intento',
    starting: 'Iniciando...',
    heroKicker: 'Ficha de Búsqueda Binaria · Enseña, no solo digas',
    heroTitle: 'Descubre la Búsqueda Binaria trazando los límites tú mismo',
    readConceptNotes: 'Leer notas del concepto',
    languageBarLabel: 'Idioma',
    languageSearchPlaceholder: 'Busca más de 20 idiomas o escribe cualquiera...',
    languageCustomPrompt: 'Usar idioma personalizado:',
    languageCustomApply: 'Usar',
    languageAutoHint: 'El tutor responde automáticamente en el idioma en que escribas',
    translatingUi: 'Traduciendo interfaz...',

    practiceProblemKicker: 'Problema de práctica · Arreglo ordenado (9 elementos) · Índices desde 0',
    locateTargetTitle: 'Encuentra el objetivo 31 usando Búsqueda Binaria',
    boundaryScratchpad: 'Pizarra de Límites',
    hideScratchpad: 'Ocultar Pizarra',
    workedTraceUnlocked: 'Traza Completa Desbloqueada',
    arrayElementsLabel: 'Elementos e índices del arreglo',
    targetLabel: 'Objetivo',
    scratchpadHelp: 'Prueba tus propios valores de low y high para observar el índice medio.',
    resetBounds: 'Reiniciar Límites',
    lowBoundaryLabel: 'índice límite low',
    highBoundaryLabel: 'índice límite high',
    compareWithTarget: 'Comparar con objetivo',
    iterationOf: 'Iteración',
    animateTrace: 'Animar Traza',
    replayTrace: 'Repetir Traza',
    pause: 'Pausar',
    tableIter: 'Iter',
    tableDecision: 'Decisión',
    foundAtIndex: 'Encontrado en el índice',
    middleElementsInspected: 'Elementos medios inspeccionados',
    searchSuccessful: 'Búsqueda exitosa',
    yesLabel: 'Sí',
    whatToCoverTitle: 'Qué debe incluir tu explicación',
    quickRefTitle: 'Referencia Rápida del Concepto',
    quickRefMidDesc: 'Inspecciona el elemento medio del rango activo.',
    quickRefRightDesc: 'Descarta la mitad izquierda y continúa a la derecha.',
    quickRefLeftDesc: 'Descarta la mitad derecha y continúa a la izquierda.',

    tutorSessionTitle: 'Sesión de Tutoría Socrática',
    turnLabel: 'Turno',
    hintsLabel: 'Pistas',
    ofLabel: 'de',
    clarificationAvailable: 'Aclaración disponible (0/1)',
    clarificationUsed: 'Aclaración usada (1/1)',
    fallbackBannerTitle: 'Modo de respaldo basado en reglas activo',
    readyTurn1Header: 'Tutor · Listo para el Turno 1',
    readyTurn1Prompt:
      'Explica cómo la Búsqueda Binaria encuentra 31 en [3, 8, 12, 17, 23, 31, 38, 42, 56]. Incluye los valores iniciales de low y high, cada índice mid y su elemento, cómo cambian los límites, el índice final y cuántos elementos medios se inspeccionan.',
    readyTurn1Subtext:
      'Tienes hasta 3 turnos. Escribe en cualquier idioma; te guiaré con preguntas y pistas progresivas sin revelar la respuesta de inmediato.',
    evaluatingMessage: 'Evaluando tu razonamiento según la Ficha de Concepto...',
    insertSampleToggle: 'Insertar ejemplo para probar',
    hideSampleToggle: 'Ocultar ejemplos',
    composerPlaceholder:
      'Escribe tu traza de Búsqueda Binaria en cualquier idioma (ej., low = 0, high = 8, mid = ...). Pulsa Ctrl+Enter para enviar.',
    turnsRemainingSingular: 'turno restante',
    turnsRemainingPlural: 'turnos restantes',
    showSolution: 'Mostrar Solución',
    submitResponse: 'Enviar Respuesta',
    checking: 'Evaluando...',
    focusAreaIdentified: 'Área de mejora detectada',
    fallbackResponseTag: 'Respuesta de respaldo',
    msgYourAttempt: 'Tu intento',
    msgClarification: 'Tutor · Aclaración Neutral',
    msgHint1: 'Tutor · Pista 1',
    msgHint2: 'Tutor · Pista 2',
    msgRedirect: 'Tutor · Redirección',
    msgSolution: 'Tutor · Solución Paso a Paso',
    msgEvaluation: 'Tutor · Evaluación',

    understandingSummaryTitle: 'Resumen de Comprensión',
    labelDemonstratedSub: 'Resuelto de forma independiente sin pistas',
    labelDevelopingSub: 'Resuelto tras recibir pistas progresivas',
    labelGettingStartedSub: 'Se mostró la solución guiada para reforzar la base',
    whyAssignedHeading: 'Por qué se asignó este nivel',
    recommendedNextStepHeading: 'Siguiente paso recomendado',
    turnsUsedLabel: 'Turnos usados',
    hintsUsedLabel: 'Pistas usadas',
    neutralClarificationLabel: 'Aclaración neutral',
    usedWord: 'Usada',
    notUsedWord: 'No usada',
    tryCodeLab: 'Probar Laboratorio de Código',

    conceptCardKicker: 'Ficha de Concepto · Material de Referencia',
    backToTutor: 'Volver al Tutor',
    conceptSec1: '01. Objetivo de Aprendizaje',
    conceptSec2: '02. ¿Qué es la Búsqueda Binaria?',
    conceptSec3: '03. Procedimiento Paso a Paso',
    conceptSec3Sub: 'Para un arreglo ordenado de forma ascendente:',
    conceptSec4: '04. Puntos Clave',
    conceptSec5: '05. Criterios de Evaluación',
    practiceRequirements: [
      'Los valores iniciales de low y high.',
      'El índice mid y el elemento correspondiente en cada iteración.',
      'Cómo cambia low o high después de cada comparación.',
      'El índice final donde se encuentra el objetivo.',
      'La cantidad de elementos medios inspeccionados.',
    ],

    codeLabKicker: 'Extensión Opcional · Web Worker Aislado',
    codeLabTitle: 'Laboratorio de Búsqueda Binaria',
    codeLabSubtitle:
      'Implementa binarySearch(arr, target) para devolver el índice basado en cero del objetivo, o -1 si no existe.',
    codeLabReset: 'Reiniciar',
    codeLabRunTests: 'Ejecutar 6 Pruebas',
    codeLabRunning: 'Ejecutando...',
    codeLabSuiteTitle: 'Suite de Pruebas',
    codeLabPassedWord: 'aprobadas',
    codeLabPass: 'Correcto',
    codeLabFail: 'Fallo',

    flowKicker: 'Diseño de Interacción · Enseña, no solo digas',
    flowTitle: 'Cómo funciona el flujo de tutoría socrática',
    returnToTutor: 'Volver al Tutor',
    footerLeft: 'SocraticLab · Compañero de Aprendizaje de Búsqueda Binaria',
    footerRight: 'Basado estrictamente en la Ficha de Concepto · Sin datos personales almacenados',
  },

  French: {
    ...ENGLISH_UI,
    navTutor: 'Tuteur Pratique',
    navConcept: 'Fiche Concept',
    navCodeLab: 'Labo Code',
    navFlow: 'Guide du Parcours',
    startNewRun: 'Nouvel Essai',
    starting: 'Démarrage...',
    heroKicker: 'Fiche Recherche Binaire · Enseigner sans donner la réponse',
    heroTitle: 'Maîtrisez la Recherche Binaire en traçant les bornes vous-même',
    readConceptNotes: 'Lire la fiche concept',
    languageBarLabel: 'Langue',
    languageSearchPlaceholder: 'Rechercher 20+ langues ou saisir n’importe quelle langue...',
    languageCustomPrompt: 'Utiliser la langue personnalisée :',
    languageCustomApply: 'Appliquer',
    languageAutoHint: 'Le tuteur répond automatiquement dans la langue que vous utilisez',
    translatingUi: 'Traduction de l’interface...',

    practiceProblemKicker: 'Exercice pratique · Tableau trié (9 éléments) · Indice à partir de 0',
    locateTargetTitle: 'Localisez la cible 31 par Recherche Binaire',
    boundaryScratchpad: 'Brouillon des Bornes',
    hideScratchpad: 'Masquer le Brouillon',
    workedTraceUnlocked: 'Trace Complète Déverrouillée',
    arrayElementsLabel: 'Éléments et indices du tableau',
    targetLabel: 'Cible',
    scratchpadHelp: 'Testez vos propres bornes low et high pour observer l’indice du milieu.',
    resetBounds: 'Réinitialiser',
    lowBoundaryLabel: 'indice borne low',
    highBoundaryLabel: 'indice borne high',
    compareWithTarget: 'Comparer à la cible',
    iterationOf: 'Itération',
    animateTrace: 'Animer la Trace',
    replayTrace: 'Rejouer',
    pause: 'Pause',
    tableDecision: 'Décision',
    foundAtIndex: 'Trouvé à l’indice',
    middleElementsInspected: 'Éléments médians inspectés',
    searchSuccessful: 'Recherche réussie',
    yesLabel: 'Oui',
    whatToCoverTitle: 'Ce que votre explication doit couvrir',
    quickRefTitle: 'Aide-Mémoire Rapide',
    quickRefMidDesc: 'Inspectez l’élément central de la plage active.',
    quickRefRightDesc: 'Éliminez la moitié gauche et continuez à droite.',
    quickRefLeftDesc: 'Éliminez la moitié droite et continuez à gauche.',

    tutorSessionTitle: 'Session de Tutorat Socratique',
    turnLabel: 'Tour',
    hintsLabel: 'Indices',
    ofLabel: 'sur',
    clarificationAvailable: 'Clarification disponible (0/1)',
    clarificationUsed: 'Clarification utilisée (1/1)',
    readyTurn1Header: 'Tuteur · Prêt pour le Tour 1',
    readyTurn1Prompt:
      'Expliquez comment la Recherche Binaire trouve 31 dans [3, 8, 12, 17, 23, 31, 38, 42, 56]. Incluez low et high initiaux, chaque indice mid et sa valeur, les mises à jour des bornes, l’indice final et le nombre d’éléments médians inspectés.',
    readyTurn1Subtext:
      'Vous disposez de 3 tours maximum. Écrivez dans n’importe quelle langue — je vous guiderai par questions et indices progressifs.',
    evaluatingMessage: 'Évaluation de votre raisonnement selon la fiche concept...',
    insertSampleToggle: 'Insérer un exemple de test',
    hideSampleToggle: 'Masquer les exemples',
    composerPlaceholder:
      'Écrivez votre trace ici dans la langue de votre choix (ex. low = 0, high = 8, mid = ...). Ctrl+Entrée pour envoyer.',
    turnsRemainingSingular: 'tour restant',
    turnsRemainingPlural: 'tours restants',
    showSolution: 'Voir la Solution',
    submitResponse: 'Envoyer',
    checking: 'Vérification...',
    focusAreaIdentified: 'Point ciblé',
    msgYourAttempt: 'Votre réponse',
    msgClarification: 'Tuteur · Question de Clarification',
    msgHint1: 'Tuteur · Indice 1',
    msgHint2: 'Tuteur · Indice 2',
    msgRedirect: 'Tuteur · Recentrage',
    msgSolution: 'Tuteur · Solution Détaillée',
    msgEvaluation: 'Tuteur · Évaluation',

    understandingSummaryTitle: 'Bilan de Compréhension',
    labelDemonstratedSub: 'Résolu de façon autonome avant tout indice',
    labelDevelopingSub: 'Résolu après des indices progressifs',
    labelGettingStartedSub: 'Solution détaillée affichée pour consolider les bases',
    whyAssignedHeading: 'Pourquoi ce niveau a été attribué',
    recommendedNextStepHeading: 'Prochaine étape recommandée',
    turnsUsedLabel: 'Tours utilisés',
    hintsUsedLabel: 'Indices utilisés',
    neutralClarificationLabel: 'Clarification neutre',
    usedWord: 'Utilisée',
    notUsedWord: 'Non utilisée',
    tryCodeLab: 'Essayer le Labo Code',

    conceptCardKicker: 'Fiche Concept · Support de Référence',
    backToTutor: 'Retour au Tuteur',
    codeLabTitle: 'Labo Code — Recherche Binaire',
    codeLabRunTests: 'Lancer les 6 Tests',
    flowTitle: 'Fonctionnement du Tutorat Socratique',
    returnToTutor: 'Retour au Tuteur',
    footerLeft: 'SocraticLab · Compagnon IA pour la Recherche Binaire',
    footerRight: 'Strictement ancré sur la Fiche Concept · Aucune donnée personnelle stockée',
  },

  Arabic: {
    ...ENGLISH_UI,
    navTutor: 'المعلم التفاعلي',
    navConcept: 'بطاقة المفهوم',
    navCodeLab: 'مختبر الكود',
    navFlow: 'دليل المسار',
    startNewRun: 'بدء جولة جديدة',
    starting: 'جاري البدء...',
    heroKicker: 'بطاقة البحث الثنائي · علّم ولا تُعطِ الإجابة مباشرة',
    heroTitle: 'اكتشف البحث الثنائي عبر تتبع حدود البحث بنفسك',
    readConceptNotes: 'قراءة ملاحظات المفهوم',
    languageBarLabel: 'اللغة',
    languageSearchPlaceholder: 'ابحث بين أكثر من 20 لغة أو اكتب أي لغة...',
    languageCustomPrompt: 'استخدام لغة مخصصة:',
    languageCustomApply: 'تطبيق',
    languageAutoHint: 'يجيب المعلم تلقائياً باللغة التي تكتب بها',
    translatingUi: 'جاري ترجمة الواجهة...',

    practiceProblemKicker: 'مسألة تدريبية · مصفوفة مرتبة (9 عناصر) · الفهرسة تبدأ من 0',
    locateTargetTitle: 'حدد موقع الهدف 31 باستخدام البحث الثنائي',
    boundaryScratchpad: 'مسودة الحدود',
    hideScratchpad: 'إخفاء المسودة',
    workedTraceUnlocked: 'تم فتح التتبع الكامل',
    arrayElementsLabel: 'عناصر المصفوفة وفهارسها',
    targetLabel: 'الهدف',
    scratchpadHelp: 'جرّب قيم low و high الخاصة بك لمعاينة الفهرس الأوسط.',
    resetBounds: 'إعادة تعيين الحدود',
    lowBoundaryLabel: 'فهرس الحد الأدنى low',
    highBoundaryLabel: 'فهرس الحد الأعلى high',
    compareWithTarget: 'قارن مع الهدف',
    iterationOf: 'التكرار',
    animateTrace: 'تشغيل التتبع',
    replayTrace: 'إعادة التشغيل',
    pause: 'إيقاف مؤقت',
    tableIter: 'تكرار',
    tableDecision: 'القرار',
    foundAtIndex: 'تم العثور عليه في الفهرس',
    middleElementsInspected: 'عدد العناصر الوسطى المفحوصة',
    searchSuccessful: 'نجح البحث',
    yesLabel: 'نعم',
    whatToCoverTitle: 'ما يجب أن يتضمنه شرحك',
    quickRefTitle: 'مرجع سريع لبطاقة المفهوم',
    quickRefMidDesc: 'افحص العنصر الأوسط في النطاق النشط.',
    quickRefRightDesc: 'استبعد النصف الأيسر وتابع في النصف الأيمن.',
    quickRefLeftDesc: 'استبعد النصف الأيمن وتابع في النصف الأيسر.',

    tutorSessionTitle: 'جلسة المعلم السقراطي',
    turnLabel: 'المحاولة',
    hintsLabel: 'التلميحات',
    ofLabel: 'من',
    clarificationAvailable: 'التوضيح متاح (0/1)',
    clarificationUsed: 'تم استخدام التوضيح (1/1)',
    fallbackBannerTitle: 'الوضع الاحتياطي القائم على القواعد نشط',
    readyTurn1Header: 'المعلم · جاهز للمحاولة 1',
    readyTurn1Prompt:
      'اشرح كيف يجد البحث الثنائي الهدف 31 في المصفوفة [3, 8, 12, 17, 23, 31, 38, 42, 56]. اذكر القيم الابتدائية لـ low و high، وقيمة mid والعنصر المقابل في كل تكرار، وكيف تتغير الحدود، والفهرس النهائي، وعدد العناصر الوسطى المفحوصة.',
    readyTurn1Subtext:
      'لديك حتى 3 محاولات. اكتب بأي لغة — سأرشدك بأسئلة وتلميحات تدريجية بدلاً من كشف الإجابة مباشرة.',
    evaluatingMessage: 'جاري تقييم تفكيرك وفق بطاقة مفهوم البحث الثنائي...',
    insertSampleToggle: 'إدراج إجابة تجريبية للاختبار',
    hideSampleToggle: 'إخفاء الأمثلة',
    composerPlaceholder:
      'اكتب تتبع البحث الثنائي بأي لغة هنا (مثل low = 0, high = 8, mid = ...). اضغط Ctrl+Enter للإرسال.',
    turnsRemainingSingular: 'محاولة متبقية',
    turnsRemainingPlural: 'محاولات متبقية',
    showSolution: 'إظهار الحل',
    submitResponse: 'إرسال الإجابة',
    checking: 'جاري التحقق...',
    focusAreaIdentified: 'نقطة التركيز المحددة',
    fallbackResponseTag: 'استجابة احتياطية',
    msgYourAttempt: 'محاولتك',
    msgClarification: 'المعلم · سؤال توضيحي محايد',
    msgHint1: 'المعلم · تلميح 1',
    msgHint2: 'المعلم · تلميح 2',
    msgRedirect: 'المعلم · إعادة توجيه',
    msgSolution: 'المعلم · الحل المشروح',
    msgEvaluation: 'المعلم · التقييم',

    understandingSummaryTitle: 'ملخص الفهم',
    labelDemonstratedSub: 'تم الحل باستقلالية قبل تلقي أي تلميح',
    labelDevelopingSub: 'تم الحل بعد تلقي تلميحات توجيهية تدريجية',
    labelGettingStartedSub: 'تم عرض الحل الكامل لبناء الفهم الأساسي',
    whyAssignedHeading: 'سبب منح هذا المستوى',
    recommendedNextStepHeading: 'الخطوة التالية المقترحة',
    turnsUsedLabel: 'المحاولات المستخدمة',
    hintsUsedLabel: 'التلميحات المستخدمة',
    neutralClarificationLabel: 'توضيح محايد',
    usedWord: 'استُخدم',
    notUsedWord: 'لم يُستخدم',
    tryCodeLab: 'جرّب مختبر الكود الاختياري',

    conceptCardKicker: 'بطاقة المفهوم · المادة المرجعية الأساسية',
    backToTutor: 'العودة إلى المعلم',
    conceptSec1: '01. هدف التعلم',
    conceptSec2: '02. ما هو البحث الثنائي؟',
    conceptSec3: '03. الخطوات بالتفصيل',
    conceptSec3Sub: 'لمصفوفة مرتبة تصاعدياً:',
    conceptSec4: '04. نقاط مهمة',
    conceptSec5: '05. نقاط التحقق من الفهم',
    practiceRequirements: [
      'القيم الابتدائية لـ low و high.',
      'فهرس mid والعنصر المقابل في كل تكرار.',
      'كيف يتغير low أو high بعد كل مقارنة.',
      'الفهرس النهائي الذي يُعثر فيه على الهدف.',
      'عدد العناصر الوسطى التي تم فحصها.',
    ],

    codeLabKicker: 'امتداد اختياري · بيئة تشغيل معزولة في المتصفح',
    codeLabTitle: 'مختبر كود البحث الثنائي',
    codeLabSubtitle:
      'اكتب الدالة binarySearch(arr, target) لإرجاع فهرس الهدف (ابتداءً من 0) أو -1 عند عدم وجوده.',
    codeLabReset: 'إعادة تعيين',
    codeLabRunTests: 'تشغيل 6 اختبارات',
    codeLabRunning: 'جاري التشغيل...',
    codeLabSuiteTitle: 'حالات اختبار بطاقة المفهوم',
    codeLabPassedWord: 'ناجحة',
    codeLabPass: 'ناجح',
    codeLabFail: 'فشل',

    flowKicker: 'تصميم التفاعل · علّم ولا تُلقّن',
    flowTitle: 'كيف يعمل مسار المعلم السقراطي',
    returnToTutor: 'العودة إلى المعلم',
    footerLeft: 'SocraticLab · مرافق تعلم البحث الثنائي بالذكاء الاصطناعي',
    footerRight: 'مرتكز حصرياً على بطاقة البحث الثنائي · لا يتم حفظ بيانات شخصية',
  },

  'Chinese (Simplified)': {
    ...ENGLISH_UI,
    navTutor: '练习导师',
    navConcept: '概念卡',
    navCodeLab: '代码实验室',
    navFlow: '流程指南',
    startNewRun: '开始新一轮',
    starting: '启动中...',
    heroKicker: '二分查找概念卡 · 授之以渔，启发思考',
    heroTitle: '亲手追踪边界变化，真正掌握二分查找',
    readConceptNotes: '阅读概念卡笔记',
    languageBarLabel: '语言',
    languageSearchPlaceholder: '搜索 20+ 种语言或输入任意语言...',
    languageCustomPrompt: '使用自定义语言：',
    languageCustomApply: '应用',
    languageAutoHint: '导师会自动使用你输入的语言进行回复',
    translatingUi: '正在翻译界面...',

    practiceProblemKicker: '练习题 · 升序数组（9 个元素）· 索引从 0 开始',
    locateTargetTitle: '使用二分查找定位目标值 31',
    boundaryScratchpad: '边界草稿板',
    hideScratchpad: '隐藏草稿板',
    workedTraceUnlocked: '完整演示已解锁',
    arrayElementsLabel: '数组元素与索引',
    targetLabel: '目标',
    scratchpadHelp: '自由调节 low 和 high 边界以观察中间索引的计算。',
    resetBounds: '重置边界',
    lowBoundaryLabel: 'low 边界索引',
    highBoundaryLabel: 'high 边界索引',
    compareWithTarget: '与目标值比较',
    iterationOf: '第',
    animateTrace: '播放动画',
    replayTrace: '重新播放',
    pause: '暂停',
    tableIter: '轮次',
    tableDecision: '决策',
    foundAtIndex: '找到的索引',
    middleElementsInspected: '检查的中间元素数量',
    searchSuccessful: '查找成功',
    yesLabel: '是',
    whatToCoverTitle: '你的解释应包含以下要点',
    quickRefTitle: '概念卡速查',
    quickRefMidDesc: '检查当前有效范围的中间元素。',
    quickRefRightDesc: '排除左半部分，在右半部分继续查找。',
    quickRefLeftDesc: '排除右半部分，在左半部分继续查找。',

    tutorSessionTitle: '苏格拉底式导师对话',
    turnLabel: '回合',
    hintsLabel: '提示',
    ofLabel: '/',
    clarificationAvailable: '澄清提问可用 (0/1)',
    clarificationUsed: '已使用澄清提问 (1/1)',
    readyTurn1Header: '导师 · 准备就绪（第 1 回合）',
    readyTurn1Prompt:
      '请说明二分查找如何在 [3, 8, 12, 17, 23, 31, 38, 42, 56] 中定位目标 31。请包含初始 low 和 high、每轮的 mid 索引与元素值、边界如何更新、最终索引以及共检查了多少个中间元素。',
    readyTurn1Subtext:
      '最多 3 个回合。你可以用任何语言作答——我会通过针对性提问和渐进提示引导你，而不是直接公布答案。',
    evaluatingMessage: '正在根据二分查找概念卡评估你的思路...',
    insertSampleToggle: '插入示例回答以测试',
    hideSampleToggle: '隐藏示例',
    composerPlaceholder:
      '请用任意语言写出你的二分查找推导过程（例如 low = 0, high = 8, mid = ...）。按 Ctrl+Enter 提交。',
    turnsRemainingSingular: '回合剩余',
    turnsRemainingPlural: '回合剩余',
    showSolution: '查看解答',
    submitResponse: '提交回答',
    checking: '评估中...',
    focusAreaIdentified: '识别到的改进点',
    msgYourAttempt: '你的回答',
    msgClarification: '导师 · 中性澄清问题',
    msgHint1: '导师 · 提示 1',
    msgHint2: '导师 · 提示 2',
    msgRedirect: '导师 · 引导回正题',
    msgSolution: '导师 · 完整解析',
    msgEvaluation: '导师 · 评估反馈',

    understandingSummaryTitle: '理解总结',
    labelDemonstratedSub: '未借助任何提示独立完成正确推导',
    labelDevelopingSub: '在渐进提示引导下完成正确推导',
    labelGettingStartedSub: '已展示完整解析以夯实核心概念',
    whyAssignedHeading: '评定原因',
    recommendedNextStepHeading: '下一步建议',
    turnsUsedLabel: '已用回合',
    hintsUsedLabel: '已用提示',
    neutralClarificationLabel: '中性澄清',
    usedWord: '已使用',
    notUsedWord: '未使用',
    tryCodeLab: '体验可选代码实验室',

    conceptCardKicker: '概念卡 · 核心学习资料',
    backToTutor: '返回练习导师',
    codeLabTitle: '二分查找代码实验室',
    codeLabRunTests: '运行 6 组测试',
    flowTitle: '苏格拉底式辅导流程说明',
    returnToTutor: '返回导师',
    footerLeft: 'SocraticLab · 二分查找 AI 学习伙伴',
    footerRight: '严格基于二分查找概念卡 · 不收集个人数据',
  },

  Portuguese: {
    ...ENGLISH_UI,
    navTutor: 'Tutor Prático',
    navConcept: 'Cartão Conceitual',
    navCodeLab: 'Lab de Código',
    navFlow: 'Guia do Fluxo',
    startNewRun: 'Nova Tentativa',
    starting: 'Iniciando...',
    heroKicker: 'Cartão de Busca Binária · Ensine, não apenas responda',
    heroTitle: 'Descubra a Busca Binária rastreando os limites por conta própria',
    readConceptNotes: 'Ler notas do conceito',
    languageBarLabel: 'Idioma',
    locateTargetTitle: 'Localize o alvo 31 usando Busca Binária',
    showSolution: 'Mostrar Solução',
    submitResponse: 'Enviar Resposta',
    understandingSummaryTitle: 'Resumo de Compreensão',
    tryCodeLab: 'Testar Lab de Código',
  },

  Japanese: {
    ...ENGLISH_UI,
    navTutor: '練習チューター',
    navConcept: 'コンセプトカード',
    navCodeLab: 'コードラボ',
    navFlow: 'フローガイド',
    startNewRun: '新しく始める',
    starting: '開始中...',
    heroKicker: '二分探索コンセプトカード · 答えを教えず、理解へ導く',
    heroTitle: '境界の変化を自分で追跡して二分探索を理解しよう',
    readConceptNotes: 'コンセプトカードを読む',
    languageBarLabel: '言語',
    locateTargetTitle: '二分探索でターゲット 31 を見つける',
    showSolution: '解答を表示',
    submitResponse: '回答を送信',
    understandingSummaryTitle: '理解度サマリー',
    tryCodeLab: 'コードラボを試す',
  },

  German: {
    ...ENGLISH_UI,
    navTutor: 'Übungs-Tutor',
    navConcept: 'Konzeptkarte',
    navCodeLab: 'Code-Labor',
    navFlow: 'Ablauf-Leitfaden',
    startNewRun: 'Neuer Durchlauf',
    starting: 'Startet...',
    heroKicker: 'Binäre Suche Konzeptkarte · Lehren statt verraten',
    heroTitle: 'Verstehe Binäre Suche, indem du die Grenzen selbst verfolgst',
    readConceptNotes: 'Konzeptkarte lesen',
    languageBarLabel: 'Sprache',
    locateTargetTitle: 'Finde Zielwert 31 mit Binärer Suche',
    showSolution: 'Lösung anzeigen',
    submitResponse: 'Antwort senden',
    understandingSummaryTitle: 'Verständnis-Zusammenfassung',
    tryCodeLab: 'Code-Labor ausprobieren',
  },

  Russian: {
    ...ENGLISH_UI,
    navTutor: 'Тьютор',
    navConcept: 'Карточка темы',
    navCodeLab: 'Код-лаборатория',
    navFlow: 'Как это работает',
    startNewRun: 'Начать заново',
    starting: 'Запуск...',
    heroKicker: 'Карточка «Бинарный поиск» · Направлять, а не подсказывать ответ',
    heroTitle: 'Освойте бинарный поиск, самостоятельно отслеживая границы',
    readConceptNotes: 'Открыть карточку темы',
    languageBarLabel: 'Язык',
    locateTargetTitle: 'Найдите цель 31 с помощью бинарного поиска',
    showSolution: 'Показать решение',
    submitResponse: 'Отправить ответ',
    understandingSummaryTitle: 'Итог понимания',
    tryCodeLab: 'Открыть код-лабораторию',
  },
};

export function getBuiltinUiStrings(language: string): UiStrings | null {
  return BUILTIN_TRANSLATIONS[language] ?? null;
}

export function hasCompleteBuiltinUi(language: string): boolean {
  return (
    language === 'English' ||
    language === 'Auto-detect' ||
    language === 'Hindi' ||
    language === 'Spanish' ||
    language === 'French' ||
    language === 'Arabic' ||
    language === 'Chinese (Simplified)'
  );
}
