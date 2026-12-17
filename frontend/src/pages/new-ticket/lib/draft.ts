import { type DraftData } from '../model/types';

// =============================================================================
// Draft
// =============================================================================
export function getDraftKey(userId: string | undefined) {
  return userId
    ? `new_ticket_draft:${userId}`
    : 'new_ticket_draft:anonymous';
}

export function saveDraft(data: DraftData, key: string) {
  try {
    const cleanBlocks = data.descriptionBlocks.map((block) => {
      if (block.type === 'image') {
        return {
          id: block.id,
          type: 'image' as const,
          attachmentId: block.attachmentId,
        };
      }

      return { ...block };
    });

    localStorage.setItem(
      key,
      JSON.stringify({
        ...data,
        descriptionBlocks: cleanBlocks,
      }),
    );
  } catch {
    // noop
  }
}

export function loadDraft(key: string): DraftData | null {
  try {
    const raw = localStorage.getItem(key);

    if (!raw) return null;

    const data = JSON.parse(raw) as DraftData;

    if (Date.now() - data.savedAt > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(key);
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

export function clearDraft(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // noop
  }
}
