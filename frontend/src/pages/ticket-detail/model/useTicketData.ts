import { collectPages } from '@/shared/lib/pagination';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, History, Settings, MessageCircle } from 'lucide-react';
import { ticketsApi, usersApi, counterpartiesApi, projectsApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useToast } from '@/shared/ui/use-toast';
import type { Ticket, Comment, SimpleUser, Project } from '@/entities/types';
import { type DescriptionBlock } from '@/features/ticket-editor/TicketEditor';
import { type NormalizedComments } from './types';
import { hasAnyRole, hasRole } from '../lib/helpers';
import { BLOCKED_TRANSITIONS, STATUS_PERMISSIONS, STATUS_TRANSITIONS } from './config';

function personName(person?: {full_name?: string | null; username?: string | null; email?: string} | null) {
  return [person?.full_name, person?.username, person?.email]
    .map(value => value?.trim()).find(value => value && value !== 'None');
}

export function useTicketData() {

  const [imagePreviews, setImagePreviews] = useState<Record<string, string>>({});
  const [previewErrors, setPreviewErrors] = useState<Record<string, string>>({});
  const [previewFile, setPreviewFile] = useState<any>(null);

  const [normalizedComments, setNormalizedComments] = useState<NormalizedComments>({
    byId: new Map(), byParent: new Map(), rootIds: [],
  });
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentsTotalItems, setCommentsTotalItems] = useState(0);
  const [hasMoreComments, setHasMoreComments] = useState(true);
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);
  const [commentsPage, setCommentsPage] = useState(1);

  const { ticketNumber } = useParams<{ ticketNumber: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { toast } = useToast();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [expandedHistory, setExpandedHistory] = useState(false);

  const [showAssigneeModal, setShowAssigneeModal] = useState(false);

  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [updatingAssignee, setUpdatingAssignee] = useState(false);
  const [searchUser, setSearchUser] = useState('');

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletedReply,setDeletedReply] = useState<{id:string} | null>(null);
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null);

  const [archiving, setArchiving] = useState(false);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);

  // Roles
  const userRoles = user?.roles ?? [];
  const isStaff = hasAnyRole(userRoles, ['admin', 'support_agent', 'support_manager']);
  const canChangeStatus = hasRole(userRoles, 'admin') ||
    (ticket?.status && STATUS_PERMISSIONS[ticket.status]?.some(role => hasRole(userRoles, role))) || false;
  const canShowManage = isStaff;
  const canViewCustomers = isStaff || hasRole(userRoles, 'customer_admin');

  const [searchParams, setSearchParams] = useSearchParams();
  const { state } = useLocation();
  const tabParam = searchParams.get('tab');
  const activeTab: 'chat' | 'details' | 'history' | 'manage' =
    tabParam === 'manage' && canShowManage ? 'manage' :
    tabParam === 'chat' || tabParam === 'history' ? tabParam : 'details';
  const setActiveTab = (tab: typeof activeTab) => {
    const params = new URLSearchParams(searchParams);
    if (tab === 'details') params.delete('tab');
    else params.set('tab', tab);
    setSearchParams(params, {replace:true, state});
  };

  const canArchive = useCallback(() => {
    if (!ticket || !user) return false;
    if (ticket.is_archived) return false;
    const isCreatorOrReporter = user.id === ticket.created_by || user.id === ticket.reporter_id;
    const staff = hasAnyRole(userRoles, ['admin', 'support_manager', 'support_agent']);
    return isCreatorOrReporter || staff;
  }, [ticket, user, userRoles]);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [messageType, setMessageType] = useState<'public' | 'internal'>('public');

  const [supportUsers, setSupportUsers] = useState<SimpleUser[]>([]);
  const [loadingSupports, setLoadingSupports] = useState(false);

  const [commentSortOrder, setCommentSortOrder] = useState<'newest' | 'oldest'>('oldest');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const canAssign = isStaff && !ticket?.is_archived &&
    ['open', 'in_progress', 'waiting', 'reopened', 'resolved'].includes(ticket?.status || '');

  const [counterparty, setCounterparty] = useState<any | null>(null);
  const directory = useRef(new Map<string, string>());
  const [actorNames, setActorNames] = useState<Map<string, string>>(new Map());

  const [project, setProject] = useState<Project | null>(null);
  const [loadingProject, setLoadingProject] = useState(false);

  // Редактирование
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescBlocks, setEditDescBlocks] = useState<DescriptionBlock[]>([]);
  const [editPriority, setEditPriority] = useState<string>('medium');
  const [editTags, setEditTags] = useState<Array<{ name: string; color: string }>>([]);
  const [editNewTag, setEditNewTag] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Computed
  const sortedRootComments = useMemo(() => {
    const roots = normalizedComments.rootIds
      .map(id => normalizedComments.byId.get(id))
      .filter(Boolean) as Comment[];
    return [...roots].sort((a, b) =>
      commentSortOrder === 'newest'
        ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        : new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }, [normalizedComments, commentSortOrder]);

  // The ticket mutation responses do not include the activity log.
  const historyTicketId = ticket?.id;
  useEffect(() => {
    if (!historyTicketId || activeTab !== 'history') return;
    let stale = false;
    collectPages((page, size) => ticketsApi.getHistory(historyTicketId, page, size))
      .then(({items}) => {
        if (!stale) setTicket(prev => prev?.id === historyTicketId ? {...prev, history:items} : prev);
      })
      .catch(() => {
        if (!stale) toast({title:'Не удалось обновить историю', variant:'destructive'});
      });
    return () => { stale = true; };
  }, [activeTab, historyTicketId, toast]);

  const sortedHistory = useMemo(() => {
    return [...(ticket?.history || [])].sort((a, b) =>
      new Date(b.occurred_on).getTime() - new Date(a.occurred_on).getTime()
    );
  }, [ticket?.history]);

  const availableStatuses = useMemo(
    () => ticket && !ticket.is_archived && canChangeStatus
      ? (STATUS_TRANSITIONS[ticket.status] ?? []).filter(status => !BLOCKED_TRANSITIONS[status])
      : [],
    [ticket?.status, ticket?.is_archived, canChangeStatus]
  );

  const canWriteInternal = isStaff;

  const tabs = useMemo(() => {
    const t: { id: typeof activeTab; label:string; icon:typeof FileText; count?:number }[] = [
      { id: 'details' as const, label: 'Описание', icon: FileText },
      { id: 'chat' as const, label: 'Чат', icon: MessageCircle, count: commentsTotalItems },
      { id: 'history' as const, label: 'История', icon: History, count: ticket?.history?.length },
    ];
    if (canShowManage) {
      t.push({ id: 'manage' as const, label: 'Управление', icon: Settings, count: undefined });
    }
    return t;
  }, [commentsTotalItems, ticket?.history?.length, canShowManage]);

  /* ═══════════════════════════════════════════════════════════════════
     LOADERS
     ═══════════════════════════════════════════════════════════════════ */

  const loadSupportUsers = useCallback(async () => {
    setLoadingSupports(true);
    try {
      const r = await usersApi.directory();
      const staff = r.items.filter(u =>
        hasAnyRole(u.roles, ['admin', 'support_agent', 'support_manager', 'executor'])
      );
      setSupportUsers(staff);

      r.items.forEach((u: SimpleUser) => {
        directory.current.set(u.id, personName(u) || 'Без имени');
      });
    } catch {
      toast({ title: 'Ошибка', description: 'Не удалось загрузить исполнителей', variant: 'destructive' });
    } finally {
      setLoadingSupports(false);
    }
  }, [toast]);

  useEffect(() => { if (isStaff) loadSupportUsers(); }, [isStaff, loadSupportUsers]);

  const getAssigneeName = useCallback(() => {
    if (!ticket?.assignee_id) return null;
    const id = ticket.assignee_id;
    return personName(ticket.assignee?.id === id ? ticket.assignee : null)
      || personName(supportUsers.find(u => u.id === id))
      || actorNames.get(id)
      || directory.current.get(id)
      || (user?.user_id === id ? personName(user) : null)
      || 'Имя сотрудника недоступно';
  }, [ticket?.assignee_id, ticket?.assignee, supportUsers, user, actorNames]);

  const filteredUsers = useMemo(() => {
    const query = searchUser.trim().toLowerCase();

    return supportUsers
      .filter(u =>
        !query ||
        u.full_name?.toLowerCase().includes(query) ||
        u.username?.toLowerCase().includes(query) ||
        u.email?.toLowerCase().includes(query)
      )
      .sort((a, b) => {
        // Текущий пользователь всегда первый
        if (a.id === user?.id) return -1;
        if (b.id === user?.id) return 1;

        // Текущий исполнитель — следующим
        if (a.id === ticket?.assignee_id) return -1;
        if (b.id === ticket?.assignee_id) return 1;

        const nameA = a.full_name || a.username || a.email || '';
        const nameB = b.full_name || b.username || b.email || '';

        return nameA.localeCompare(nameB, 'ru');
      });
  }, [
    supportUsers,
    searchUser,
    user?.id,
    ticket?.assignee_id,
  ]);

  const formatRelativeTime = useCallback((d: string) => {
    const ms = Date.now() - new Date(d).getTime();
    const m = Math.floor(ms / 60000), h = Math.floor(ms / 3600000), dd = Math.floor(ms / 86400000);
    if (m < 1) return 'только что';
    if (m < 60) return `${m} мин. назад`;
    if (h < 24) return `${h} ч. назад`;
    if (dd === 1) return 'вчера';
    if (dd < 7) return `${dd} дн. назад`;
    return new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  }, []);

  const getAuthorName = useCallback((c: Comment) => {
    const fullName = c.author_full_name?.trim();
    if (fullName && fullName !== 'None') return fullName;
    const nameFromCache = directory.current.get(c.author_id);
    if (nameFromCache && nameFromCache !== 'None') return nameFromCache;
    if (user && (user.user_id === c.author_id || ('id' in user && user.id === c.author_id))) {
      const name = user?.full_name || user?.username || user?.email;
      return name === 'None' ? 'ФИО не указано' : name;
    }
    const fromSupport = supportUsers.find(u => u.id === c.author_id);
    if (fromSupport) {
      const name = fromSupport.full_name || fromSupport.username || fromSupport.email;
      return name === 'None' ? 'ФИО не указано' : name;
    }
    const actorName = actorNames.get(c.author_id);
    if (actorName) return actorName;
    const roleMap: Record<string, string> = {
      admin: 'Поддержка', support_agent: 'Агент поддержки', support_manager: 'Менеджер',
      customer: 'Клиент', customer_admin: 'Администратор контрагента', executor: 'Исполнитель',
    };
    return roleMap[c.author_role] || 'Пользователь';
  }, [user, supportUsers, actorNames]);

  const loadActorNames = useCallback(async (ticket: Ticket) => {
    const { history = [], counterparty_id: counterpartyId } = ticket;
    const actorIds = [...new Set(history.map(e => e.actor_id).filter(Boolean))];
    if (ticket?.reporter_id) actorIds.push(ticket.reporter_id);
    if (ticket?.created_by) actorIds.push(ticket.created_by);
    if (ticket?.assignee_id) actorIds.push(ticket.assignee_id);
    if (!actorIds.length) return;

    const names = new Map<string, string>(directory.current);
    for (const person of [ticket.assignee, ticket.reporter]) {
      const name = personName(person);
      if (person && name) names.set(person.id, name);
    }
    const ownId = user?.user_id || (user && 'id' in user ? user.id : null);
    if (typeof ownId === 'string' && !names.has(ownId))
      names.set(ownId, user?.full_name?.trim() || user?.username || user?.email || 'Вы');
    for (const entry of history) {
      if (entry.actor_full_name?.trim()) names.set(entry.actor_id, entry.actor_full_name.trim());
    }

    if (canViewCustomers && counterpartyId && actorIds.some(id => !names.has(id))) {
      try {
        const r = await collectPages((page, size) => usersApi.getCustomers(counterpartyId, page, size));
        r.items.forEach((u: any) => names.set(u.id, u.full_name || u.username || u.email));
      } catch { }
    }

    setActorNames(names);
  }, [user, canViewCustomers]);

  const [commentsFailed,setCommentsFailed] = useState(false);
  const request = useRef(0);
  const loadComments = useCallback(async (tid: string, page = 1, append = false, refreshLatest = false) => {
    const version = ++request.current;
    setCommentsFailed(false);
    append ? setLoadingMoreComments(true) : setLoadingComments(true);
    try {
      const r = await ticketsApi.getComments(tid, { include_internal: canWriteInternal, page, size: 15 });
      if (request.current !== version) return;
      const byId = new Map<string, Comment>();
      const byParent = new Map<string, string[]>();
      const rootIds: string[] = [];
      r.items.forEach((c: Comment) => {
        byId.set(c.id, c);
        if (c.parent_comment_id) { byParent.set(c.parent_comment_id, [...(byParent.get(c.parent_comment_id) || []), c.id]); }
        else rootIds.push(c.id);
      });
      if (append || refreshLatest) {
        setNormalizedComments(prev => {
          const nb = new Map(prev.byId); const np = new Map(prev.byParent); const nr = [...prev.rootIds];
          byId.forEach((c, id) => { if (refreshLatest || !nb.has(id)) nb.set(id, c); });
          byParent.forEach((ch, pid) => { np.set(pid, Array.from(new Set([...(np.get(pid) || []), ...ch]))); });
          rootIds.forEach(id => { if (!nr.includes(id)) nr.push(id); });
          return { byId: nb, byParent: np, rootIds: nr };
        });
      } else { setNormalizedComments({ byId, byParent, rootIds }); }
      setCommentsTotalItems(r.total_items);
      if (!refreshLatest) {
        setCommentsPage(r.page);
        setHasMoreComments(r.page < r.total_pages);
      }
    } catch {
      if (request.current !== version) return;
      setCommentsFailed(true);
      toast({ title: 'Ошибка', description: 'Не удалось загрузить комментарии', variant: 'destructive' });
    } finally {
      if (request.current === version) { setLoadingComments(false); setLoadingMoreComments(false); }
    }
  }, [canWriteInternal, toast]);

  const loadMoreComments = useCallback(async () => {
    if (!ticket?.id || loadingMoreComments || !hasMoreComments) return;
    await loadComments(ticket.id, commentsPage + 1, true);
  }, [ticket?.id, commentsPage, hasMoreComments, loadingMoreComments, loadComments]);


  const loadTicketByNumber = useCallback(async (number: string) => {
    setLoading(true);
    try {
      if (!directory.current.size) {
        try {
          const usersResp = await usersApi.directory();
          usersResp.items.forEach((u: any) => {
            const name = personName(u) || 'Без имени';
            directory.current.set(u.id, name);
          });
        } catch { }
      }

      const data = await ticketsApi.getByNumber(number);
      if (data) {
        const tid = data.id;
        const historyData = await collectPages((page, size) =>
          ticketsApi.getHistory(tid, page, size)).catch(() => ({ items: [] }));
        data.history = historyData.items || [];
        setTicket(data);
        if (data.history?.length || data.reporter_id || data.created_by || data.assignee_id) {
          await loadActorNames(data);
        }
        if (data.counterparty_id) {
          try { setCounterparty(await counterpartiesApi.getById(data.counterparty_id)); }
          catch { setCounterparty(null); }
        } else setCounterparty(null);
        void loadComments(tid, 1, false);
      } else {
        toast({ title: 'Ошибка', description: 'Заявка не найдена', variant: 'destructive' });
        navigate('/tickets');
      }
    } catch {
      toast({ title: 'Ошибка', description: 'Не удалось загрузить заявку', variant: 'destructive' });
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  }, [loadComments, loadActorNames, toast, navigate]);

  useEffect(() => {
    let cancelled = false;

    const projectId = ticket?.project_id;

    if (!projectId) {
      setProject(null);
      setLoadingProject(false);
      return;
    }

    setLoadingProject(true);

    projectsApi
      .getById(projectId)
      .then((data) => {
        if (!cancelled) {
          setProject(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProject(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingProject(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [ticket?.project_id]);

  /* ═══════════════════════════════════════════════════════════════════
     HANDLERS
     ═══════════════════════════════════════════════════════════════════ */

  const normalizeText = (t: string) => t.trim().replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');

  const handleSendMessage = useCallback(async (files: any[]): Promise<string | null> => {
    const tm = message.trim();
    if ((!tm && !files.length) || !ticket?.id) return null;
    setSending(true);
    try {
      const nc = await ticketsApi.addComment(ticket.id, tm || '(вложения)', messageType);
      setNormalizedComments(prev => {
        const nb = new Map(prev.byId); nb.set(nc.id, nc);
        const nr = [...prev.rootIds]; if (!nc.parent_comment_id) nr.unshift(nc.id);
        return { ...prev, byId: nb, rootIds: nr };
      });
      setCommentsTotalItems(p => p + 1);
      setMessage('');
      return nc.id;
    } catch {
      toast({ title: 'Ошибка', description: 'Не удалось отправить', variant: 'destructive' });
      return null;
    } finally {
      setSending(false);
    }
  }, [message, ticket?.id, messageType, toast]);

  const handleEditComment = useCallback(async (cid: string, newText: string) => {
    if (!ticket?.id) return;
    setNormalizedComments(prev => {
      const nb = new Map(prev.byId); const ex = nb.get(cid);
      if (ex) nb.set(cid, { ...ex, text: newText, edited_at: new Date().toISOString() });
      return { ...prev, byId: nb };
    });
    try { await ticketsApi.editComment(ticket.id, cid, newText); }
    catch { toast({ title: 'Ошибка', variant: 'destructive' }); await loadComments(ticket.id, 1, false); }
  }, [ticket?.id, toast, loadComments]);

  const handleDeleteComment = useCallback(async (cid: string) => {
    if (!ticket?.id) return;
    const del = normalizedComments.byId.get(cid);
    if (del) {
      setNormalizedComments(prev => {
        const nb = new Map(prev.byId); nb.delete(cid);
        const nr = prev.rootIds.filter(id => id !== cid);
        if (del.parent_comment_id) {
          const np = new Map(prev.byParent);
          np.set(del.parent_comment_id, (np.get(del.parent_comment_id) || []).filter(id => id !== cid));
          return { ...prev, byId: nb, byParent: np, rootIds: nr };
        }
        return { ...prev, byId: nb, rootIds: nr };
      });
      if (!del.parent_comment_id) setCommentsTotalItems(p => Math.max(0,p - 1));
    }
    try {
      await ticketsApi.deleteComment(ticket.id, cid);
      setDeletedReply({id:cid});
    }
    catch { toast({ title: 'Ошибка', variant: 'destructive' }); await loadComments(ticket.id, 1, false); }
  }, [ticket?.id, normalizedComments, toast, loadComments]);

  const handleSendReply = useCallback(async (pid: string, text: string, internal: boolean): Promise<Comment | null> => {
    const n = normalizeText(text);
    if (!n || !ticket?.id) return null;
    try {
      const nr = await ticketsApi.replyToComment(ticket.id, pid, n, internal ? 'internal' : 'public');
      setNormalizedComments(prev => {
        const nb = new Map(prev.byId); nb.set(nr.id, nr);
        const np = new Map(prev.byParent); np.set(pid, [...(prev.byParent.get(pid) || []), nr.id]);
        return { ...prev, byId: nb, byParent: np };
      });
      return nr;
    } catch {
      toast({ title: 'Ошибка', variant: 'destructive' });
      return null;
    }
  }, [ticket?.id, messageType, toast]);

  const [actorPhotos, setActorPhotos] = useState<Record<string, string>>({});
  const photoIds = [...new Set([
    ticket?.reporter_id, ticket?.created_by, ticket?.assignee_id,
    ...Array.from(normalizedComments.byId.values(), comment => comment.author_id),
  ].filter((id): id is string => !!id && id !== user?.id))].sort().join(',');

  useEffect(() => {
    setActorPhotos({});
    if (!photoIds) return;
    const controller = new AbortController();
    usersApi.getAvatars(photoIds.split(','), controller.signal)
      .then(photos => {
        if (!controller.signal.aborted) setActorPhotos(photos);
      })
      .catch(() => { /* Для недоступных фотографий остаются обычные иконки. */ });
    return () => controller.abort();
  }, [photoIds, user?.id]);

  const getAvatar = useCallback((id?: string | null) => {
    if (!id) return;
    if (id === user?.id) return user?.avatar_url;
    return actorPhotos[id];
  }, [user, actorPhotos]);

  return {
    getAvatar, setReplyingTo, setReplyText, setNormalizedComments, setDownloadingId, toast,
    canChangeStatus, ticket, setUpdatingStatus, setTicket,
    setUpdatingAssignee, supportUsers, setActorNames, loadActorNames,
    setShowAssigneeModal, setSearchUser, setArchiving, setShowArchiveConfirm,
    setEditTitle, setEditDescBlocks, setEditPriority, setEditTags, setShowEditModal,
    setSavingEdit, editDescBlocks, editTitle, editPriority, editTags,
    activeTab, previewErrors, setImagePreviews, setPreviewErrors,
    ticketNumber, loadTicketByNumber, setPreviewFile, project, loading, navigate, user,
    isStaff, tabs, setActiveTab, commentsTotalItems, setCommentSortOrder,
    commentSortOrder, canWriteInternal, message, setMessage, handleSendMessage, sending,
    messageType, setMessageType, loadComments, chatContainerRef, loadMoreComments, commentsFailed,
    loadingComments, sortedRootComments, loadingMoreComments, replyingTo,
    handleSendReply, handleEditComment, setCommentToDelete, setShowDeleteConfirm,
    replyText, deletedReply, getAuthorName, formatRelativeTime, hasMoreComments,
    imagePreviews, sortedHistory, expandedHistory, actorNames, setExpandedHistory,
    canShowManage, availableStatuses, updatingStatus, canAssign, loadSupportUsers,
    getAssigneeName, canArchive, archiving, loadingProject, counterparty, previewFile,
    showAssigneeModal, updatingAssignee, searchUser,
    loadingSupports, filteredUsers, showEditModal, savingEdit, editNewTag,
    setEditNewTag, showDeleteConfirm, commentToDelete, handleDeleteComment,
    showArchiveConfirm,
  };
}
