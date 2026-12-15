import { useLocation } from 'react-router-dom';
import { collectPages } from '@/shared/lib/pagination';
import { useState, useEffect, useRef, useCallback } from 'react';
import { invitationsApi, counterpartiesApi } from '@/entities/api/client';
import type { Counterparty, Invitation, UserRole } from '@/entities/types';
import { type InvitationContactPerson } from './types';
import { ROLES } from './config';

export function useInvitationsModel() {
  const [activeTab, setActiveTab] = useState<'send' | 'history'>('send');

  const {state} = useLocation();
  const projectCounterparty = typeof state?.counterpartyId === 'string' ? state.counterpartyId : '';
  // Форма
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole | ''>(projectCounterparty ? 'customer' : '');
  const [counterpartyId, setCounterpartyId] = useState(projectCounterparty);
  const [contactPersonId, setContactPersonId] = useState('');
const [contactPersons, setContactPersons] = useState<InvitationContactPerson[]>([]);
const [contactPersonsLoading, setContactPersonsLoading] = useState(false);
const [contactPersonsError, setContactPersonsError] = useState<string | null>(null);

const contactRequestSeq = useRef(0);
  const [counterparties, setCounterparties] = useState<Counterparty[]>([]);
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // История
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'used' | 'expired'>('all');

  const [revokeTarget, setRevokeTarget] = useState<Invitation | null>(null);
  const [revoking, setRevoking] = useState(false);

  const selectedRole = ROLES.find(r => r.value === role);
  const needsCounterparty = selectedRole?.group === 'client';
  const clientRoles = ROLES.filter(r => r.group === 'client');
  const staffRoles = ROLES.filter(r => r.group === 'staff');

  useEffect(() => { loadCounterparties(); }, []);

  useEffect(() => {
    if (activeTab === 'history') loadInvitations();
  }, [activeTab]);

  const loadCounterparties = async () => {
    try {
      const res = await collectPages((page, size) => counterpartiesApi.getAll(page, size));
      setCounterparties(res.items);
    } catch (e) { console.error(e); }
  };

  const loadInvitations = async () => {
    setLoading(true);
    try {
      const res = await collectPages(invitationsApi.getAll);
      setInvitations(res.items);
      setTotalItems(res.total_items);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const loadContactPersons = useCallback(async (id: string) => {
  const requestId = ++contactRequestSeq.current;

  setContactPersonsLoading(true);
  setContactPersonsError(null);

  try {
    const counterparty = await counterpartiesApi.getById(id);

    if (requestId !== contactRequestSeq.current) return;

    setContactPersons(
      (counterparty.contact_persons ?? []).map(person => ({
        id: person.id,
        full_name: person.full_name,
        user_id: person.user_id ?? null,
        position: person.position ?? null,
      })),
    );
  } catch {
    if (requestId !== contactRequestSeq.current) return;

    setContactPersons([]);
    setContactPersonsError('Не удалось загрузить контактные лица');
  } finally {
    if (requestId === contactRequestSeq.current) {
      setContactPersonsLoading(false);
    }
  }
}, []);

useEffect(() => {
  setContactPersonId('');
  setContactPersons([]);
  setContactPersonsError(null);

  if (!counterpartyId) {
    contactRequestSeq.current += 1;
    setContactPersonsLoading(false);
    return;
  }

  void loadContactPersons(counterpartyId);

  return () => {
    contactRequestSeq.current += 1;
  };
}, [counterpartyId, loadContactPersons]);

useEffect(() => {
  setContactPersonId('');
}, [role]);

  const handleSend = async () => {
    if (!email || !role) return;
    if (needsCounterparty && !counterpartyId) return;

    setSending(true);
    setError('');
    setSuccess(false);

    try {
      // 🔥 Исправлено: отправляем массив ролей
      await invitationsApi.send({
  email,
  granted_roles: [role as UserRole],
  counterparty_id: needsCounterparty ? counterpartyId : undefined,
  contact_person_id:
    needsCounterparty && contactPersonId
      ? contactPersonId
      : undefined,
});
setSuccess(true);
setEmail('');
setRole('');
setCounterpartyId('');
setContactPersonId('');
setContactPersons([]);
setContactPersonsError(null);
      setTimeout(() => setSuccess(false), 4000);
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Ошибка отправки приглашения');
    } finally {
      setSending(false);
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await invitationsApi.delete(revokeTarget.id);
      setRevokeTarget(null);
      loadInvitations();
    } catch (e) {
      console.error(e);
    } finally {
      setRevoking(false);
    }
  };

  // Фильтрация истории на клиенте
  const matching = invitations.filter(inv => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'used') return inv.is_used;
    if (statusFilter === 'expired') return !inv.is_used && new Date(inv.expires_at) < new Date();
    if (statusFilter === 'pending') return !inv.is_used && new Date(inv.expires_at) >= new Date();
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(matching.length / 15));
  useEffect(() => setPage(1), [statusFilter]);
  useEffect(() => setPage(p => Math.min(p, totalPages)), [totalPages]);
  const filteredInvitations = matching.slice((page - 1) * 15, page * 15);

  const isFormValid = email && role && (!needsCounterparty || counterpartyId);

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });

  const formatDateTime = (d: string) =>
    new Date(d).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  // Статистика
  const stats = {
    total: invitations.length,
    pending: invitations.filter(i => !i.is_used && new Date(i.expires_at) >= new Date()).length,
    used: invitations.filter(i => i.is_used).length,
    expired: invitations.filter(i => !i.is_used && new Date(i.expires_at) < new Date()).length,
  };

  return {
    activeTab, loadInvitations, totalItems, setActiveTab, success, error, email,
    setEmail, clientRoles, role, setRole, staffRoles, setCounterpartyId,
    needsCounterparty, counterpartyId, setContactPersonId, setContactPersons,
    setContactPersonsError, counterparties, contactPersonId, contactPersons,
    contactPersonsLoading, contactPersonsError, loadContactPersons, isFormValid,
    handleSend, sending, setStatusFilter, statusFilter, loading, filteredInvitations,
    formatDateTime, formatDate, setRevokeTarget, totalPages, page, setPage, invitations,
    stats, revokeTarget, revoking, handleRevoke,
  };
}
