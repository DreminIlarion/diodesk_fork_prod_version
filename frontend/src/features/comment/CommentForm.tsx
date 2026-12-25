import { displayText } from '@/shared/lib/displayText';
import { sendOnEnter } from './chatInput';
import { ActionButton } from '@/shared/ui/ActionButton';
// components/helpers/CommentForm.tsx
import { useState, useRef, useCallback, useEffect } from 'react';
import { LockKeyhole, MessageSquare, Send, Loader2, Paperclip, X, File, CheckCircle2, WandSparkles } from 'lucide-react';
import { attachmentsApi } from '@/entities/api/attachments';
import { proofreadingApi } from '@/entities/api/client';
import { SpellCheckDiff } from '@/entities/proofreading/ui/SpellCheckDiff';
import { useToast } from '@/shared/ui/use-toast';
import React from 'react';

interface LocalFile {
  id: string;
  file: File;
  preview?: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
  attachmentId?: string;
}

interface CommentFormProps {
  message: string;
  setMessage: (value: string) => void;
  onSend: (files: LocalFile[]) => Promise<string | null>;
  sending: boolean;
  messageType: 'public' | 'internal';
  setMessageType: (type: 'public' | 'internal') => void;
  canWriteInternal: boolean;
  onSuccess?: () => void;
}

