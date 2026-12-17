import { useTicketForm } from './useTicketForm';
import { useTicketDraft } from './useTicketDraft';
import { useTicketOptions } from './useTicketOptions';
import { useTicketFields } from './useTicketFields';
import { useTicketSubmission } from './useTicketSubmission';
import { useTicketSummary } from './useTicketSummary';

export function useNewTicketModel() {
  const ticketForm = useTicketForm();
  const ticketOptions = useTicketOptions(ticketForm);
  const ticketDraft = useTicketDraft({ ...ticketForm, ...ticketOptions });
  const ticketFields = useTicketFields({ ...ticketForm, ...ticketOptions, ...ticketDraft });
  const ticketSubmission = useTicketSubmission({ ...ticketForm, ...ticketDraft });
  const ticketSummary = useTicketSummary({ ...ticketForm, ...ticketDraft });

  return {
    ...ticketForm,
    ...ticketDraft,
    ...ticketOptions,
    ...ticketFields,
    ...ticketSubmission,
    ...ticketSummary,
  };
}
