import { collectPages } from '@/shared/lib/pagination';
import { useState, useEffect, useCallback, useRef } from 'react';
import { contractsApi } from '@/entities/api/client';
import type { Contract } from '@/entities/types';
import { type ContractRateInput } from './types';
import { parseContractRate, isInvalidContractRate } from '../lib/helpers';
import { CONTRACT_RATE_VALIDATION_ERROR, EMPTY_RATE } from './config';

export function useContractsTabModel({
  counterpartyId,
  projectId,
  onCountChange,
}: {
  counterpartyId: string;
  projectId?: string;
  onCountChange?: (n: number) => void;
}) {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [rateValidationAttempted, setRateValidationAttempted] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Модалка «Привязать существующий» — только для проекта
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkOptions, setLinkOptions] = useState<Contract[]>([]);
  const [linkError,setLinkError] = useState('');
  const [loadingLink, setLoadingLink] = useState(false);

  const formRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState({
    name: '',
    date_start: '',
    date_end: '',
    status: 'Договор оформлен и подписан',
    type: 'ИТС' as string,
    period: 'Год' as string,
    sum: '',
  });

  const [rates, setRates] = useState<ContractRateInput[]>([]);

  const fieldCls = `
    mt-1.5 w-full min-h-[46px] rounded-xl border
    border-[var(--border-color)] bg-[var(--hover-2)]
    px-3.5 py-3 text-base text-[var(--text-primary)]
    placeholder-[var(--text-muted)]
    transition-all
    focus:outline-none focus:border-[var(--accent)]/40
    focus:ring-2 focus:ring-[var(--accent-ring)]
  `;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await contractsApi.list({
        counterparty_id: counterpartyId,
        ...(projectId ? { project_id: projectId } : {}),
        page,
        size: 10,
      });

      const items = res.items ?? [];
      const count = Number(res.total_items ?? 0);

      setContracts(items);
      setTotalPages(Math.max(1, Number(res.total_pages) || 1));
      setTotalItems(count);
      onCountChange?.(count);
    } catch {
      setError('Не удалось загрузить договоры');
    } finally {
      setLoading(false);
    }
  }, [counterpartyId, projectId, page, onCountChange]);

  useEffect(() => {
    void load();
  }, [load]);

  // Загрузка списка для модалки «Привязать существующий»
  useEffect(() => {
    if (!showLinkModal || !projectId) return;
    setLinkError('');
    setLoadingLink(true);
    collectPages((page, size) => contractsApi.list({ counterparty_id: counterpartyId, page, size }))
      .then(res => setLinkOptions(res.items ?? []))
      .catch(() => setLinkError('Не удалось получить договоры контрагента'))
      .finally(() => setLoadingLink(false));
  }, [showLinkModal, counterpartyId, projectId]);

  const resetForm = () => {
    setForm({
      name: '',
      date_start: '',
      date_end: '',
      status: 'Договор оформлен и подписан',
      type: 'ИТС',
      period: 'Год',
      sum: '',
    });

    setRates([]);
    setRateValidationAttempted(false);
    setEditingId(null);
    setFormError(null);
    setShowForm(false);
  };

  const scrollToForm = () => {
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const startCreate = () => {
    resetForm();
    setShowForm(true);
    scrollToForm();
  };

  const startEdit = (contract: Contract) => {
    const contractRates = Array.isArray(contract.rates) ? contract.rates : [];

    setEditingId(contract.id);
    setForm({
      name: contract.name,
      date_start: contract.date_start,
      date_end: contract.date_end ?? '',
      status: contract.status,
      type: contract.type,
      period: contract.period ?? '',
      sum:
        contract.sum === null || contract.sum === undefined
          ? ''
          : String(contract.sum),
    });

    setRates(
      contractRates.length
        ? contractRates.map(rate => ({
            type_rate: rate.type_rate,
            rate: parseContractRate(rate.rate),
            unit_measurement_rate: rate.unit_measurement_rate,
            hours_subscription: rate.hours_subscription ?? null,
            hours_its: rate.hours_its ?? null,
          }))
        : [],
    );

    setRateValidationAttempted(false);
    setFormError(null);
    setShowForm(true);
    setExpandedId(null);
    setConfirmDeleteId(null);
    scrollToForm();
  };

  const handleSave = async () => {
    if (
      !form.name.trim() ||
      !form.date_start ||
      !form.status.trim() ||
      !form.type.trim()
    ) {
      setFormError(
        'Заполните обязательные поля: наименование, дата начала, статус и вид договора.',
      );
      return;
    }

    const invalidRateIndex = rates.findIndex(isInvalidContractRate);

    if (invalidRateIndex !== -1) {
      setRateValidationAttempted(true);
      setFormError(CONTRACT_RATE_VALIDATION_ERROR);
      return;
    }

    setRateValidationAttempted(false);

    if (form.date_end && form.date_end < form.date_start) {
      setFormError('Дата окончания раньше начала договора.');
      return;
    }
    const sumValue = form.sum.trim() ? Number(form.sum.replace(',', '.')) : null;

    if (sumValue !== null && (!Number.isFinite(sumValue) || sumValue < 0)) {
      setFormError('Сумма договора должна быть числом не меньше 0.');
      return;
    }

    const hasInvalidHours = rates.some(rate => {
      const thresholdRate = ['До превышения', 'После превышения'].includes(
        rate.type_rate.trim(),
      );

      if (!thresholdRate) return false;

      const hours =
        form.type === 'ИТС'
          ? rate.hours_its
          : form.type === 'Сопровождение'
            ? rate.hours_subscription
            : null;

      if (hours === null || hours === undefined) return false;

      const value = Number(hours);
      return !Number.isInteger(value) || value < 0;
    });

    if (hasInvalidHours) {
      setFormError('Количество часов должно быть целым числом не меньше 0.');
      return;
    }

    setSaving(true);
    setFormError(null);

    const payloadBase = {
      name: form.name.trim(),
      date_start: form.date_start,
      date_end: form.date_end || null,
      status: form.status.trim(),
      type: form.type.trim(),
      period: form.period.trim() || null,
      sum: sumValue,
      rates: rates.map(rate => {
        const rateType = rate.type_rate.trim();
        const isThresholdRate = ['До превышения', 'После превышения'].includes(rateType);
        const showItsHours = isThresholdRate && form.type === 'ИТС';
        const showSubscriptionHours = isThresholdRate && form.type === 'Сопровождение';

        return {
          type_rate: rateType,
          rate: parseContractRate(rate.rate),
          unit_measurement_rate: rate.unit_measurement_rate.trim(),
          hours_subscription:
            showSubscriptionHours && rate.hours_subscription != null
              ? Number(rate.hours_subscription)
              : null,
          hours_its:
            showItsHours && rate.hours_its != null
              ? Number(rate.hours_its)
              : null,
        };
      }),
    };

    try {
      if (editingId) {
        await contractsApi.update(editingId, payloadBase);
      } else {
        await contractsApi.create({
          counterparty_id: counterpartyId,
          ...(projectId ? { project_ids: [projectId] } : {}),
          ...payloadBase,
        });
      }

      resetForm();
      await load();
    } catch (e: any) {
      setFormError(
        typeof e?.response?.data?.error?.message === 'string'
          ? e.response.data.error.message
          : typeof e?.response?.data?.detail === 'string'
            ? e.response.data.detail
            : 'Не удалось сохранить договор',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setDeleteError(null);

    try {
      if (projectId) {
        // На проекте — только отвязываем, договор остаётся у контрагента
        await contractsApi.unlinkProject(id, projectId);
      } else {
        await contractsApi.remove(id);
      }
      setConfirmDeleteId(null);

      if (contracts.length === 1 && page > 1) {
        setPage(currentPage => Math.max(1, currentPage - 1));
      } else {
        await load();
      }
    } catch {
      setDeleteError(
        projectId
          ? 'Не удалось отвязать договор. Попробуйте ещё раз.'
          : 'Не удалось удалить договор. Попробуйте ещё раз.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  const setRate = (index: number, patch: Partial<ContractRateInput>) => {
    setRates(current =>
      current.map((rate, rateIndex) =>
        rateIndex === index ? { ...rate, ...patch } : rate,
      ),
    );
  };

  const addRate = () => {
    setRates(current => [...current, { ...EMPTY_RATE, rate: Number.NaN }]);
  };

  const removeRate = (index: number) => {
    setRates(current => current.filter((_, rateIndex) => rateIndex !== index));
  };

  const fmtDate = (dateValue: string | null | undefined) => {
    if (!dateValue) return '—';

    const dateString = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
      ? `${dateValue}T00:00:00`
      : dateValue;

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return dateValue;

    return date.toLocaleDateString('ru-RU');
  };

  const formatMoney = (value: any): string | null => {
    if (value === null || value === undefined || value === '') return null;
    const amount = Number(value);
    return Number.isFinite(amount)
      ? `${amount.toLocaleString('ru-RU')} ₽`
      : `${value} ₽`;
  };

  return {
    totalItems, load, loading, projectId, setShowLinkModal, saving, showForm, resetForm,
    startCreate, formRef, editingId, handleSave, formError, form, setForm, fieldCls,
    setRates, addRate, rates, removeRate, setRate, setFormError,
    rateValidationAttempted, totalPages, page, error, contracts, expandedId,
    confirmDeleteId, formatMoney, setExpandedId, fmtDate, deleteError,
    setConfirmDeleteId, setDeleteError, deletingId, handleDelete, startEdit, setPage,
    showLinkModal, loadingLink, linkOptions, linkError,
  };
}
