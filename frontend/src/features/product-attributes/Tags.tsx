import { useState } from 'react';
import { Plus, X } from 'lucide-react';

interface Props {
  id: string;
  values: string[];
  placeholder: string;
  onChange: (items: string[]) => void;
}

export function Tags({ id, values, placeholder, onChange }: Props) {
  const [draft, setDraft] = useState('');
  function commit(text = draft) {
    const parts = text.split(/[,;\n]/).map(s => s.trim()).filter(Boolean);
    if (parts.length) onChange([...new Set([...values, ...parts])]);
    setDraft('');
  }

  return (
    <div className="attr-tags">
      <div className="attr-input">
        <input id={id} placeholder={values.length ? 'Добавить ещё' : placeholder || 'Добавить значение'} value={draft}
          onChange={event => setDraft(event.target.value)} onBlur={() => commit()}
          onPaste={event => {
            const text = event.clipboardData.getData('text');
            if (!text.includes('\n')) return;
            event.preventDefault();
            commit(draft + text);
          }}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
              commit();
            }
          }}/>
        <button type="button" aria-label="Добавить значение" disabled={!draft.trim()}
          onMouseDown={event => event.preventDefault()} onClick={() => commit()}><Plus size={17}/></button>
      </div>
      {values.length > 0 && <div className="attr-chips">
        {values.map((value, index) => (
          <span key={index}>{value}
            <button type="button" aria-label={`Убрать ${value}`}
              onClick={() => onChange(values.filter((_, i) => i !== index))}><X size={14}/></button>
          </span>
        ))}
      </div>}
    </div>
  );
}
