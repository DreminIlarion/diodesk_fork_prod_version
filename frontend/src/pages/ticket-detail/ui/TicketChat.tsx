import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDownUp, Loader2, Maximize2, Minimize2, MessageCircle, RefreshCw } from 'lucide-react';
import { CommentForm } from '@/features/comment/CommentForm';
import { CommentItem } from '@/features/comment/CommentItem';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';

export function TicketChat({model}: { model: ReturnType<typeof useTicketDetailModel> & { ticket: NonNullable<ReturnType<typeof useTicketDetailModel>['ticket']> } }) {
  const {
    activeTab, setCommentSortOrder,
    commentSortOrder, canWriteInternal, message, setMessage, handleSendMessage, sending,
    messageType, setMessageType, ticket, loadComments, chatContainerRef, loadMoreComments, commentsFailed,
    loadingComments, sortedRootComments, loadingMoreComments, replyingTo, handleReply,
    handleSendReply, handleEditComment, setCommentToDelete, setShowDeleteConfirm,
    replyText, setReplyText, setReplyingTo, getAuthorName, formatRelativeTime,
    deletedReply, handleDownload, user, handleReactionUpdated, hasMoreComments,
  } = model;
  const oldest = commentSortOrder === 'oldest';
  const visible = activeTab === 'chat';
  const [expanded, setExpanded] = useState(false);
  const replySlot = useRef<HTMLDivElement>(null);
  const previousReply = useRef(replyingTo);
  useLayoutEffect(() => {
    if (visible && replyingTo) {
      replySlot.current?.scrollIntoView({block:'nearest'});
    }
    if (visible && previousReply.current && !replyingTo) {
      replySlot.current?.querySelector<HTMLTextAreaElement>('.tc-compose textarea')?.focus({preventScroll:true});
    }
    previousReply.current = replyingTo;
  }, [replyingTo, visible]);
  const atEnd = useRef(true);
  useLayoutEffect(() => {
    if (!expanded || !visible) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !model.showDeleteConfirm && !document.querySelector('dialog[open]')) setExpanded(false);
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [expanded,visible,model.showDeleteConfirm]);
  useLayoutEffect(() => {
    const box = chatContainerRef.current;
    if (!box || !visible) return;
    const observer = new ResizeObserver(() => {
      if (atEnd.current && oldest) box.scrollTop = box.scrollHeight;
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [visible,oldest,chatContainerRef]);
  const before = useRef<{height:number;top:number} | null>(null);
  const last = useRef('');
  const latest = (oldest ? sortedRootComments[sortedRootComments.length-1] : sortedRootComments[0])?.id;

  useLayoutEffect(() => {
    const box = chatContainerRef.current;
    if (!box || !visible || loadingMoreComments || loadingComments) return;
    if (before.current) {
      const {top,height} = before.current;
      box.scrollTop = top + (oldest ? box.scrollHeight - height : 0);
      before.current = null;
    } else if (latest && last.current !== commentSortOrder + latest) {
      box.scrollTop = oldest ? box.scrollHeight : 0;
    }
    last.current = commentSortOrder + latest;
  }, [latest,visible,oldest,commentSortOrder,loadingMoreComments,loadingComments,chatContainerRef]);

  const more = hasMoreComments && <button className="tc-more" disabled={loadingMoreComments || loadingComments}
    onClick={() => {
      const box = chatContainerRef.current;
      if (box) before.current = {height:box.scrollHeight,top:box.scrollTop};
      void loadMoreComments();
    }}>{loadingMoreComments ? 'Загрузка…' : 'Показать более ранние сообщения'}</button>;

  return <section hidden={!visible} data-expanded={visible && expanded} className="tc-panel" aria-label="Чат заявки">
    <div className="tc-tools">
      {expanded && <strong title={ticket.title}>{ticket.title}</strong>}
      {sortedRootComments.length > 1 && <button disabled={loadingMoreComments} onClick={() => setCommentSortOrder(oldest ? 'newest' : 'oldest')}>
        <ArrowDownUp size={16}/>{oldest ? 'Новые внизу' : 'Новые вверху'}
      </button>}
      <button title="Обновить чат" aria-label="Обновить чат" disabled={loadingComments || loadingMoreComments || sending}
        onClick={() => loadComments(ticket.id)}><RefreshCw size={17} className={loadingComments ? 'animate-spin' : ''}/></button>
      <button onClick={() => setExpanded(value => !value)}
        title={expanded ? 'Свернуть чат (Esc)' : 'Развернуть чат'}
        aria-label={expanded ? 'Свернуть чат' : 'Развернуть чат'}>
        {expanded ? <Minimize2 size={18}/> : <Maximize2 size={18}/>}
      </button>
    </div>
    <div className="tc-log" onScroll={({currentTarget:box}) => {
      atEnd.current = box.scrollHeight - box.clientHeight - box.scrollTop < 30;
    }} ref={chatContainerRef} tabIndex={0} aria-label="Переписка">
      {oldest && more}
      {!sortedRootComments.length && <div className="tc-empty">
        {loadingComments ? <Loader2 className="animate-spin"/> : commentsFailed ?
          <button onClick={() => loadComments(ticket.id)}>Не удалось загрузить чат. Повторить</button> :
          <><MessageCircle size={26}/><strong>Здесь пока нет сообщений</strong><span>Напишите первое сообщение по заявке.</span></>}
      </div>}
      {sortedRootComments.map((comment,index) => (
        <Fragment key={comment.id}>
        {(!index || new Date(sortedRootComments[index-1].created_at).toDateString() !== new Date(comment.created_at).toDateString()) &&
          <time className="tc-day" dateTime={comment.created_at}>
            {new Date(comment.created_at).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})}
          </time>}
        <CommentItem getAvatar={model.getAvatar}
          comment={comment}
          replySlot={replySlot}
          isReplying={replyingTo === comment.id}
          onReply={handleReply}
          onSendReply={handleSendReply}
          onEditComment={handleEditComment}
          onDeleteComment={(id) => {
            setCommentToDelete(id);
            setShowDeleteConfirm(true);
          }}
          replyText={replyText}
          setReplyText={setReplyText}
          replyingTo={replyingTo}
          setReplyingTo={setReplyingTo}
          getAuthorName={getAuthorName}
          formatRelativeTime={formatRelativeTime}
          deletedReply={deletedReply}
          handleDownload={handleDownload}
          ticketId={ticket.id}
          currentUser={user}
          onReactionUpdated={handleReactionUpdated}
        />
        </Fragment>
      ))}
      {!oldest && more}
    </div>
    <div className="tc-dock" ref={replySlot}>
    <CommentForm message={message} setMessage={setMessage} sending={sending}
      messageType={messageType} setMessageType={setMessageType} canWriteInternal={canWriteInternal}
      onSend={handleSendMessage} onSuccess={() => loadComments(ticket.id, 1, false, true)}/>
    </div>
  </section>;
}
