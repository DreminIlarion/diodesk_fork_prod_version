import { collectPages } from '@/shared/lib/pagination';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/entities/session/model/authStore';
import { ticketsApi, counterpartiesApi } from '@/entities/api/client';
import { attachmentsApi } from '@/entities/api/attachments';
import type { Counterparty, TicketType, TicketPriority } from '@/entities/types';
import { STAFF_ROLES, MAX_FILE_SIZE, MAX_FILES, CATEGORIES } from './config';
import { type SupportCategory } from './types';
import { getCounterpartyName } from '../lib/helpers';

export function useSupportModel() {
  const navigate = useNavigate();

  const { user } = useAuthStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const companyDropdownRef = useRef<HTMLDivElement>(null);

  // ===========================================================================
  // Permissions
  // ===========================================================================

  const currentUserId = user?.id ?? user?.user_id;

  const isCustomer =
    user?.roles?.some(
      (role) =>
        role === 'customer' ||
        role === 'customer_admin',
    ) ?? false;

  const canSelectCompany =
    !isCustomer &&
    (
      user?.roles?.some((role) =>
        STAFF_ROLES.includes(role),
      ) ?? false
    );

  // ===========================================================================
  // Form
  // ===========================================================================

  const [category, setCategory] =
    useState<SupportCategory>('question');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [files, setFiles] = useState<File[]>([]);

  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState('');

  const [createdTicket, setCreatedTicket] = useState<{
    id: string;
    number: string;
  } | null>(null);

  const [uploadWarning, setUploadWarning] = useState('');

  // ===========================================================================
  // Company
  // ===========================================================================

  const [companies, setCompanies] = useState<Counterparty[]>([]);

  const [selectedCompany, setSelectedCompany] =
    useState<Counterparty | null>(null);

  const [customerCompany, setCustomerCompany] =
    useState<Counterparty | null>(null);

  const [companySearch, setCompanySearch] = useState('');

  const [showCompanyDropdown, setShowCompanyDropdown] =
    useState(false);

  const [loadingCompanies, setLoadingCompanies] =
    useState(false);

  const [loadingCustomerCompany, setLoadingCustomerCompany] =
    useState(false);

  // ===========================================================================
  // Load customer's company
  // ===========================================================================

  useEffect(() => {
    if (!isCustomer || !user?.counterparty_id) {
      setCustomerCompany(null);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoadingCustomerCompany(true);

      try {
        const cp = await counterpartiesApi.getById(
          user.counterparty_id!,
        );

        if (!cancelled) {
          setCustomerCompany(cp);
        }
      } catch (err) {
        console.error(
          'Failed to load customer company:',
          err,
        );
      } finally {
        if (!cancelled) {
          setLoadingCustomerCompany(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [isCustomer, user?.counterparty_id]);

  // ===========================================================================
  // Load companies for staff
  // ===========================================================================

  useEffect(() => {
    if (!canSelectCompany) {
      setCompanies([]);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoadingCompanies(true);

      try {
        const response = await collectPages((page, size) => counterpartiesApi.getAll(page, size));

        if (!cancelled) {
          setCompanies(response.items);
        }
      } catch (err) {
        console.error(
          'Failed to load companies:',
          err,
        );
      } finally {
        if (!cancelled) {
          setLoadingCompanies(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [canSelectCompany]);

  // ===========================================================================
  // Outside click
  // ===========================================================================

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        companyDropdownRef.current &&
        !companyDropdownRef.current.contains(
          event.target as Node,
        )
      ) {
        setShowCompanyDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
    };
  }, []);

  // ===========================================================================
  // Filter companies
  // ===========================================================================

  const filteredCompanies = companies.filter((cp) => {
    if (!companySearch.trim()) return true;

    const query = companySearch.toLowerCase();

    return (
      getCounterpartyName(cp).toLowerCase().includes(query) ||
      cp.inn?.includes(companySearch)
    );
  });

  const selectedCounterpartyId = isCustomer
    ? user?.counterparty_id
    : selectedCompany?.id;

  // ===========================================================================
  // Files
  // ===========================================================================

  const addFiles = (selected: File[]) => {
    setError('');

    const valid = selected.filter(
      (file) => file.size <= MAX_FILE_SIZE,
    );

    if (valid.length !== selected.length) {
      setError(
        'Некоторые файлы не добавлены. Максимальный размер одного файла — 25 МБ.',
      );
    }

    setFiles((current) => {
      const available = Math.max(
        0,
        MAX_FILES - current.length,
      );

      if (selected.length > available) {
        setError(
          'Можно прикрепить не более 10 файлов.',
        );
      }

      return [
        ...current,
        ...valid.slice(0, available),
      ];
    });
  };

  const removeFile = (index: number) => {
    setFiles((current) =>
      current.filter((_, i) => i !== index),
    );
  };

  // ===========================================================================
  // Submit
  // ===========================================================================

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (submitting) return;

    setError('');

    if (!currentUserId) {
      setError('Не удалось определить текущего пользователя.');
      return;
    }

    if (!title.trim()) {
      setError('Укажите тему обращения.');
      return;
    }

    if (!description.trim()) {
      setError('Добавьте описание обращения.');
      return;
    }

    if (!selectedCounterpartyId) {
      setError(
        isCustomer
          ? 'Не удалось определить контрагента.'
          : 'Выберите контрагента, от имени которого создаётся обращение.',
      );
      return;
    }

    setSubmitting(true);

    try {
      const categoryLabel =
        CATEGORIES.find((item) => item.value === category)?.label ||
        'Вопрос';

      // Тип заявки
      const ticketType: TicketType =
        category === 'bug'
          ? 'Инцидент'
          : category === 'suggestion'
            ? 'Улучшение'
            : 'Консультация';

      const ticketPriority: TicketPriority = 'medium';

      // Описание заявки
      const ticketDescription = [
        'Обращение в поддержку DIO Desk',
        '',
        `Категория: ${categoryLabel}`,
        '',
        'Описание обращения:',
        description.trim(),
      ].join('\n');

      const ticketData = {
        title: `[Поддержка DIO Desk] ${title.trim()}`,

        description: ticketDescription,

        priority: ticketPriority,

        type: ticketType,

        counterparty_id: selectedCounterpartyId,

        reporter_id: currentUserId,

        tags: [
          {
            name: 'Поддержка DIO Desk',
            color: '#60a5fa',
          },
          {
            name: categoryLabel,
            color: '#94a3b8',
          },
        ],
      };

      // Создаём заявку
      const ticket = await ticketsApi.create(ticketData);

      // Загрузка вложений
      const failedFiles: string[] = [];

      for (const file of files) {
        try {
          await attachmentsApi.uploadAttachment(
            file,
            'ticket',
            ticket.id,
          );
        } catch (uploadError) {
          console.error(
            'Support file upload failed:',
            file.name,
            uploadError,
          );

          failedFiles.push(file.name);
        }
      }

      if (failedFiles.length > 0) {
        setUploadWarning(
          `Обращение создано, но не удалось загрузить файлы: ${failedFiles.join(', ')}`,
        );
      } else {
        setUploadWarning('');
      }

      setCreatedTicket({
        id: ticket.id,
        number: ticket.number,
      });

    } catch (err: any) {
      console.error(
        'Support request failed:',
        err?.response?.data || err,
      );

      const detail = err?.response?.data?.detail;

      setError(
        typeof detail === 'string'
          ? detail
          : 'Не удалось отправить обращение. Попробуйте ещё раз или напишите нам на почту.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ===========================================================================
  // Reset
  // ===========================================================================

  const resetForm = () => {
    setCreatedTicket(null);
    setUploadWarning('');

    setCategory('question');
    setTitle('');
    setDescription('');
    setFiles([]);

    setError('');

    if (canSelectCompany) {
      setSelectedCompany(null);
      setCompanySearch('');
    }
  };

  return {
    navigate, createdTicket, uploadWarning, resetForm, handleSubmit, category,
    setCategory, isCustomer, loadingCustomerCompany, customerCompany, canSelectCompany,
    companyDropdownRef, companySearch, setCompanySearch, setSelectedCompany,
    setShowCompanyDropdown, loadingCompanies, showCompanyDropdown, filteredCompanies,
    title, setTitle, description, setDescription, fileInputRef, addFiles, files,
    removeFile, error, submitting, selectedCounterpartyId,
  };
}
