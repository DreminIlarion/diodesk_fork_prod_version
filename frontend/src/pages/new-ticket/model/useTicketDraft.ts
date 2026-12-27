import { useEffect, useRef } from 'react';
import type { useTicketForm } from './useTicketForm';
import type { SimpleUser } from './types';
import { clearDraft, saveDraft } from '../lib/draft';

export function useTicketDraft({
  currentUserId,
  generalFiles,
  user,
  selectedReporter,
  step,
  title,
  descriptionBlocks,
  priority,
  type,
  tags,
  selectionType,
  ticketViewType,
  selectedCounterparty,
  selectedStage,
  workType,
  selectedProject,
  counterpartySearch,
  projectSearch,
  reporterSearch,
  draftKey,
  counterpartyDropdownRef,
  setShowCounterpartyDropdown,
  projectDropdownRef,
  setShowProjectDropdown,
  reporterDropdownRef,
  setShowReporterDropdown,
  pageRef,
  bindingPending,
  bindingError,
}: ReturnType<typeof useTicketForm> & { bindingPending: boolean; bindingError: string }) {
  const currentUserAsReporter: SimpleUser | null = currentUserId
    ? {
        id: currentUserId,
        username: user?.username || '',
        full_name: user?.full_name || null,
        email: user?.email || '',
        role: user?.role,
      }
    : null;

  const actualReporter = selectedReporter || currentUserAsReporter;

  const discarded = useRef(false);
  const hasContent = Boolean(
    generalFiles.length > 0 || title.trim() ||
      descriptionBlocks.some((block) =>
        block.type === 'text' ? block.value.trim() : block.localFile || block.attachmentId,
      ),
  );
  function discardDraft() {
    discarded.current = true;
    clearDraft(draftKey);
  }
  function persistDraft() {
    if (discarded.current || !currentUserId || bindingPending || bindingError) return;
    if (!hasContent && !selectedCounterparty && !selectedProject && !ticketViewType) {
      clearDraft(draftKey);
      return;
    }
    saveDraft(
      {
        step,
        workType,
        selectedStageId: selectedStage?.id ?? null,
        title,
        descriptionBlocks,
        priority,
        type,
        tags,
        selectionType,

        ticketViewType,

        selectedCounterpartyId: selectedCounterparty?.id || null,

        selectedCounterpartyName: selectedCounterparty
          ? selectedCounterparty.name || selectedCounterparty.legal_name || ''
          : null,

        selectedProjectId: selectedProject?.id || null,

        selectedProjectName: selectedProject ? `${selectedProject.key} - ${selectedProject.name}` : null,

        selectedReporterId: selectedReporter?.id || null,

        selectedReporterName: selectedReporter
          ? selectedReporter.full_name || selectedReporter.username
          : null,

        counterpartySearch,
        projectSearch,
        reporterSearch,

        savedAt: Date.now(),
        userId: currentUserId,
      },
      draftKey,
    );
  }
  const latest = useRef(persistDraft);
  useEffect(() => {
    latest.current = persistDraft;
    const timer = setTimeout(persistDraft, 500);
    return () => clearTimeout(timer);
  }, [
    step,
    title,
    descriptionBlocks,
    generalFiles,
    priority,
    type,
    tags,
    ticketViewType,
    selectionType,
    selectedCounterparty,
    selectedProject,
    selectedStage,
    selectedReporter,
    counterpartySearch,
    projectSearch,
    reporterSearch,
    workType,
    draftKey,
    currentUserId,
    bindingPending,
    bindingError,
  ]);
  useEffect(() => {
    const flush = () => latest.current();
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  // Outside click
  // =============================================================================

  useEffect(() => {
    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;

      if (counterpartyDropdownRef.current && !counterpartyDropdownRef.current.contains(target)) {
        setShowCounterpartyDropdown(false);
      }

      if (projectDropdownRef.current && !projectDropdownRef.current.contains(target)) {
        setShowProjectDropdown(false);
      }

      if (reporterDropdownRef.current && !reporterDropdownRef.current.contains(target)) {
        setShowReporterDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);

    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  // =============================================================================
  // Scroll
  // =============================================================================

  useEffect(() => {
    pageRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, [step]);

  return {
    actualReporter,
    currentUserAsReporter,
    discardDraft,
    hasContent,
  };
}
