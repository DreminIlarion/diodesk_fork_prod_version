import { useRef, useState } from 'react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { ticketsApi } from '@/entities/api/client';
import { attachmentsApi } from '@/entities/api/attachments';
import type { TicketType, TicketPriority } from '@/entities/types';
import { MAX_FILE_SIZE, MAX_FILES, CATEGORIES } from './config';
import { type SupportCategory } from './types';

export function useSupportModel() {

  const { user } = useAuthStore();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ===========================================================================
  // Permissions
  // ===========================================================================

  const currentUserId = user?.id ?? user?.user_id;

  const isCustomer =
    (user?.roles ?? [user?.role]).some(
      (role) =>
        role === 'customer' ||
        role === 'customer_admin',
    );

  const [category, setCategory] =
    useState<SupportCategory>('question');

  const [description, setDescription] = useState('');
  const title = Array.from(description.trim().split(/\r?\n/)[0]).slice(0,85).join('');

  const [files, setFiles] = useState<File[]>([]);

  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState('');

  const [createdTicket, setCreatedTicket] = useState<{
    id: string;
    number: string;
  } | null>(null);

  const [uploadWarning, setUploadWarning] = useState('');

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

    if (!description.trim()) {
      setError('Добавьте описание обращения.');
      return;
    }

    if (isCustomer && !user?.counterparty_id) {
      setError('К профилю не привязана организация. Напишите в поддержку по почте.');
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

        counterparty_id: isCustomer ? user?.counterparty_id : undefined,

        reporter_id: currentUserId,

        tags: [
          {
            name: 'Поддержка DIO Desk',
            color: '#b55447',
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

    setDescription('');
    setFiles([]);

    setError('');

  };

  return {
    createdTicket, uploadWarning, resetForm, handleSubmit, category,
    setCategory, isCustomer, sender:user?.full_name || user?.username || user?.email,
    description, setDescription, fileInputRef, addFiles, files,
    removeFile, error, submitting,
  };
}
