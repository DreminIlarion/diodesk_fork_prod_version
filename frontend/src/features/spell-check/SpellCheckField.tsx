import { useState, useCallback, useEffect, useRef } from 'react';
import { WandSparkles, Loader2 } from 'lucide-react';
import { proofreadingApi } from '@/entities/api/client';
import { SpellCheckDiff } from '@/entities/proofreading/ui/SpellCheckDiff';

import type { SpellCheckResult, Suggestion } from '@/entities/proofreading/changes';

interface SpellCheckFieldProps {
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
  label?: string;
  disabled?: boolean;
}

const MEDIA_TOKEN_REGEX = /\[\[(local-image|image):([^\]]+)\]\]/g;

type MediaToken = {
  original: string;
  start: number;
  end: number;
  placeholder: string;
};

function makePlaceholder(length: number, index: number) {
  const base = `[ИЗОБРАЖЕНИЕ_${index}]`;
  if (base.length >= length) return base.slice(0, length);
  return base + '_'.repeat(length - base.length);
}

function maskMediaTokens(text: string) {
  const tokens: MediaToken[] = [];

  const maskedText = text.replace(MEDIA_TOKEN_REGEX, (match, _type, _id, offset) => {
    const placeholder = makePlaceholder(match.length, tokens.length);
    tokens.push({
      original: match,
      start: offset,
      end: offset + match.length,
      placeholder,
    });
    return placeholder;
  });

  return { maskedText, tokens };
}

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && aEnd > bStart;
}

function filterSuggestionsOutsideMedia(
  suggestions: Suggestion[],
  tokens: MediaToken[]
): Suggestion[] {
  return suggestions.filter((s) => {
    return !tokens.some((t) => rangesOverlap(s.start, s.end, t.start, t.end));
  });
}

export function SpellCheckField({
  value,
  onChange,
  children,
  label,
  disabled,
}: SpellCheckFieldProps) {
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<SpellCheckResult | null>(null);

  const current = useRef(value);
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    current.current = value;
    setResult(null);
    setFailed(false);
  }, [value]);

  const handleCheck = async () => {
    if (!value.trim() || checking || disabled) return;
    setChecking(true);
    setResult(null);
    setFailed(false);
    try {
      const { maskedText, tokens } = maskMediaTokens(value);
      const response = await proofreadingApi.spellCheck(maskedText);
      if (current.current !== value) return;
      const suggestions = filterSuggestionsOutsideMedia(response.suggestions || [], tokens);
      setResult({
        ...response,
        original_text:value,
        has_issues:suggestions.length > 0,
        suggestions,
      });
    } catch {
      if (current.current === value) setFailed(true);
    } finally { setChecking(false); }
  };

  function handleApply(corrected:string) {
    onChange(corrected);
    setResult(null);
  }

  const handleDismiss = useCallback(() => {
    setResult(null);
  }, []);

  return (
    <div className="proof-field space-y-2">
      {/* Label + кнопка */}
      <div className="flex items-center justify-between">
        {label && (
          <span className="block text-lg font-semibold text-[var(--text-primary)]">
            {label.split('*')[0]}
            {label.includes('*') && <span className="text-red-400">*</span>}
          </span>
        )}
        <button
          type="button"
          onClick={handleCheck}
          disabled={!value.trim() || checking || disabled}
          className="proof-field-check"
          title="Проверить орфографию"
        >
          {checking
            ? <Loader2 size={16} className="animate-spin" />
            : <WandSparkles size={16} />}
          {checking ? 'Проверяем…' : 'Проверить'}
        </button>
      </div>

      {/* Поле */}
      <div>
        {children}
      </div>

      {failed && <p role="status" className="text-sm text-[var(--text-secondary)]">Не удалось проверить текст. Попробуйте ещё раз.</p>}
      {result && (
        <div className="mt-2">
          <SpellCheckDiff
            result={result}
            onApply={handleApply}
            onDismiss={handleDismiss}
          />
        </div>
      )}
    </div>
  );
}