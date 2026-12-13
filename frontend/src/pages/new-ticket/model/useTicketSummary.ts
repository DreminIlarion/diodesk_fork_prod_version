import type { useTicketForm } from './useTicketForm';
import type { useTicketDraft } from './useTicketDraft';
import { TICKET_TYPES, PRESET_TAGS, PRIORITIES } from './config';

export function useTicketSummary({
  projects, projectSearch, selectedProject, users, currentUserId, user,
  reporterSearch, selectedReporter, aiSuggestedTags, tags, priority, type, step,
  title, hasDescription, actualReporter, canSelectCounterparty, ticketViewType,
  selectedCounterparty, selectionType
}: ReturnType<typeof useTicketForm> & ReturnType<typeof useTicketDraft>) {

  // =============================================================================
  // Derived
  // =============================================================================

  const filteredProjects = projects.filter((project) => {
    if (!projectSearch || selectedProject) return true;

    const query = projectSearch.toLowerCase();

    return (
      project.name.toLowerCase().includes(query) ||
      project.key.toLowerCase().includes(query)
    );
  });

  const filteredUsers = users.filter((item) => {
    if (item.id === currentUserId) return false;

    if (
      user?.email &&
      item.email &&
      item.email.toLowerCase() === user.email.toLowerCase()
    ) {
      return false;
    }

    if (!reporterSearch || selectedReporter) return true;

    const query = reporterSearch.toLowerCase();

    return (
      item.full_name?.toLowerCase().includes(query) ||
      item.username?.toLowerCase().includes(query) ||
      item.email.toLowerCase().includes(query)
    );
  });

  /*
   * Не показываем AI-теги, которые:
   * - совпадают с типами заявки;
   * - уже выбраны;
   * - совпадают с нашими preset-тегами (они и так ниже).
   */
  const typeNames = new Set(
    TICKET_TYPES.map((item) => item.value.toLowerCase()),
  );

  const cleanAiTags = aiSuggestedTags.filter((tag) => {
    const name = tag.name.trim().toLowerCase();

    if (!name) return false;

    if (typeNames.has(name)) return false;

    if (
      tags.some(
        (current) =>
          current.name.toLowerCase() === name,
      )
    ) {
      return false;
    }

    if (
      PRESET_TAGS.some(
        (preset) =>
          preset.name.toLowerCase() === name,
      )
    ) {
      return false;
    }

    return true;
  });

  const currentPriority = PRIORITIES.find(
    (item) => item.value === priority,
  );

  const currentType = TICKET_TYPES.find(
    (item) => item.value === type,
  );

  const nextButtonDisabled =
    step === 1 &&
    (!title.trim() ||
      !hasDescription ||
      !actualReporter?.id ||
      // для не-клиента требуем выбранный вид
      (canSelectCounterparty && ticketViewType === null) ||
      // если вид «контрагент» — нужен контрагент
      (ticketViewType === 'counterparty' && !selectedCounterparty) ||
      // привязка обязательна
      (ticketViewType !== null && selectionType === null) ||
      // если привязка «по проекту» — нужен проект
      (selectionType === 'project' && !selectedProject));

  const backButtonLabel =
    step === 2 ? 'К описанию' : 'К классификации';

  return {
    filteredProjects, filteredUsers, cleanAiTags, currentType, currentPriority,
    backButtonLabel, nextButtonDisabled,
  };
}
