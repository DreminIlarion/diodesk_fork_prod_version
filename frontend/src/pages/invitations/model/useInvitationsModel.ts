import { useLocation } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { isAxiosError } from 'axios';
import { collectPages } from '@/shared/lib/pagination';
import { authApi, invitationsApi, counterpartiesApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import type { Counterparty, Invitation, UserRole } from '@/entities/types';
import { roleLabel, searchKey, statusOf } from '../lib/helpers';
import { ROLES } from './config';

type Status = 'all' | ReturnType<typeof statusOf>;
const PAGE_SIZE = 15;

function errorMessage(error: unknown, fallback: string) {
  if (!isAxiosError(error)) return fallback;
  const data = error.response?.data;
  const message = data?.error?.public_message ?? data?.detail;
  return typeof message === 'string' ? message : fallback;
}

export function useInvitationsModel() {
  const { state } = useLocation();
  const projectCompanyId = typeof state?.counterpartyId === 'string' ? state.counterpartyId : '';
  const [formOpen, setFormOpen] = useState(Boolean(projectCompanyId || state?.fromProject));
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole | ''>(projectCompanyId ? 'customer' : '');
  const [counterpartyId, setCounterpartyId] = useState<string>(projectCompanyId);
  const [contactPersonId, setContactPersonId] = useState('');
  const [contactPersons, setContactPersons] = useState<NonNullable<Counterparty['contact_persons']>>([]);
  const [contactPersonsLoading, setContactPersonsLoading] = useState(false);
  const [contactPersonsError, setContactPersonsError] = useState<string | null>(null);
  const [counterparties, setCounterparties] = useState<Counterparty[]>([]);
  const [companyError, setCompanyError] = useState(false);
  const [companyLoading, setCompanyLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<Status>('all');
  const [revokeTarget, setRevokeTarget] = useState<Invitation | null>(null);
  const [revoking, setRevoking] = useState(false);
  const canReset = useAuthStore(state => state.user?.roles?.includes('admin') ?? false);
  const [resetTarget, setResetTarget] = useState('');
  const [requestingReset, setRequestingReset] = useState(false);
  const [now, setNow] = useState(Date.now);
  const needsCounterparty = ROLES.find(r => r.value === role)?.group === 'client';
  const companies = useMemo(() => new Map(counterparties.map(c => [c.id, c])), [counterparties]);
  const historyRequest = useRef(0);
  const contactRequest = useRef(0);

  const loadCounterparties = useCallback(async () => {
    setCompanyLoading(true);
    setCompanyError(false);
    try {
      const result = await collectPages((page, size) => counterpartiesApi.getAll(page, size));
      setCounterparties(result.items);
    } catch { setCompanyError(true); }
    finally { setCompanyLoading(false); }
  }, []);

  const loadInvitations = useCallback(async () => {
    const request = ++historyRequest.current;
    setLoading(true);
    setHistoryError('');
    try {
      const { items } = await collectPages(invitationsApi.getAll);
      if (request !== historyRequest.current) return;
      setNow(Date.now());
      setInvitations(items.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)));
    } catch (e) {
      if (request === historyRequest.current) setHistoryError(errorMessage(e, 'Не удалось загрузить приглашения'));
    } finally {
      if (request === historyRequest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCounterparties();
    void loadInvitations();
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [loadCounterparties, loadInvitations]);

  const loadContactPersons = useCallback(async () => {
    const request = ++contactRequest.current;
    setContactPersons([]);
    setContactPersonsError(null);
    setContactPersonsLoading(Boolean(counterpartyId));
    if (!counterpartyId) return;
    try {
      const company = await counterpartiesApi.getById(counterpartyId);
      if (request === contactRequest.current) setContactPersons(company.contact_persons ?? []);
    } catch {
      if (request === contactRequest.current) setContactPersonsError('Не удалось загрузить контактные лица');
    } finally {
      if (request === contactRequest.current) setContactPersonsLoading(false);
    }
  }, [counterpartyId]);

  useEffect(() => {
    void loadContactPersons();
    return () => { contactRequest.current++; };
  }, [loadContactPersons]);

  function selectCompany(id: string) {
    setCounterpartyId(id);
    setContactPersonId('');
    setError('');
  }

  function selectRole(next: UserRole) {
    setRole(next);
    if (ROLES.find(r => r.value === next)?.group === 'staff') selectCompany('');
    setError('');
  }

  function openForm(previous?: Invitation) {
    const previousRole = previous?.granted_roles?.[0] ?? previous?.assigned_role;
    setEmail(previous?.email ?? '');
    setRole(previousRole && ROLES.some(r => r.value === previousRole) ? previousRole : projectCompanyId && !previous ? 'customer' : '');
    selectCompany(previous ? previous.counterparty_id ?? '' : projectCompanyId);
    setNotice('');
    setFormOpen(true);
  }

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isFormValid = validEmail && !!role &&
    (!needsCounterparty || companies.has(counterpartyId));

  async function handleSend() {
    if (!isFormValid || !role || sending) return;
    setSending(true);
    setError('');
    try {
      await invitationsApi.send({
        email: email.trim(), granted_roles: [role],
        counterparty_id: needsCounterparty ? counterpartyId : undefined,
        contact_person_id: needsCounterparty && contactPersonId ? contactPersonId : undefined,
      });
      setNotice('Приглашение создано для ' + email.trim());
      setFormOpen(false);
      setStatusFilter('all');
      setQuery('');
      setPage(1);
      void loadInvitations();
    } catch (e) {
      const response = isAxiosError(e) ? e.response : undefined;
      const code = response?.data?.error?.code;
      if (response?.status === 409 && code === 'USER_ALREADY_REGISTERED' && canReset) {
        setFormOpen(false);
        setResetTarget(email.trim());
      } else {
        setError(errorMessage(e, 'Не удалось отправить приглашение'));
      }
    }
    finally { setSending(false); }
  }

  async function requestReset() {
    if (!canReset || !resetTarget || requestingReset) return;
    setRequestingReset(true);
    setError('');
    try {
      await authApi.requestPasswordReset(resetTarget);
      setNotice('Запрос на восстановление пароля принят для ' + resetTarget);
      setResetTarget('');
    } catch (e) {
      setError(isAxiosError(e) && e.response?.status === 429
        ? 'Слишком много запросов. Повторите попытку позже.'
        : 'Не удалось отправить запрос. Попробуйте ещё раз.');
    } finally {
      setRequestingReset(false);
    }
  }

  async function handleRevoke() {
    if (!revokeTarget || revoking) return;
    setRevoking(true);
    setError('');
    try {
      await invitationsApi.delete(revokeTarget.id);
      setNotice('Приглашение для ' + revokeTarget.email + ' отозвано');
      setRevokeTarget(null);
      void loadInvitations();
    } catch (e) { setError(errorMessage(e, 'Не удалось отозвать приглашение')); }
    finally { setRevoking(false); }
  }

  const stats = { all: invitations.length, pending: 0, used: 0, expired: 0 };
  const search = searchKey(query);
  const matching = invitations.filter(inv => {
    const status = statusOf(inv, now);
    stats[status]++;
    if (statusFilter !== 'all' && status !== statusFilter) return false;
    const company = companies.get(inv.counterparty_id ?? '');
    return !search || [inv.email, roleLabel(inv), company?.name, company?.inn].some(value => value && searchKey(value).includes(search));
  });
  const totalPages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  useEffect(() => setPage(p => Math.min(p, totalPages)), [totalPages]);
  const rows = matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return {
    canReset, resetTarget, setResetTarget, requestReset, requestingReset,
    formOpen, openForm, setFormOpen, error, setError, email, setEmail, role, selectRole,
    needsCounterparty, selectCompany, counterpartyId, companies, counterparties,
    companyError, companyLoading, loadCounterparties, contactPersonId, setContactPersonId,
    contactPersons, contactPersonsLoading, contactPersonsError, loadContactPersons,
    validEmail, isFormValid, handleSend, sending, notice, setNotice, query, setQuery, statusFilter,
    setStatusFilter, loading, historyError, loadInvitations, rows, totalPages, page,
    setPage, stats, now, matched: matching.length, revokeTarget, setRevokeTarget, revoking, handleRevoke,
  };
}

export type InvitationsModel = ReturnType<typeof useInvitationsModel>;
