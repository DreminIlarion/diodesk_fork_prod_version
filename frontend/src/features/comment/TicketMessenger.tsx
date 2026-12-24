import { useEffect, useRef, useState } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import * as Dialog from '@radix-ui/react-dialog';
import { isAxiosError } from 'axios';
import { Check, ChevronDown, ExternalLink, LockKeyhole, Plus, Loader2, MessageCircle, Search, Share2, Users, X } from 'lucide-react';
import { messengerApi, type ChatState, type Destination, type Employee } from '@/entities/api/messenger';
import type { Ticket } from '@/entities/types';
import { useToast } from '@/shared/ui/use-toast';

type Mode = 'share' | 'create';
type Choice = Destination | (Employee & { type: 'employee' });

const action = 'inline-flex items-center gap-2 rounded-xl border border-[var(--border-color)] px-3 py-2 text-sm font-medium hover:bg-[var(--hover-1)] transition-colors';
const menuItem = 'flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm outline-none data-[highlighted]:bg-[var(--hover-2)] data-[disabled]:cursor-default data-[disabled]:text-[var(--text-secondary)]';
const field = 'w-full rounded-xl border border-[var(--border-color)] bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-[var(--info)]';

function errorMessage(error: unknown) {
  return isAxiosError(error) && error.response?.status === 403
    ? 'Нет доступа к чату или участникам. Проверьте выбор.'
    : 'Не удалось связаться с DIO Messenger. Попробуйте ещё раз.';
}

function ConversationPicker({ choices, selected, onSelect }: {
  choices: Choice[];
  selected: string[];
  onSelect: (item: Choice) => void;
}) {
  return (
    <div className="max-h-60 overflow-y-auto space-y-1">
      {choices.map(item => {
        const checked = selected.includes(item.id);
        return (
          <button key={item.id} type="button" aria-pressed={checked} onClick={() => onSelect(item)}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-[var(--hover-1)] ${checked ? 'bg-[var(--hover-2)]' : ''}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--hover-2)] text-sm font-medium">
              {item.type === 'group' ? <Users size={17} /> : item.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{item.name}</span>
              <span className="block text-xs opacity-60">
                {item.type === 'group' ? 'Групповой чат' : item.type === 'direct' ? 'Личный чат' : 'Сотрудник'}
              </span>
            </span>
            {checked && <Check size={18} className="text-emerald-500" />}
          </button>
        );
      })}
    </div>
  );
}

