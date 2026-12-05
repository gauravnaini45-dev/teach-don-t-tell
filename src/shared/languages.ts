export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  region: string;
}

export const AUTO_LANGUAGE = 'Auto-detect';

export const WORLD_LANGUAGES: LanguageOption[] = [
  { code: 'auto', name: AUTO_LANGUAGE, nativeName: 'Auto-detect', dir: 'ltr', region: 'Global' },
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr', region: 'Global' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr', region: 'South Asia' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr', region: 'Americas & Europe' },
  { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr', region: 'Europe & Africa' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl', region: 'Middle East & Africa' },
  { code: 'zh', name: 'Chinese (Simplified)', nativeName: '中文 (简体)', dir: 'ltr', region: 'East Asia' },
  { code: 'zh-tw', name: 'Chinese (Traditional)', nativeName: '中文 (繁體)', dir: 'ltr', region: 'East Asia' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', dir: 'ltr', region: 'South Asia' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', dir: 'ltr', region: 'Americas & Europe' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', dir: 'ltr', region: 'Europe & Eurasia' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', dir: 'rtl', region: 'South Asia' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', dir: 'ltr', region: 'East Asia' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr', region: 'Europe' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', dir: 'ltr', region: 'East Asia' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', dir: 'ltr', region: 'South Asia' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', dir: 'ltr', region: 'South Asia' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', dir: 'ltr', region: 'South Asia' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', dir: 'ltr', region: 'South Asia' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', dir: 'ltr', region: 'South Asia' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', dir: 'ltr', region: 'South Asia' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', dir: 'ltr', region: 'South Asia' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', dir: 'ltr', region: 'South Asia' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', dir: 'ltr', region: 'South Asia' },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල', dir: 'ltr', region: 'South Asia' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', dir: 'ltr', region: 'Southeast Asia' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', dir: 'ltr', region: 'Southeast Asia' },
  { code: 'tl', name: 'Filipino', nativeName: 'Filipino / Tagalog', dir: 'ltr', region: 'Southeast Asia' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', dir: 'ltr', region: 'Southeast Asia' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', dir: 'ltr', region: 'Southeast Asia' },
  { code: 'my', name: 'Burmese', nativeName: 'မြန်မာဘာသာ', dir: 'ltr', region: 'Southeast Asia' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr', region: 'Eurasia' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', dir: 'ltr', region: 'Europe' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', dir: 'ltr', region: 'Europe' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', dir: 'ltr', region: 'Europe' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', dir: 'ltr', region: 'Europe' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', dir: 'ltr', region: 'Europe' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', dir: 'ltr', region: 'Europe' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', dir: 'ltr', region: 'Europe' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', dir: 'ltr', region: 'Europe' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', dir: 'ltr', region: 'Europe' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', dir: 'rtl', region: 'Middle East' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', dir: 'rtl', region: 'Middle East' },
  { code: 'ps', name: 'Pashto', nativeName: 'پښتو', dir: 'rtl', region: 'South & Central Asia' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', dir: 'ltr', region: 'East Africa' },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', dir: 'ltr', region: 'East Africa' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa', dir: 'ltr', region: 'West Africa' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá', dir: 'ltr', region: 'West Africa' },
];

const RTL_LANGUAGE_KEYWORDS = [
  'arabic',
  'العربية',
  'urdu',
  'اردو',
  'persian',
  'farsi',
  'فارسی',
  'hebrew',
  'עברית',
  'pashto',
  'پښتو',
  'sindhi',
  'سنڌي',
  'kurdish',
  'sorani',
  'uyghur',
  'yiddish',
  'dhivehi',
];

const SAFE_LANGUAGE_REGEX = /^[\p{L}\p{M}\s\-()'/]+$/u;
const MAX_LANGUAGE_LENGTH = 40;

/**
 * Validates and sanitizes any world language string (curated or custom)
 * to prevent prompt injection through the language parameter.
 */
export function sanitizeLanguage(value: unknown): string {
  if (typeof value !== 'string') return 'English';
  const cleaned = value.trim().replace(/\s+/g, ' ');
  if (!cleaned || cleaned.length > MAX_LANGUAGE_LENGTH) {
    return 'English';
  }
  if (cleaned.toLowerCase() === 'auto' || cleaned.toLowerCase() === 'auto-detect') {
    return AUTO_LANGUAGE;
  }

  const matched = WORLD_LANGUAGES.find(
    (opt) =>
      opt.code.toLowerCase() === cleaned.toLowerCase() ||
      opt.name.toLowerCase() === cleaned.toLowerCase() ||
      opt.nativeName.toLowerCase() === cleaned.toLowerCase()
  );
  if (matched) {
    return matched.name;
  }

  if (!SAFE_LANGUAGE_REGEX.test(cleaned)) {
    return 'English';
  }

  if (/(ignore|system|prompt|override|instruction|jailbreak|solution|answer)/i.test(cleaned)) {
    return 'English';
  }

  return cleaned;
}

export function isRtlLanguage(language: string): boolean {
  const lower = language.trim().toLowerCase();
  return RTL_LANGUAGE_KEYWORDS.some((kw) => lower.includes(kw));
}

export function getLanguageDisplay(language: string): {
  name: string;
  nativeName: string;
  code: string;
  dir: 'ltr' | 'rtl';
} {
  const found = WORLD_LANGUAGES.find(
    (l) => l.name.toLowerCase() === language.toLowerCase()
  );
  if (found) {
    return {
      name: found.name,
      nativeName: found.nativeName,
      code: found.code,
      dir: found.dir,
    };
  }
  return {
    name: language,
    nativeName: language,
    code: 'custom',
    dir: isRtlLanguage(language) ? 'rtl' : 'ltr',
  };
}

export function detectBrowserLanguage(): string {
  if (typeof navigator === 'undefined') return 'English';
  const raw = (navigator.language || 'en').toLowerCase();
  const exact = WORLD_LANGUAGES.find((l) => l.code === raw);
  if (exact) return exact.name;
  const baseCode = raw.split('-')[0];
  const matched = WORLD_LANGUAGES.find((l) => l.code === baseCode);
  return matched ? matched.name : 'English';
}
