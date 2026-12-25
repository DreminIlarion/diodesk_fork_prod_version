import { displayText } from '@/shared/lib/displayText';
import { useEffect, useState } from 'react';
import { Check, ChevronDown, Loader2, Star } from 'lucide-react';
import { feedbacksApi, type Feedback } from '@/entities/api/feedbacks';
import { ActionButton } from '@/shared/ui/ActionButton';
import { InlineStarRating } from './InlineStarRating';
import { FEEDBACK_RATING_LABELS } from '../model/config';
import './ticketFeedback.css';

interface Props {
  ticketId: string;
  authorId: string;
  visible: boolean;
}

export function TicketFeedback({ticketId, authorId, visible}: Props) {
  const [saved, setSaved] = useState<Feedback | null>(null);
  const [phase, setPhase] = useState<'loading' | 'failed' | 'ready' | 'saving' | 'sent' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [rating, setRating] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const saving = phase === 'saving';

  useEffect(() => {
    let active = true;
    setPhase('loading');
    feedbacksApi.getAll(1, 10, {ticketId, author_id:authorId}).then(({items}) => {
      if (!active) return;
      setSaved(items.find(item => item.ticket_id === ticketId && item.author_id === authorId) ?? null);
      setPhase('ready');
    }).catch(() => { if (active) setPhase('failed'); });
    return () => { active = false; };
  }, [ticketId, authorId, attempt]);

  async function submit() {
    if (!rating || saving || saved) return;
    setPhase('saving');
    try {
      const result = await feedbacksApi.create({ticket_id:ticketId, rating, comment:comment.trim()});
      setSaved(result);
      setPhase('sent');
    } catch {
      setPhase('error');
    }
  }

  if (!visible) return null;
  if (phase === 'loading') return <div className="tf-box tf-row" role="status">
    <Loader2 className="animate-spin" size={18}/>Загружаем оценку…
  </div>;
  if (phase === 'failed') return <div className="tf-box tf-row" role="alert">
    Не удалось загрузить оценку
    <button className="tf-text" onClick={() => setAttempt(n => n + 1)}>Повторить</button>
  </div>;
  if (saved) return <section className="tf-box" aria-label="Оценка заявки">
    <div className="tf-row" role="status">
      <strong>{phase === 'sent' ? 'Спасибо за оценку!' : 'Ваша оценка'}</strong>
      <span className="tf-result">
        {[1,2,3,4,5].map(n => <Star key={n} size={19} data-lit={n <= saved.rating}/>)}
        <b>{saved.rating} из 5</b>
      </span>
    </div>
    {saved.comment?.trim() && <details>
      <summary>Ваш комментарий <ChevronDown size={15}/></summary>
      <p>{saved.comment}</p>
    </details>}
  </section>;

  return <section className="tf-box" aria-label="Оценка заявки">
    <div className="tf-row">
      <div>
        <strong>Как вы оцениваете работу по заявке?</strong>
        <div className="tf-hint" aria-live="polite">
          {FEEDBACK_RATING_LABELS[hovered || rating] || 'Выберите от 1 до 5 звёзд'}
        </div>
      </div>
      <InlineStarRating value={rating} hovered={hovered} disabled={saving}
        onChange={n => {setRating(n); setCollapsed(false);}} onHover={setHovered}/>
    </div>
    {rating > 0 && collapsed && <button className="tf-text" onClick={() => setCollapsed(false)}>Продолжить оценку</button>}
    {rating > 0 && !collapsed && <form onSubmit={event => {event.preventDefault(); void submit();}}>
      <label>Комментарий <span>необязательно</span>
        <textarea rows={3} value={comment} disabled={saving} onChange={event => setComment(displayText(event.target.value))}
          placeholder={rating < 4 ? 'Что нам стоит улучшить?' : 'Что вам понравилось?'}/>
      </label>
      {phase === 'error' && <p role="alert">Не удалось отправить оценку. Попробуйте ещё раз.</p>}
      <footer>
        <button type="button" className="tf-text" disabled={saving}
          onClick={() => { setCollapsed(true); setHovered(0); }}>Свернуть</button>
        <ActionButton type="submit" variant="save" disabled={saving}>
          {saving ? <Loader2 className="animate-spin" size={16}/> : <Check size={16}/>}
          {saving ? 'Отправляем…' : 'Отправить оценку'}
        </ActionButton>
      </footer>
    </form>}
  </section>;
}
