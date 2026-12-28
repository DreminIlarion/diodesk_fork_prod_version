import {createElement, useEffect} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {useToast} from '@/shared/ui/use-toast';
import { ticketsApi } from '@/entities/api/client';
import { attachmentsApi } from '@/entities/api/attachments';
import { serializeBlocks, type DescriptionBlock } from '@/features/ticket-editor/TicketEditor';
import type { useTicketForm } from './useTicketForm';
import type { useTicketDraft } from './useTicketDraft';
import { useState } from 'react';

export function useTicketSubmission({
  discardDraft,
  navigate,
  user,
  returnToOrigin,
  submitting,
  setSubmitting,
  descriptionBlocks,
  title,
  priority,
  type,
  tags,
  actualReporter,
  selectedProject,
  selectedStage,
  ticketViewType,
  isCustomer,

  selectedCounterparty,
  workType,
  generalFiles,
  selectionType,
}: ReturnType<typeof useTicketForm> & ReturnType<typeof useTicketDraft>) {
  // =============================================================================
  const client=useQueryClient();
  const {toast}=useToast();
  const [submitError, setSubmitError] = useState('');
  useEffect(() => {
    if (!submitting) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [submitting]);

  const handleSubmit = async () => {
    if (submitting) return;

    if (isCustomer && (!user?.counterparty_id || (selectedProject && selectedProject.counterparty_id!==user.counterparty_id))) {
      setSubmitError('Выберите проект своего контрагента или отправьте заявку без проекта.');
      return;
    }
    if (selectionType === 'project' && !selectedProject) {
      setSubmitError('Выберите проект на первом шаге.');
      return;
    }
    setSubmitError('');
    setSubmitting(true);

    try {
      const textOnlyDescription = descriptionBlocks
        .filter((block): block is Extract<DescriptionBlock, { type: 'text' }> => block.type === 'text')
        .map((block) => block.value.trim())
        .filter(Boolean)
        .join('\n\n');

      const data: any = {
        title: title.trim(),

        description: textOnlyDescription || '(описание с изображениями)',

        priority,
        type,

        tags: tags.map((tag) => ({
          name: tag.name,
          color: tag.color || '#64748b',
        })),

        reporter_id: actualReporter?.id,
      };

      if (selectedProject) {
        // Если выбран проект — counterparty_id НЕ шлём, backend возьмёт его из проекта
        data.project_id = selectedProject.id;

        if (selectedStage) {
          data.stage_id = selectedStage.id;
        }
      } else if (isCustomer) {
        data.counterparty_id=user?.counterparty_id;
      } else if (ticketViewType === 'counterparty' && selectedCounterparty) {
        data.counterparty_id = selectedCounterparty.id;
      }

      const normalizedWorkType = workType.trim();

      if (normalizedWorkType) {
        data.work_type = normalizedWorkType;
      }

      const ticket = await ticketsApi.create(data);
      const imageBlocks = descriptionBlocks.filter(
        (block): block is Extract<DescriptionBlock, { type: 'image' }> =>
          block.type === 'image' && Boolean(block.localFile),
      );

      const failedFiles: string[] = [];
      const uploadMap: Record<string, string> = {};

      for (const block of imageBlocks) {
        try {
          const attachment = await attachmentsApi.uploadAttachment(block.localFile!, 'ticket', ticket.id);

          uploadMap[block.id] = attachment.id;
        } catch (error) {
          failedFiles.push(block.localFile!.name);
          console.error('Image upload failed:', block.id, error);
        }
      }

      if (imageBlocks.length > 0) {
        let finalDescription = serializeBlocks(descriptionBlocks);

        for (const [blockId, attachmentId] of Object.entries(uploadMap)) {
          finalDescription = finalDescription.split(`![image](local:${blockId})`).join(`![image](media://${attachmentId})`);
        }

        finalDescription = finalDescription.replace(/!\[image\]\(local:[a-f0-9-]+\)\n*/gi, '');

        try {
          await ticketsApi.update(ticket.id, { description: finalDescription });
        } catch {
          failedFiles.push('изображения в описании');
        }
      }

      for (const file of generalFiles.filter((item) => item.status === 'pending')) {
        try {
          await attachmentsApi.uploadAttachment(file.file, 'ticket', ticket.id);
        } catch (error) {
          failedFiles.push(file.file.name);
          console.error('File upload failed:', file.file.name, error);
        }
      }

      discardDraft();
      await client.invalidateQueries({queryKey:['tickets']});
      if (failedFiles.length) {
        navigate('/tickets/'+encodeURIComponent(ticket.number));
        toast({
          variant: 'destructive',
          title: 'Заявка '+ticket.number+' создана, но не все вложения сохранены',
          description: 'Проверьте файлы и отправьте недостающие в чат заявки. Не удалось сохранить: '+failedFiles.join(', '),
        });
        return;
      }
      returnToOrigin();
      toast({variant:'success',title:'Заявка '+ticket.number+' создана',
        description:createElement('button',{type:'button',className:'underline',
          onClick:()=>navigate('/tickets/'+encodeURIComponent(ticket.number))},'Открыть заявку')});

    } catch (error: any) {
      setSubmitError(
        error?.response?.data?.error?.public_message ||
          'Не удалось сохранить заявку. Проверьте данные и повторите попытку.',
      );
      console.error('Submit failed:', error?.response?.data || error);
    } finally {
      setSubmitting(false);
    }
  };

  return {
    handleSubmit,
    submitError,
  };
}