function MessengerDialog({ mode, ticket, chat, close, onCreated }: {
  mode: Mode;
  ticket: Ticket;
  chat: ChatState;
  close: () => void;
  onCreated: (url: string) => void;
}) {
  const { toast } = useToast();
  const sharing = mode === 'share';
  const [query, setQuery] = useState('');
  const [conversations, setConversations] = useState<Destination[] | null>(sharing ? null : []);
  const [staff, setStaff] = useState<Employee[] | null>(null);
  const [members, setMembers] = useState(chat.participants);
  const [target, setTarget] = useState<Choice | null>(null);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef<string | null>(null);

  useEffect(() => {
    if (!sharing) return;
    const controller = new AbortController();
    messengerApi.conversations(ticket.id, controller.signal).then(setConversations).catch(error => {
      if (!controller.signal.aborted) setError(errorMessage(error));
    });
    return () => controller.abort();
  }, [sharing, ticket.id]);

  useEffect(() => {
    const controller = new AbortController();
    setStaff(null);
    const timer = window.setTimeout(() => {
      messengerApi.staff(ticket.id, query.trim(), controller.signal).then(setStaff).catch(error => {
        if (!controller.signal.aborted) {
          setStaff([]);
          setError(errorMessage(error));
        }
      });
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [ticket.id, query]);

  const search = query.trim().toLowerCase();
  const peers = new Set(conversations?.map(item => item.peer_id));
  const matches = new Set(staff?.map(item => item.id));
  const choices: Choice[] = [
    ...(conversations ?? []).filter(item =>
      item.name.toLowerCase().includes(search) || (item.peer_id && matches.has(item.peer_id))),
    ...(staff ?? []).filter(item => !peers.has(item.id))
      .map(item => ({ ...item, type: 'employee' as const })),
  ];
  const selected = sharing ? (target ? [target.id] : []) : members.map(item => item.id);

  function select(item: Choice) {
    setError('');
    if (sharing) {
      if (item.id !== target?.id) requestId.current = null;
      setTarget(item);
    } else if (selected.includes(item.id)) {
      setMembers(members.filter(member => member.id !== item.id));
    } else if (members.length >= 100) {
      setError('Выберите не более 100 участников.');
    } else {
      setMembers([...members, item]);
    }
  }

  async function submit() {
    if (sending || (sharing && !target)) return;
    setSending(true);
    setError('');
    try {
      if (sharing && target) {
        // После таймаута повторяем ту же операцию с тем же идентификатором.
        requestId.current ??= crypto.randomUUID();
        const link = await messengerApi.share(ticket.id, {
          client_message_id: requestId.current,
          comment: comment.trim(),
          ...(target.type === 'employee' ? { peer_id: target.id } : { conversation_id: target.id }),
        });
        toast({
          title: `Заявка отправлена в чат «${target.name}»`,
          description: <a className="underline" href={link.url} target="_blank" rel="noopener noreferrer">Открыть в DIO Messenger</a>,
        });
        close();
      } else {
        const link = await messengerApi.createChat(ticket.id, selected);
        onCreated(link.url);
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={open => { if (!open && !sending) close(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/45" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[111] max-h-[92dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="text-lg font-semibold">
              {sharing ? 'Поделиться заявкой' : 'Новый чат по заявке'}
            </Dialog.Title>
            <Dialog.Close aria-label="Закрыть" disabled={sending}><X size={20} /></Dialog.Close>
          </div>
          <Dialog.Description className="my-3 text-sm">
            <span className="block text-xs opacity-60">#{ticket.number} · {ticket.type}</span>
            <span className="line-clamp-2 break-words font-medium">{ticket.title}</span>
          </Dialog.Description>

          <fieldset disabled={sending} className="space-y-3 min-w-0">
            {!sharing && (
              <>
                <p className="text-xs opacity-70">Внутренний чат. Выберите сотрудников, которые будут участвовать в обсуждении.</p>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {members.map(member => (
                    <button key={member.id} disabled={member.id === chat.actor_id}
                      onClick={() => setMembers(members.filter(item => item.id !== member.id))}
                      className="flex max-w-full items-center gap-1 bg-[var(--hover-2)] px-2 py-1 rounded-lg text-xs">
                      <span className="truncate">{member.id === chat.actor_id ? 'Вы' : member.name}</span>
                      {member.id !== chat.actor_id && <X size={13} />}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-3 opacity-50" />
              <input value={query} onChange={event => setQuery(event.target.value)} maxLength={100}
                aria-label="Поиск" placeholder={sharing ? 'Найти чат или сотрудника' : 'Добавить сотрудника'}
                className={`${field} pl-9`} />
            </div>
            {conversations && <ConversationPicker choices={choices} selected={selected} onSelect={select} />}
            {!error && (!staff || !conversations) && <Loader2 className="mx-auto animate-spin opacity-60" size={20} />}
            {!error && staff && conversations && !choices.length && <p className="text-sm opacity-60">Ничего не найдено</p>}
            {sharing && (
              <>
                {target && <p className="truncate text-sm font-medium">Кому &nbsp; {target.name}</p>}
                <textarea rows={2} maxLength={10000} value={comment} className={field}
                  aria-label="Комментарий" placeholder="Комментарий (необязательно)"
                  onChange={event => { setComment(event.target.value); requestId.current = null; }} />
              </>
            )}
            {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
            <div className="flex justify-end gap-2">
              <Dialog.Close className={action}>Отмена</Dialog.Close>
              <button disabled={sharing && !target} onClick={submit}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                {sending && <Loader2 className="animate-spin" size={16} />}
                {sharing ? 'Отправить' : 'Создать чат'}
              </button>
            </div>
          </fieldset>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function TicketMessenger({ ticket }: { ticket: Ticket }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [chat, setChat] = useState<ChatState | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    messengerApi.chat(ticket.id, controller.signal).then(setChat).catch(error => {
      if (!controller.signal.aborted && !(isAxiosError(error) && error.response?.status === 403)) {
        setFailed(true);
      }
    });
    return () => controller.abort();
  }, [ticket.id, attempt]);

  if (failed) return (
    <button className={action} onClick={() => setAttempt(attempt + 1)}>
      DIO Messenger недоступен · Повторить
    </button>
  );
  if (!chat?.enabled) return null;

  return (
    <>
      <Menu.Root modal={false}>
        <Menu.Trigger ref={trigger} className={action + ' group shrink-0 text-[var(--text-primary)] data-[state=open]:bg-[var(--hover-2)]'}>
          <MessageCircle size={17} className="text-[var(--accent)]" />
          DIO Messenger
          <ChevronDown size={15} className="transition-transform group-data-[state=open]:rotate-180" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content align="end" sideOffset={6} collisionPadding={12}
            onCloseAutoFocus={event => { if (mode) event.preventDefault(); }}
            className="z-[105] max-w-[calc(100vw-24px)] rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-1.5 text-[var(--text-primary)] shadow-xl">
            <Menu.Item className={menuItem} onSelect={() => setMode('share')}>
              <Share2 size={16} /> Отправить заявку в чат
            </Menu.Item>
            {chat.url ? (
              <Menu.Item asChild className={menuItem}>
                <a target="_blank" rel="noopener noreferrer" href={chat.url}>
                  <ExternalLink size={16} /> Открыть чат заявки
                </a>
              </Menu.Item>
            ) : chat.restricted ? (
              <Menu.Item disabled className={menuItem}>
                <LockKeyhole size={16} /> Нет доступа к чату заявки
              </Menu.Item>
            ) : (
              <Menu.Item className={menuItem} onSelect={() => setMode('create')}>
                <Plus size={16} /> Создать групповой чат
              </Menu.Item>
            )}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
      {mode && <MessengerDialog mode={mode} ticket={ticket} chat={chat} close={() => { setMode(null); trigger.current?.focus(); }}
        onCreated={url => {
          setChat({ ...chat, url });
          setMode(null);
          window.location.assign(url);
        }} />}
    </>
  );
}
