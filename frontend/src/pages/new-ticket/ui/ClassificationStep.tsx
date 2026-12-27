import { Check, Plus, X, Sparkles, Loader2, CircleHelp, ListChecks, Bug, SlidersHorizontal,
  MessageSquareWarning, Search, Lightbulb, KeyRound, Ellipsis } from 'lucide-react';
import type { useNewTicketModel } from '../model/useNewTicketModel';
import { TICKET_TYPES, PRIORITIES, PRESET_TAGS } from '../model/config';

type Model = ReturnType<typeof useNewTicketModel>;

const reasons = {
  'Инцидент': [Bug, 'Что-то перестало работать'],
  'Запрос на услугу': [KeyRound, 'Нужен доступ или настройка'],
  'Консультация': [CircleHelp, 'Как пользоваться системой?'],
  'Жалоба': [MessageSquareWarning, 'Не устраивает качество работы'],
  'Задача': [ListChecks, 'Нужно выполнить работу по плану'],
  'Проблема': [Search, 'Найти причину повторных сбоев'],
  'Запрос на изменение': [SlidersHorizontal, 'Изменить существующее правило'],
  'Улучшение': [Lightbulb, 'Есть идея для новой функции'],
  'Прочее': [Ellipsis, 'Ничего из списка не подходит'],
} as const;

const impact = {
  low: 'Можно запланировать на потом',
  medium: 'Работу можно продолжать',
  high: 'Часть работы заблокирована',
  critical: 'Работа остановлена, обхода нет',
};

function TicketTags({ model: m }: { model: Model }) {
  const close = () => { m.setNewTagInput(''); m.setShowCustomTagInput(false); };
  const names = new Set(m.tags.map(t => t.name.toLowerCase()));
  const suggestions = m.cleanAiTags.filter(t => !names.has(t.name.toLowerCase()));
  const extra = m.tags.filter(t => !PRESET_TAGS.some(a => a.name.toLowerCase() === t.name.toLowerCase()));
  return <section id="compose-tags" className="compose-panel compose-tags" tabIndex={-1}>
    <div className="compose-heading"><h2>Теги</h2><small>{m.tags.length ? 'Выбрано · ' + m.tags.length : 'Необязательно'}</small></div>
    <div className="compose-chips">
      {[...extra, ...PRESET_TAGS].map(tag => {
        const chosen = m.tags.find(t => t.name.toLowerCase() === tag.name.toLowerCase());
        return <button key={tag.name} type="button" aria-pressed={!!chosen}
          onClick={() => chosen ? m.removeTag(chosen.name) : m.toggleTag(tag)}>
          <i style={{ background: tag.color }}/>{tag.name}{chosen && <X size={15}/>}
        </button>;
      })}
      {!m.showCustomTagInput && <button className="compose-add" type="button" onClick={()=>m.setShowCustomTagInput(true)}>
        <Plus size={16}/>Свой тег
      </button>}
    </div>
    {m.showCustomTagInput && <div className="compose-custom">
      <input autoFocus aria-label="Название тега" placeholder="Название тега" value={m.newTagInput}
        onChange={e=>m.setNewTagInput(e.target.value)}
        onKeyDown={e=>{
          if (e.key==='Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); m.addCustomTag(); }
          if (e.key==='Escape') { e.stopPropagation(); close(); }
        }}/>
      <button type="button" disabled={!m.newTagInput.trim()} onClick={m.addCustomTag}>Добавить</button>
      <button type="button" aria-label="Отменить ввод тега" onClick={close}><X size={17}/></button>
    </div>}
    <div role="status" className="compose-chips compose-suggestions">
      {m.aiLoading && !m.aiTimedOut && <><Loader2 size={16} className="animate-spin"/>Подбираем теги…</>}
      {suggestions.length > 0 && <><Sparkles size={16}/>По описанию
        {suggestions.map(t=><button type="button" key={t.name} onClick={()=>m.toggleTag(t)}><Plus size={14}/>{t.name}</button>)}
      </>}
    </div>
  </section>;
}

export function ClassificationStep({ model: m }: { model: Model }) {
  const suggested = m.aiSuggestion?.source !== 'rules'
    ? PRIORITIES.find(p => p.value === m.aiSuggestion?.suggested_priority) : undefined;
  return <div className="compose-pick">
    <nav className="compose-jump" aria-label="Перейти к параметру">
      <button type="button" onClick={()=>document.getElementById('compose-priority')?.focus()}>
        Приоритет · {m.currentPriority?.label} ↓
      </button>
      <button type="button" onClick={()=>document.getElementById('compose-tags')?.focus()}>
        Теги{m.tags.length ? ' · '+m.tags.length : ''} ↓
      </button>
    </nav>
    <section className="compose-panel">
      <div className="compose-heading"><h2>{m.isCustomer ? 'Что произошло?' : 'Тип заявки'}</h2><small>Один вариант</small></div>
      <div className="compose-types">
        {TICKET_TYPES.map(({value,label,badge})=>{
          const [Icon,hint] = reasons[value];
          return <button type="button" key={value} aria-pressed={m.type===value}
            style={{'--tone':'var(--'+badge+'-text)'} as React.CSSProperties}
            onClick={()=>m.setType(value)}>
            <span className="compose-glyph"><Icon size={20}/></span>
            <strong>{label}</strong><small>{hint}</small>
            {m.type===value && <Check className="compose-check" size={17}/>}
          </button>;
        })}
      </div>
    </section>
    <section className="compose-panel" id="compose-priority" tabIndex={-1}>
      <div className="compose-heading"><h2>{m.isCustomer ? 'Как это влияет на работу?' : 'Приоритет'}</h2></div>
      <div className="compose-impact">
        {PRIORITIES.map(({value,label},i)=><button type="button" key={value}
          style={{'--tone':'var(--priority-'+value+'-text)'} as React.CSSProperties}
          aria-pressed={m.priority===value} onClick={()=>m.setPriority(value)}>
          <span className="compose-bars" aria-hidden>{[0,1,2,3].map(n=>
            <i key={n} style={{height:6+n*4,opacity:n<=i?1:.18}}/>)}</span>
          <strong>{label}</strong><small>{impact[value]}</small>
          {m.priority===value && <Check className="compose-check" size={17}/>}
        </button>)}
      </div>
      {suggested && suggested.value!==m.priority && <button className="compose-edit" type="button"
        onClick={()=>m.setPriority(suggested.value)}><Sparkles size={16}/>Применить подсказку · {suggested.label}</button>}
    </section>
    <TicketTags model={m}/>
  </div>;
}
