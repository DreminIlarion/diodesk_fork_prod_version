import { useState } from 'react';
import { counterpartiesApi } from '@/entities/api/client';
import type { ContactPerson, CounterpartyCustomer } from '@/entities/types';
import { phoneToApi } from '../lib/helpers';

export function useContactsTabModel({
  counterpartyId,
  persons,
  customers,
  onRefresh,
}: {
  counterpartyId: string;
  persons: ContactPerson[];
  customers: CounterpartyCustomer[];
  onRefresh: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingPerson, setEditingPerson] = useState<ContactPerson | null>(null);

  const [form, setForm] = useState({
    last_name: '',
    first_name: '',
    middle_name: '',
    phone: '',
    extension: '',
    position: '',
    email: '',
    telegram: '',
    vk: '',
  });

  const [saveError,setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const set = (field: keyof typeof form) => (value: string) =>
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));

  const resetForm = () => {
    setSaveError('');
    setForm({
      last_name: '',
      first_name: '',
      middle_name: '',
      phone: '',
      extension: '',
      position: '',
      email: '',
      telegram: '',
      vk: '',
    });

    setEditingPerson(null);
    setShowForm(false);
  };

  const startEdit = (person: ContactPerson) => {
    if (!person.id) return;

    const nameParts = (person.full_name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    setForm({
      last_name: nameParts[0] || '',
      first_name: nameParts[1] || '',
      middle_name: nameParts.slice(2).join(' '),
      phone: person.phone || '',
      extension: person.extension || '',
      position: person.position || '',
      email: person.email || '',
      telegram: person.messengers?.telegram?.replace(/^@/, '') || '',
      vk: person.messengers?.vk || '',
    });

    setConfirmDelete(null);
    setEditingPerson(person);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!Object.values(form).some(v=>v.trim())) return;
    setSaveError('');

    if (editingPerson && !editingPerson.id) {
      return;
    }

    setSaving(true);

    try {
      const messengers: Record<string, string> = {};

      if (form.telegram.trim()) {
        messengers.telegram = form.telegram.trim().replace('@', '');
      }

      if (form.vk.trim()) {
        messengers.vk = form.vk.trim();
      }

      if (editingPerson) {
        const fullName = [
          form.last_name.trim(),
          form.first_name.trim(),
          form.middle_name.trim(),
        ]
          .filter(Boolean)
          .join(' ');

        await counterpartiesApi.updateContactPerson(
          counterpartyId,
          editingPerson.id,
          {
            full_name: fullName,
            phone: form.phone.trim() ? phoneToApi(form.phone) : null,
            extension: form.extension.trim() || null,
            position: form.position.trim() || null,
            email: form.email.trim() || null,
            messengers: Object.keys(messengers).length > 0 ? messengers : null,
          },
        );
      } else {
        await counterpartiesApi.createContactPerson(counterpartyId, {
          first_name: form.first_name.trim() || undefined,
          last_name: form.last_name.trim() || undefined,
          middle_name: form.middle_name.trim() || undefined,
          phone: form.phone.trim() ? phoneToApi(form.phone) : undefined,
          extension: form.extension.trim() || undefined,
          position: form.position.trim() || undefined,
          email: form.email.trim() || undefined,
          messengers:
            Object.keys(messengers).length > 0 ? messengers : undefined,
        });
      }

      resetForm();
      onRefresh();
    } catch (e) {
      setSaveError('Не удалось сохранить контакт. Проверьте телефон и электронную почту.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (person: ContactPerson) => {
    if (!person.id) return;

    setDeleting(true);

    try {
      await counterpartiesApi.deleteContactPerson(counterpartyId, person.id);

      setConfirmDelete(null);
      onRefresh();
    } catch (e) {
      console.error(e);
    } finally {
      setDeleting(false);
    }
  };

  return {
    persons, showForm, resetForm, setConfirmDelete, setEditingPerson, setShowForm,
    editingPerson, form, set, saving, handleSave, saveError, confirmDelete, customers, startEdit,
    deleting, handleDelete,
  };
}
