import { useMemo, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, ChevronDown, WandSparkles, X } from 'lucide-react';
import { changesFor, previewParts, type SpellCheckResult } from '../changes';
import './proofreading.css';

interface Props {
  result: SpellCheckResult;
  onApply: (correctedText: string) => void;
  onDismiss: () => void;
}

const categories: Record<string,string> = {
  TYPOS:'Орфография', CASING:'Регистр', GRAMMAR:'Грамматика',
  PUNCTUATION:'Пунктуация', STYLE:'Стиль', TYPOGRAPHY:'Типографика',
  CONFUSED_WORDS:'Выбор слова', REDUNDANCY:'Повтор', MISC:'Рекомендация',
};

function showText(text: string) {
  return text.replace(/\[\[(?:local-image|image):[^\]]+\]\]/g, '[изображение]');
}

function fragment(text: string) {
  if (!text) return 'Вставка';
  if (!text.trim()) return text.includes('\n') ? 'Перенос строки' : 'Пробел';
  return showText(text);
}

export function SpellCheckDiff({result, onApply, onDismiss}: Props) {
  const changes = useMemo(() => changesFor(result), [result]);
  const [excluded, setExcluded] = useState(new Set<number>());
  const [preview, setPreview] = useState(false);
  const parts = previewParts(result.original_text, changes, excluded);
  const available = changes.filter(item => item.applicable).length;
  const count = available - excluded.size;
  const clean = !result.has_issues;
  const corrected = changes.length ? parts.map(part => part.value).join('') : result.corrected_text;

  return (
    <section className="proof" data-clean={clean} aria-label="Результат проверки текста">
      <div className="proof-heading">
        <span className="proof-symbol">{clean ? <CheckCircle2 size={20}/> : <WandSparkles size={19}/>}</span>
        <strong role="status">{clean ? 'Ошибок не найдено' : 'Проверка текста'}</strong>
        {!clean && changes.length > 0 && <span className="proof-count">{changes.length}</span>}
        <button type="button" className="proof-close" onClick={onDismiss} aria-label="Закрыть проверку"><X size={18}/></button>
      </div>
      {!clean && <>
        {changes.length > 0 && <div className="proof-list">
          {changes.map((item,index) => {
            const checked = item.applicable && !excluded.has(index);
            return (
              <label className="proof-row" key={index} data-skipped={item.applicable && !checked}>
                {item.applicable ? <input type="checkbox" checked={checked}
                  aria-label={'Применить исправление ' + (index + 1)}
                  onChange={() => setExcluded(previous => {
                    const next = new Set(previous);
                    if (next.has(index)) next.delete(index);
                    else next.add(index);
                    return next;
                  })}/> : <span/>}
                <span className="proof-copy">
                  <span className="proof-pair">
                    {item.original && (item.applicable ? <del>{fragment(item.original)}</del> : <strong>{fragment(item.original)}</strong>)}
                    {item.applicable && <>
                      <ArrowRight size={16} aria-hidden/>
                      <ins>{fragment(item.suggestion)}</ins>
                    </>}
                  </span>
                  <span className="proof-reason">
                    <b>{categories[item.category] || 'Рекомендация'}</b>
                    {item.message && ' · ' + item.message}
                  </span>
                </span>
              </label>
            );
          })}
        </div>}
        {available > 0 && <button className="proof-toggle" type="button" aria-expanded={preview}
          onClick={() => setPreview(!preview)}>
          {preview ? 'Скрыть текст' : 'Текст с правками'}
          <ChevronDown size={16}/>
        </button>}
        {(preview || !changes.length) && <p className="proof-preview">
          {changes.length ? parts.map((part,i) => part.changed
            ? <mark key={i}>{part.value}</mark> : <span key={i}>{showText(part.value)}</span>) : showText(corrected)}
        </p>}
        <div className="proof-actions">
          {corrected !== result.original_text && <button type="button" className="proof-apply" onClick={() => onApply(corrected)}>
            <Check size={17}/>{count > 1 && count === available ? 'Применить все' : 'Применить'}
            {count > 0 && <span>{count}</span>}
          </button>}
          <button type="button" className="proof-dismiss" onClick={onDismiss}>Оставить как есть</button>
        </div>
      </>}
    </section>
  );
}
