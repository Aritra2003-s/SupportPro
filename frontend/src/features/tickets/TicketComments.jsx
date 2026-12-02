import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Send,
  Lock,
  Paperclip,
  Loader2,
  FileText,
  CheckCheck,
  Sparkles,
  WifiOff,
  MessageSquareText,
} from 'lucide-react';
import { postTicketComment } from './ticketSlice';
import { getCannedResponses } from '@/api/adminApi';
import useAuth from '@/hooks/useAuth';
import { useSocket, useSocketStatus } from '@/providers/SocketProvider';
import { ROLES } from '@/utils/constants';
import { formatDate, formatRelativeTime, getInitials } from '@/utils/formatters';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import FileUploader from '@/components/common/FileUploader';

const isImageAttachment = (file) => {
  const mime = file?.mimeType || file?.fileType || '';
  const name = file?.fileName || file?.fileUrl || '';
  return (
    mime.startsWith('image/') ||
    /\.(png|jpe?g|gif|webp)$/i.test(name)
  );
};

export default function TicketComments({ ticketId, comments = [] }) {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const socket = useSocket();
  const { isReconnecting } = useSocketStatus();
  const { isSubmitting } = useSelector((state) => state.tickets);

  const [body, setBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [showUploader, setShowUploader] = useState(false);
  const [cannedResponses, setCannedResponses] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);

  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  const canPostInternal =
    user?.role === ROLES.AGENT || user?.role === ROLES.ADMIN;

  useEffect(() => {
    if (!canPostInternal) return;
    let active = true;
    getCannedResponses()
      .then((res) => {
        if (!active) return;
        const list = res.data?.data?.cannedResponses || res.data?.data || [];
        setCannedResponses(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [canPostInternal]);

  useEffect(() => {
    if (!socket || !ticketId) return;

    const handleTypingStart = ({ ticketId: tId, userId, userName }) => {
      if (tId !== ticketId || userId === user?._id) return;
      setTypingUsers((prev) => {
        if (prev.some((u) => u.userId === userId)) return prev;
        return [...prev, { userId, userName: userName || 'Someone' }];
      });
    };

    const handleTypingStop = ({ ticketId: tId, userId }) => {
      if (tId !== ticketId) return;
      setTypingUsers((prev) => prev.filter((u) => u.userId !== userId));
    };

    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);

    return () => {
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (isTypingRef.current) {
        socket.emit('typing:stop', { ticketId });
        isTypingRef.current = false;
      }
    };
  }, [socket, ticketId, user?._id]);

  const emitTypingStop = () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (socket && ticketId && isTypingRef.current) {
      socket.emit('typing:stop', { ticketId });
      isTypingRef.current = false;
    }
  };

  const handleBodyChange = (value) => {
    setBody(value);
    if (!socket || !ticketId) return;

    if (value.trim() && !isTypingRef.current) {
      socket.emit('typing:start', {
        ticketId,
        userName: user?.name || 'User',
      });
      isTypingRef.current = true;
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (value.trim()) {
      typingTimeoutRef.current = setTimeout(() => {
        emitTypingStop();
      }, 1500);
    } else {
      emitTypingStop();
    }
  };

  const handleInsertCanned = (e) => {
    const responseId = e.target.value;
    if (!responseId) return;
    const match = cannedResponses.find((c) => c._id === responseId);
    if (match?.body) {
      setBody((prev) =>
        prev.trim() ? `${prev.trimEnd()}\n\n${match.body}` : match.body
      );
    }
    e.target.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;

    emitTypingStop();
    const noteMode = canPostInternal ? isInternal : false;

    try {
      await dispatch(
        postTicketComment({
          ticketId,
          body: body.trim(),
          isInternal: noteMode,
          attachments: attachments.map((a) => a._id),
        })
      ).unwrap();
      setBody('');
      setIsInternal(false);
      setAttachments([]);
      setShowUploader(false);
      toast.success(noteMode ? 'Internal note saved' : 'Reply posted');
    } catch (err) {
      toast.error(err || 'Failed to post comment');
    }
  };

  return (
    <div className="space-y-5">
      {isReconnecting && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Reconnecting to live conversation updates...</span>
        </div>
      )}

      {/* Comments Timeline */}
      <div className="space-y-3.5">
        {comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 py-10 text-center">
            <MessageSquareText className="mb-2 h-6 w-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">No replies yet</p>
            <p className="text-xs text-muted-foreground">
              Start the conversation or leave an internal note below.
            </p>
          </div>
        ) : (
          comments.map((comment) => {
            const isStaffAuthor =
              comment.author?.role === ROLES.AGENT ||
              comment.author?.role === ROLES.ADMIN;

            return (
              <div
                key={comment._id}
                className={cn(
                  'rounded-xl border p-4 transition-colors',
                  comment.isInternal
                    ? 'border-amber-500/40 bg-amber-500/10'
                    : isStaffAuthor
                    ? 'border-[#22D3EE]/30 bg-[#22D3EE]/5'
                    : 'border-border bg-card'
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback
                        className={cn(
                          'text-xs font-semibold',
                          comment.isInternal
                            ? 'bg-amber-500/20 text-amber-300'
                            : isStaffAuthor
                            ? 'bg-[#22D3EE]/20 text-[#22D3EE]'
                            : 'bg-[#8B5CF6]/20 text-[#8B5CF6]'
                        )}
                      >
                        {getInitials(comment.author?.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {comment.author?.name || 'User'}
                        </span>
                        {isStaffAuthor ? (
                          <span className="rounded bg-[#22D3EE]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#22D3EE]">
                            {comment.author?.role === ROLES.ADMIN
                              ? 'Admin'
                              : 'Agent'}
                          </span>
                        ) : (
                          <span className="rounded bg-[#8B5CF6]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#8B5CF6]">
                            Customer
                          </span>
                        )}
                        {comment.isInternal && (
                          <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                            <Lock className="h-2.5 w-2.5" />
                            Internal Note
                          </span>
                        )}
                      </div>
                      <span
                        title={formatDate(comment.createdAt)}
                        className="text-xs text-muted-foreground"
                      >
                        {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-[11px] text-[#34D399]">
                    <CheckCheck className="h-3.5 w-3.5" />
                    Sent
                  </span>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {comment.body}
                </p>

                {comment.attachments?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {comment.attachments.map((file) =>
                      isImageAttachment(file) ? (
                        <a
                          key={file._id}
                          href={file.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="group overflow-hidden rounded-lg border border-border bg-background/70 transition-colors hover:border-[#22D3EE]/60"
                        >
                          <img
                            src={file.fileUrl}
                            alt={file.fileName}
                            className="h-20 w-28 object-cover"
                          />
                          <div className="flex items-center gap-1 px-2 py-1 text-[11px] text-muted-foreground group-hover:text-foreground">
                            <FileText className="h-3 w-3 shrink-0 text-[#22D3EE]" />
                            <span className="max-w-[96px] truncate">
                              {file.fileName}
                            </span>
                          </div>
                        </a>
                      ) : (
                        <a
                          key={file._id}
                          href={file.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/70 px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-[#22D3EE]/60 hover:bg-accent"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#22D3EE]" />
                          {file.fileName}
                        </a>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Live Typing Indicator */}
      {typingUsers.length > 0 && (
        <div className="flex items-center gap-2 px-1 text-xs text-[#22D3EE]">
          <span className="inline-flex gap-1">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#22D3EE]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#22D3EE] [animation-delay:120ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#22D3EE] [animation-delay:240ms]" />
          </span>
          <span>
            {typingUsers.map((u) => u.userName).join(', ')}{' '}
            {typingUsers.length === 1 ? 'is' : 'are'} typing...
          </span>
        </div>
      )}

      {/* Reply Composer */}
      <form
        onSubmit={handleSubmit}
        className={cn(
          'space-y-3 rounded-xl border p-4 shadow-sm transition-colors',
          isInternal
            ? 'border-amber-500/40 bg-amber-500/5'
            : 'border-border bg-card'
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold',
                isInternal
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-[#8B5CF6]/15 text-[#8B5CF6]'
              )}
            >
              {isInternal ? (
                <>
                  <Lock className="h-3 w-3" />
                  Internal Note Mode
                </>
              ) : (
                <>
                  <Send className="h-3 w-3" />
                  Public Reply
                </>
              )}
            </span>
          </div>

          {canPostInternal && cannedResponses.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#22D3EE]" />
              <select
                defaultValue=""
                onChange={handleInsertCanned}
                aria-label="Insert canned response"
                className="h-8 max-w-[210px] rounded-md border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              >
                <option value="">Insert canned response...</option>
                {cannedResponses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <textarea
          rows={4}
          value={body}
          onChange={(e) => handleBodyChange(e.target.value)}
          placeholder={
            isInternal
              ? 'Write an internal note (visible only to agents & admins, never to customers)...'
              : 'Write a public reply to the customer...'
          }
          className={cn(
            'w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2',
            isInternal
              ? 'border-amber-500/40 focus:ring-amber-500/60'
              : 'border-input focus:ring-[#8B5CF6]'
          )}
        />

        {showUploader && (
          <FileUploader
            attachments={attachments}
            onChange={setAttachments}
            ticketId={ticketId}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowUploader((prev) => !prev)}
            >
              <Paperclip className="mr-1.5 h-4 w-4" />
              Attach Files
              {attachments.length > 0 && (
                <span className="ml-1.5 rounded-full bg-[#8B5CF6]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#8B5CF6]">
                  {attachments.length}
                </span>
              )}
            </Button>

            {canPostInternal && (
              <label
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                  isInternal
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                )}
              >
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(e) => setIsInternal(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border accent-amber-500"
                />
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                <span>Internal Note</span>
              </label>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting || !body.trim()}
            className={
              isInternal
                ? 'bg-amber-600 text-white hover:bg-amber-500'
                : undefined
            }
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                {isInternal ? (
                  <Lock className="mr-2 h-4 w-4" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                {isInternal ? 'Save Internal Note' : 'Send Reply'}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
