import { useEffect, useRef } from 'react';
import { counterpartiesApi } from '@/entities/api/client';
import type { Counterparty, Project, TicketTag } from '@/entities/types';
import type { useTicketForm } from './useTicketForm';
import type { useTicketOptions } from './useTicketOptions';
import type { useTicketDraft } from './useTicketDraft';
import { type SelectionType, type GeneralFile } from './types';
import { MAX_FILES, MAX_FILE_SIZE } from './config';

export function useTicketFields({
  setSelectionType, setSelectedCounterparty, setSelectedProject, setSelectedReporter,
  setSelectedStage, setProjectStages, setCounterpartySearch, setProjectSearch,
  setReporterSearch, setProjects, setUsers, setValidationErrors, cpName,
  setShowCounterpartyDropdown, prjName, setShowProjectDropdown, setTags, newTagInput,
  tags, setNewTagInput, setShowCustomTagInput, title, hasDescription,
  canSelectCounterparty, ticketViewType, selectedCounterparty, selectionType,
  selectedProject, actualReporter, step, setStep, descriptionBlocks, generalFiles,
  setGeneralFiles, fileInputRef, setIsDraggingFiles
}: ReturnType<typeof useTicketForm> & ReturnType<typeof useTicketOptions> & ReturnType<typeof useTicketDraft>) {

  // =============================================================================
  // Selection
  // =============================================================================

  const handleSelectionTypeChange = (next: SelectionType) => {
    setSelectionType(next);

    setSelectedCounterparty(null);
    setSelectedProject(null);
    setSelectedReporter(null);

    setSelectedStage(null);
    setProjectStages([]);

    setCounterpartySearch('');
    setProjectSearch('');
    setReporterSearch('');

    setProjects([]);
    setUsers([]);

    setValidationErrors((current) =>
      current.filter(
        (error) =>
          error !== 'Выберите контрагента' &&
          error !== 'Выберите проект',
      ),
    );
  };

  const selectCounterparty = (cp: Counterparty) => {
    setSelectedCounterparty(cp);
    setCounterpartySearch(cpName(cp));

    setShowCounterpartyDropdown(false);

    setValidationErrors((current) =>
      current.filter((error) => error !== 'Выберите контрагента'),
    );
  };

  const selectProject = async (project: Project) => {
    setSelectedProject(project);
    setSelectedStage(null); // ← сброс этапа при смене проекта
    setProjectSearch(prjName(project));

    setShowProjectDropdown(false);

    setValidationErrors((current) =>
      current.filter((error) => error !== 'Выберите проект'),
    );

    if (project.counterparty_id) {
      try {
        const cp = await counterpartiesApi.getById(
          project.counterparty_id,
        );

        setSelectedCounterparty(cp);
        setCounterpartySearch(cpName(cp));
      } catch {
        // noop
      }
    }
  };

  // =============================================================================
  // Tags
  // =============================================================================

  const toggleTag = (tag: TicketTag) => {
    setTags((current) => {
      const exists = current.some(
        (item) =>
          item.name.toLowerCase() === tag.name.toLowerCase(),
      );

      if (exists) {
        return current.filter(
          (item) =>
            item.name.toLowerCase() !== tag.name.toLowerCase(),
        );
      }

      return [...current, tag];
    });
  };

  const removeTag = (name: string) => {
    setTags((current) =>
      current.filter(
        (tag) =>
          tag.name.toLowerCase() !== name.toLowerCase(),
      ),
    );
  };

  const addCustomTag = () => {
    const name = newTagInput.trim();

    if (!name) return;

    if (
      tags.some(
        (tag) => tag.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      setNewTagInput('');
      return;
    }

    setTags((current) => [
      ...current,
      {
        name,
        color: '#94a3b8',
      },
    ]);

    setNewTagInput('');
    setShowCustomTagInput(false);
  };

  // =============================================================================
  // Validation
  // =============================================================================

  const missingFields: {field: string; message: string}[] = [];
  if (step === 1) {
    if (!title.trim()) missingFields.push({field:'title', message:'Укажите тему заявки'});
    if (!hasDescription) missingFields.push({field:'description', message:'Добавьте описание заявки'});
    if (canSelectCounterparty) {
      if (!ticketViewType) missingFields.push({field:'kind', message:'Выберите вид заявки'});
      if (ticketViewType === 'counterparty' && !selectedCounterparty)
        missingFields.push({field:'company', message:'Выберите контрагента'});
      if (ticketViewType && !selectionType)
        missingFields.push({field:'binding', message:'Выберите привязку заявки'});
      if (selectionType === 'project' && !selectedProject)
        missingFields.push({field:'project', message:'Выберите проект'});
    }
    if (!actualReporter?.id) missingFields.push({field:'reporter', message:'Укажите инициатора'});
  }

  const previousStep = useRef(1);
  const review = () => {
    if (missingFields.length) return;
    previousStep.current = step;
    setValidationErrors([]);
    setStep(3);
  };
  const goToNextStep = () => {
    if (missingFields.length) {
      setValidationErrors(missingFields.map(item => item.message));
      return;
    }
    setValidationErrors([]);

    if (step === 2) review();
    else setStep(2);
  };

  const goToPreviousStep = () => {
    setValidationErrors([]);

    setStep(step === 3 ? previousStep.current : 1);
  };

  useEffect(() => {
    setValidationErrors((current) =>
      current.filter((error) => {
        if (error === 'Укажите тему заявки' && title.trim()) return false;
        if (error === 'Добавьте описание заявки' && hasDescription) return false;
        if (error === 'Выберите вид заявки' && ticketViewType !== null) return false;
        if (error === 'Выберите контрагента' && selectedCounterparty) return false;
        if (error === 'Выберите привязку заявки' && selectionType !== null) return false;
        if (error === 'Выберите проект' && selectedProject) return false;
        if (error === 'Укажите инициатора' && actualReporter?.id) return false;
        return true;
      }),
    );
  }, [
    title,
    descriptionBlocks,
    ticketViewType,
    selectedCounterparty,
    selectionType,
    selectedProject,
    actualReporter?.id,
  ]);

  // =============================================================================
  // Files
  // =============================================================================

  const appendFiles = (files: File[]) => {
    const available = Math.max(
      0,
      MAX_FILES - generalFiles.length,
    );

    const accepted = files
      .filter((file) => file.size <= MAX_FILE_SIZE)
      .slice(0, available);

    const mapped: GeneralFile[] = accepted.map((file) => ({
      id: `${file.name}_${Date.now()}_${Math.random()}`,

      file,

      preview: file.type.startsWith('image/')
        ? URL.createObjectURL(file)
        : undefined,

      status: 'pending',
    }));

    setGeneralFiles((current) => [...current, ...mapped]);
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleGeneralFileSelect = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    appendFiles(Array.from(event.target.files || []));

    event.target.value = '';
  };

  const handleGeneralDrop = (
    event: React.DragEvent<HTMLDivElement>,
  ) => {
    event.preventDefault();

    setIsDraggingFiles(false);

    appendFiles(Array.from(event.dataTransfer.files));
  };

  const removeGeneralFile = (id: string) => {
    const found = generalFiles.find((file) => file.id === id);

    if (found?.preview) {
      URL.revokeObjectURL(found.preview);
    }

    setGeneralFiles((current) =>
      current.filter((file) => file.id !== id),
    );
  };

  return {
    handleSelectionTypeChange, selectCounterparty, selectProject, handleGeneralFileSelect, openFilePicker,
    handleGeneralDrop, removeGeneralFile, removeTag, toggleTag, addCustomTag,
    goToPreviousStep, goToNextStep, review, missingFields,
  };
}