export const CommentForm = React.memo(({
  message,
  setMessage,
  onSend,
  sending,
  messageType,
  setMessageType,
  canWriteInternal,
  onSuccess
}: CommentFormProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [localFiles, setLocalFiles] = useState<LocalFile[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // ─── Spell Check State ──────────────────────────────────────────────
  const [spellCheckLoading, setSpellCheckLoading] = useState(false);
  const [spellCheckResult, setSpellCheckResult] = useState<any>(null);

  const handleInput = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, []);

  useEffect(() => {
    handleInput();
  }, [message, handleInput]);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const [retryId,setRetryId] = useState<string | null>(null);
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const active = previews.current;
    return () => { active.forEach(url => URL.revokeObjectURL(url)); active.clear(); };
  }, []);
  const addFiles = (files: File[]) => {
    if (sending || uploadingFiles || retryId) return;
    if (files.length + localFiles.length > 5) {
      toast({title:'Можно прикрепить до пяти файлов', variant:'destructive'});
      return;
    }
    const next = files.map(file => {
      const preview = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
      if (preview) previews.current.add(preview);
      return {id:crypto.randomUUID(), file, preview, status:'pending' as const};
    });
    setLocalFiles(prev => [...prev,...next]);
  };
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(event.target.files || []));
    event.target.value = '';
  };
  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    addFiles(Array.from(event.dataTransfer.files));
  };
  const removeFile = (id: string) => {
    const url = localFiles.find(file => file.id === id)?.preview;
    if (url) { URL.revokeObjectURL(url); previews.current.delete(url); }
    setLocalFiles(prev => prev.filter(f => f.id !== id));
    if (localFiles.length === 1) setRetryId(null);
  };

  const uploadFiles = async (commentId: string): Promise<boolean> => {
    const filesToUpload = localFiles.filter(f => f.status === 'pending' || f.status === 'error');

    if (filesToUpload.length === 0) return true;

    setUploadingFiles(true);
    setLocalFiles(prev => prev.map(f =>
      filesToUpload.some(uf => uf.id === f.id)
        ? { ...f, status: 'uploading' }
        : f
    ));

    let allSuccess = true;

    for (const fileItem of filesToUpload) {
      try {
        const attachment = await attachmentsApi.uploadAttachment(
          fileItem.file,
          'comment',
          commentId
        );

        setLocalFiles(prev => prev.map(f =>
          f.id === fileItem.id
            ? { ...f, status: 'success', attachmentId: attachment.id }
            : f
        ));
      } catch (error) {
        console.error(`Failed to upload ${fileItem.file.name}:`, error);
        setLocalFiles(prev => prev.map(f =>
          f.id === fileItem.id
            ? { ...f, status: 'error', error: 'Ошибка загрузки' }
            : f
        ));
        allSuccess = false;
      }
    }

    setUploadingFiles(false);
    return allSuccess;
  };

  // ─── Spell Check ───────────────────────────────────────────────────
  const handleSpellCheck = useCallback(async () => {
    if (!message.trim() || spellCheckLoading) return;

    setSpellCheckLoading(true);
    setSpellCheckResult(null);

    try {
      const result = await proofreadingApi.spellCheck(message);
      setSpellCheckResult(result);
    } catch (error) {
      console.error('Spell check failed:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось проверить текст',
        variant: 'destructive',
      });
    } finally {
      setSpellCheckLoading(false);
    }
  }, [message, spellCheckLoading, toast]);

  const handleSend = async () => {
    textareaRef.current?.focus({preventScroll:true});
    const trimmedMessage = message.trim();
    const hasFiles = localFiles.filter(f => f.status === 'pending' || f.status === 'error').length > 0;

    if ((!trimmedMessage && !hasFiles) || sending || uploadingFiles) {
      return;
    }

    try {
      const commentId = retryId ?? await onSend(localFiles);

      if (!commentId) {
        throw new Error('Не удалось создать комментарий - ID не получен');
      }

      if (hasFiles && !await uploadFiles(commentId)) {
        setRetryId(commentId);
        setLocalFiles(prev => prev.filter(f => f.status === 'error'));
        toast({title:'Сообщение отправлено без части файлов', description:'Повторите загрузку или уберите файлы из списка.', variant:'destructive'});
        onSuccess?.();
        return;
      }

      setRetryId(null);
      previews.current.forEach(url => URL.revokeObjectURL(url));
      previews.current.clear();
      setLocalFiles([]);
      setSpellCheckResult(null);

      if (onSuccess) {
        await onSuccess();
      }

    } catch (error) {
      console.error('Failed to send comment:', error);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(displayText(e.target.value));
    // Сбрасываем результат проверки при изменении текста
    if (spellCheckResult) {
      setSpellCheckResult(null);
    }
  };

  const getStatusIcon = (status: LocalFile['status']) => {
    switch (status) {
      case 'uploading':
        return <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'error':
        return <X className="w-4 h-4 text-red-400" />;
      default:
        return null;
    }
  };

  const pendingFilesCount = localFiles.filter(f => f.status === 'pending' || f.status === 'error').length;
  const isSendDisabled = (!message.trim() && pendingFilesCount === 0) || sending || uploadingFiles;

  return (
    <div className="tc-compose" data-private={messageType === 'internal'}>
      {canWriteInternal && <div className="tc-audience" role="group" aria-label="Кто увидит сообщение">
        <button type="button" disabled={sending || uploadingFiles || !!retryId} aria-pressed={messageType === 'public'} onClick={() => setMessageType('public')}>
          <MessageSquare size={16}/>Публичный ответ
        </button>
        <button type="button" disabled={sending || uploadingFiles || !!retryId} aria-pressed={messageType === 'internal'} onClick={() => setMessageType('internal')}>
          <LockKeyhole size={15}/>Внутренняя заметка
        </button>
      </div>}
      {messageType === 'internal' && <p className="tc-hint">Заметку увидят только сотрудники.</p>}
      <div className="tc-input">
        {/* ─── Textarea с кнопкой spell check ─── */}
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleChange}
            onKeyDown={event => sendOnEnter(event, handleSend)}
            enterKeyHint="send"
            onPaste={event => {
              if (event.clipboardData.files.length) {
                event.preventDefault();
                addFiles(Array.from(event.clipboardData.files));
              }
            }}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            readOnly={sending || uploadingFiles || !!retryId}
            aria-label="Текст сообщения"
            placeholder={messageType === 'internal' ? 'Заметка для коллег…' : 'Напишите сообщение…'}
            className="w-full px-4 py-3 pr-12 bg-[var(--hover-1)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-red-500/50 focus:bg-[var(--hover-1)] transition-all text-l resize-none overflow-y-auto"
            rows={1}
            style={{ minHeight: '46px', maxHeight: '200px' }}
          />

          {/* Кнопка волшебной палочки внутри textarea */}
          <div className="absolute right-2 top-3">
            <button
              type="button" aria-label="Проверить текст"
              onClick={handleSpellCheck}
              disabled={!message.trim() || spellCheckLoading}
              className={`
                relative p-2 rounded-lg transition-all duration-200 group/spell
                ${spellCheckLoading
                  ? 'text-amber-400 bg-amber-500/10'
                  : 'text-[var(--text-primary)]/90 hover:text-amber-400 hover:bg-amber-500/10 active:scale-95'
                }
                disabled:opacity-30 disabled:cursor-not-allowed
              `}
            >
              {spellCheckLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <WandSparkles size={18} />
              )}

              {/* Тултип */}
              <span className="absolute bottom-full right-0 mb-2 px-2.5 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-xl text-l text-[var(--text-primary)]/80 whitespace-nowrap opacity-0 pointer-events-none group-hover/spell:opacity-100 transition-opacity duration-150 z-10">
                Проверить текст ✨
              </span>
            </button>
          </div>
        </div>

        {/* ─── Результат проверки орфографии ─── */}
        {spellCheckResult && spellCheckResult.original_text === message && (
          <div className="mt-2">
            <SpellCheckDiff
              result={spellCheckResult}
              onApply={(corrected) => {
                setMessage(corrected);
                setSpellCheckResult(null);
              }}
              onDismiss={() => setSpellCheckResult(null)}
            />
          </div>
        )}

        {/* ─── Список файлов ─── */}
        {localFiles.length > 0 && (
          <div className="mt-3 space-y-2">
            {localFiles.map((f) => (
              <div key={f.id} className="flex items-center gap-3 p-2 rounded-lg bg-[var(--hover-1)]">
                {f.preview ? (
                  <img src={f.preview} alt="" className="w-8 h-8 rounded object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded bg-[var(--hover-1)] flex items-center justify-center">
                    <File className="w-4 h-4 text-[var(--text-primary)]/50" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-l text-[var(--text-primary)] truncate">{f.file.name}</p>
                  <p className="text-l text-[var(--text-primary)]/40">{formatFileSize(f.file.size)}</p>
                  {f.error && <p className="text-l text-red-400">{f.error}</p>}
                </div>
                <div className="flex items-center gap-2">
                  {getStatusIcon(f.status)}
                  <button
                    onClick={() => removeFile(f.id)}
                    disabled={f.status === 'uploading'}
                    className="p-1 rounded hover:bg-[var(--hover-1)] text-[var(--text-primary)]/50 hover:text-red-400 transition-colors disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ─── Нижняя панель ─── */}
        <div className="tc-controls">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              title="Прикрепить файлы" aria-label="Прикрепить файлы" onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg text-l font-medium bg-[var(--hover-1)] text-[var(--text-primary)]/60 border border-[var(--border-color)] hover:bg-[var(--hover-1)] transition-colors"
              disabled={sending || uploadingFiles || !!retryId}
            >
              <Paperclip className="w-5 h-5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              accept="image/*,audio/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"
            />

          </div>

          <ActionButton className="tc-submit" title="Enter — отправить · Shift+Enter — новая строка"
            aria-label={retryId ? 'Повторить' : messageType === 'internal' ? 'Добавить заметку' : 'Отправить'}
            onClick={handleSend}
            disabled={isSendDisabled}
          >
            {(sending || uploadingFiles) ? <Loader2 className="w-6 h-6 animate-spin" /> : <Send className="w-5 h-5" />}
            {retryId && 'Повторить'}
          </ActionButton>
        </div>
      </div>
    </div>
  );
});

CommentForm.displayName = 'CommentForm';