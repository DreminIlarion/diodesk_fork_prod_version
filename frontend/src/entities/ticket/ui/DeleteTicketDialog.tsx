import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Trash2 } from 'lucide-react';
import { ticketsApi } from '@/entities/api/client';
import { useToast } from '@/shared/ui/use-toast';
import { ActionButton } from '@/shared/ui/ActionButton';

const links: Record<string, string> = {
  tasks: 'задачи', feedback: 'отзыв', attachments: 'вложения',
};

function explain(error: unknown) {
  if (isAxiosError(error)) {
    const response = error.response;
    const items = response?.data?.error?.details?.links;
    if (Array.isArray(items) && items.length) {
      return 'Удаление заблокировано. С заявкой связаны ' + items.map(key => links[key] ?? key).join(', ') + '.';
    }
    if (response?.status === 403) return 'Удалять заявки может только администратор.';
    if (response?.status === 404) return 'Заявка не найдена. Обновите список.';
    if (response?.status === 409) return 'Заявка изменилась. Обновите страницу и проверьте номер.';
  }
  return 'Не удалось подтвердить удаление. Проверьте список заявок.';
}

export function DeleteTicketDialog({ ticket, onClose, onDeleted }: {
  ticket: { id: string; number: string; title: string };
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState('');
  const client = useQueryClient();
  const { toast } = useToast();
  const { id, number } = ticket;
  const deletion = useMutation({
    mutationKey: ['tickets', 'delete', id],
    mutationFn: () => ticketsApi.deletePermanently(id, number),
    onSuccess: () => {
      onClose();
      onDeleted?.();
      client.removeQueries({ queryKey: ['tickets', 'detail', number] });
      client.removeQueries({ queryKey: ['tickets', 'history', id] });
      void client.invalidateQueries({
        queryKey: ['tickets'],
        predicate: q => !['detail', 'history'].includes(String(q.queryKey[1])),
      });
      toast({ variant: 'success', title: 'Заявка ' + number + ' удалена' });
    },
  });
  useEffect(() => {
    const element = ref.current!;
    element.showModal();
    return () => element.close();
  }, []);
  const ready = value.trim() === number && !deletion.isPending;
  return (
    <dialog ref={ref} aria-label="Удалить заявку навсегда" className="m-auto w-[min(460px,94vw)] rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xl backdrop:bg-black/50"
      onCancel={event => { event.preventDefault(); if (!deletion.isPending) onClose(); }}
      onClick={event => event.stopPropagation()}>
      <form className="grid gap-4 p-6" onSubmit={event => {
        event.preventDefault();
        if (ready) deletion.mutate();
      }}>
        <h2 className="text-xl font-semibold">Удалить заявку навсегда?</h2>
        <strong className="break-words">{ticket.title}</strong>
        <p>Заявка, комментарии и реакции будут удалены без возможности восстановления. Запись об удалении останется в журнале.</p>
        <label>Для подтверждения введите <strong className="select-all">{number}</strong>
          <input autoFocus autoComplete="off" disabled={deletion.isPending} value={value}
            onChange={event => setValue(event.target.value)} className="mt-2 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3"/>
        </label>
        {deletion.isError && <p role="alert" className="text-[var(--accent)]">{explain(deletion.error)}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <ActionButton type="button" disabled={deletion.isPending} onClick={onClose}>Отмена</ActionButton>
          <ActionButton type="submit" disabled={!ready}><Trash2 size={16}/>{deletion.isPending ? 'Удаляем…' : 'Удалить навсегда'}</ActionButton>
        </div>
      </form>
    </dialog>
  );
}
