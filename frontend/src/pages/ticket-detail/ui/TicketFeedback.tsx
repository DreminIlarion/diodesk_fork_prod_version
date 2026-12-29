import * as Dialog from '@radix-ui/react-dialog';
import { useQueryClient } from '@tanstack/react-query';
import { displayText } from '@/shared/lib/displayText';
import { useEffect, useState } from 'react';
import { Check, ChevronDown, Loader2, Star, X } from 'lucide-react';
import { feedbacksApi, type Feedback } from '@/entities/api/feedbacks';
import { ActionButton } from '@/shared/ui/ActionButton';
import { InlineStarRating } from './InlineStarRating';
import { FEEDBACK_RATING_LABELS } from '../model/config';
import './ticketFeedback.css';

interface Props {
  ticketId: string;
  authorId: string;
  closedAt: string | null;
}

export function TicketFeedback({ticketId, authorId, closedAt}: Props) {
  const client = useQueryClient();
  const [saved, setSaved] = useState<Feedback | null>(null);
  const [phase, setPhase] = useState<'loading' | 'failed' | 'ready' | 'saving' | 'sent' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [rating, setRating] = useState(0);
  const [open, setOpen] = useState(false);
  const reminder = ['ticket-feedback', authorId, ticketId, closedAt].join(':');
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const saving = phase === 'saving';

  useEffect(() => {
    let active = true;
    setPhase('loading');
    feedbacksApi.getAll(1, 10, {ticketId, author_id:authorId}).then(({items}) => {
      if (!active) return;
      const existing = items.find(item => item.ticket_id === ticketId && item.author_id === authorId);
      setSaved(existing ?? null);
      setPhase('ready');
      if (!existing) {
        try {
          if (!sessionStorage.getItem(reminder)) {
            setOpen(true);
            sessionStorage.setItem(reminder, '1');
          }
        } catch { /* The manual trigger also works without storage. */ }
      }
    }).catch(() => { if (active) setPhase('failed'); });
    return () => { active = false; };
  }, [ticketId, authorId, attempt, reminder]);

  async function submit() {
    if (!rating || saving || saved) return;
    setPhase('saving');
    try {
      const result = await feedbacksApi.create({ticket_id:ticketId, rating, comment:comment.trim()});
      setSaved(result);
      setPhase('sent');
      void client.invalidateQueries({queryKey:['feedbacks']});
    } catch {
      setPhase('error');
    }
  }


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

  return <Dialog.Root open={open} onOpenChange={next => {
    if (!saving) { setOpen(next); setHovered(0); }
  }}>
    <Dialog.Trigger className="tf-box tf-invite">
      <span className="tf-result" aria-hidden="true">
        {[1,2,3,4,5].map(n => <Star key={n} size={22} data-lit={n <= rating}/>)}
      </span>
      {rating ? 'Продолжить оценку' : 'Оценить работу поддержки'}
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="tf-shade"/>
      <Dialog.Content className="tf-box tf-modal">
        <Dialog.Close className="tf-close" disabled={saving} aria-label="Закрыть"><X size={20}/></Dialog.Close>
        <Dialog.Title>Как вам помогла поддержка?</Dialog.Title>
        <Dialog.Description className="tf-hint">
          Заявка закрыта. Оцените работу команды от 1 до 5 звёзд.
        </Dialog.Description>
        <InlineStarRating value={rating} hovered={hovered} disabled={saving}
          onChange={setRating} onHover={setHovered}/>
        <div className="tf-caption" aria-live="polite">
          {FEEDBACK_RATING_LABELS[hovered || rating] || 'Выберите звезду'}
        </div>
        <form onSubmit={event => {event.preventDefault(); void submit();}}>
          {rating > 0 && <label>Комментарий <span>необязательно</span>
            <textarea rows={3} value={comment} disabled={saving} onChange={event => setComment(displayText(event.target.value))}
              placeholder={rating < 4 ? 'Что нам стоит улучшить?' : 'Что вам понравилось?'}/>
          </label>}
          {phase === 'error' && <p role="alert">Не удалось отправить оценку. Попробуйте ещё раз.</p>}
          <footer>
            <Dialog.Close type="button" className="tf-text" disabled={saving}>Позже</Dialog.Close>
            <ActionButton type="submit" variant="save" disabled={!rating || saving}>
              {saving ? <Loader2 className="animate-spin" size={16}/> : <Check size={16}/>}
              {saving ? 'Отправляем…' : 'Отправить оценку'}
            </ActionButton>
          </footer>
        </form>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
