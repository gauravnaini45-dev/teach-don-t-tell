import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Globe, Search, Check, ChevronDown, Loader2 } from 'lucide-react';
import {
  AUTO_LANGUAGE,
  WORLD_LANGUAGES,
  getLanguageDisplay,
  sanitizeLanguage,
} from '../shared/conceptCard';
import type { UiStrings } from '../i18n/translations';

interface LanguagePickerProps {
  language: string;
  isTranslating: boolean;
  disabled?: boolean;
  ui: UiStrings;
  onSelectLanguage: (language: string) => void;
}

export function LanguagePicker({
  language,
  isTranslating,
  disabled,
  ui,
  onSelectLanguage,
}: LanguagePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentDisplay = getLanguageDisplay(language);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onEscape);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onEscape);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WORLD_LANGUAGES;
    return WORLD_LANGUAGES.filter(
      (opt) =>
        opt.name.toLowerCase().includes(q) ||
        opt.nativeName.toLowerCase().includes(q) ||
        opt.code.toLowerCase().includes(q) ||
        opt.region.toLowerCase().includes(q)
    );
  }, [query]);

  const trimmedQuery = query.trim();
  const hasExactMatch = WORLD_LANGUAGES.some(
    (opt) =>
      opt.name.toLowerCase() === trimmedQuery.toLowerCase() ||
      opt.nativeName.toLowerCase() === trimmedQuery.toLowerCase()
  );

  const handleChoose = (langName: string) => {
    const safe = sanitizeLanguage(langName);
    setOpen(false);
    setQuery('');
    onSelectLanguage(safe);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        data-testid="language-picker-button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ui.languageBarLabel}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-sky-400 dark:hover:border-sky-500 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
      >
        {isTranslating ? (
          <Loader2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 animate-spin" aria-hidden="true" />
        ) : (
          <Globe className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
        )}
        <span>{currentDisplay.nativeName}</span>
        {currentDisplay.name !== currentDisplay.nativeName && (
          <span className="text-slate-400 dark:text-slate-400 hidden sm:inline">
            ({currentDisplay.name})
          </span>
        )}
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute end-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden"
          >
            {/* Search or type any world language */}
            <div className="p-2.5 border-b border-slate-100 dark:border-slate-800">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="text"
                  data-testid="language-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && trimmedQuery) {
                      e.preventDefault();
                      if (filtered.length > 0 && hasExactMatch) {
                        handleChoose(filtered[0].name);
                      } else {
                        handleChoose(trimmedQuery);
                      }
                    }
                  }}
                  maxLength={40}
                  placeholder={ui.languageSearchPlaceholder}
                  className="w-full ps-8 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                />
              </div>

              {trimmedQuery.length >= 2 && !hasExactMatch && (
                <button
                  type="button"
                  onClick={() => handleChoose(trimmedQuery)}
                  className="mt-2 w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-100 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors"
                >
                  <span className="truncate">
                    {ui.languageCustomPrompt}{' '}
                    <strong className="font-semibold">{trimmedQuery}</strong>
                  </span>
                  <span className="font-semibold text-sky-700 dark:text-sky-300 shrink-0">
                    {ui.languageCustomApply}
                  </span>
                </button>
              )}
            </div>

            {/* Language List */}
            <div
              role="listbox"
              aria-label={ui.languageBarLabel}
              className="max-h-72 overflow-y-auto p-1.5 thin-scrollbar space-y-0.5"
            >
              {filtered.map((opt) => {
                const selected =
                  opt.name.toLowerCase() === language.toLowerCase();
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => handleChoose(opt.name)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-start text-xs transition-colors ${
                      selected
                        ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-950 dark:text-sky-100 font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate">{opt.nativeName}</span>
                        {opt.name !== opt.nativeName && (
                          <span className="text-[11px] text-slate-400 dark:text-slate-400 truncate">
                            {opt.name}
                          </span>
                        )}
                      </div>
                      {opt.name === AUTO_LANGUAGE && (
                        <p className="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                          {ui.languageAutoHint}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {opt.dir === 'rtl' && (
                        <span className="text-[10px] font-mono text-slate-400">
                          RTL
                        </span>
                      )}
                      {selected && (
                        <Check
                          className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </button>
                );
              })}

              {filtered.length === 0 && !trimmedQuery && (
                <p className="px-3 py-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                  Type any language name to use it.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
