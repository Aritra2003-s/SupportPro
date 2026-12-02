import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Sparkles,
  BookOpen,
  ExternalLink,
  Copy,
  Send,
  Wand2,
  FileText,
  SearchCheck,
  MessageSquarePlus,
  Loader2,
  AlertTriangle,
  Check,
  Bot,
  CornerDownLeft,
  Search,
} from 'lucide-react';
import * as ticketApi from '@/api/ticketApi';
import * as adminApi from '@/api/adminApi';
import * as aiApi from '@/api/aiApi';
import { formatRelativeTime } from '@/utils/formatters';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import Loader from '@/components/common/Loader';

export default function AgentAiAssistantPage() {
  const [tickets, setTickets] = useState([]);
  const [ticketSearch, setTicketSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [messages, setMessages] = useState([]);
  const [loadingAction, setLoadingAction] = useState(null);
  const [aiError, setAiError] = useState(null);
  const [lastTriage, setLastTriage] = useState(null);
  const [lastSuggestion, setLastSuggestion] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [postingReply, setPostingReply] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await ticketApi.getTickets({ limit: 30 });
        const list = res.data?.data?.tickets || [];
        setTickets(list);
        if (list.length > 0) {
          setSelectedId(list[0]._id);
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load assigned tickets');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const selectedTicket = tickets.find((t) => t._id === selectedId) || null;

  useEffect(() => {
    setMessages([]);
    setAiError(null);
    setLastTriage(null);
    setLastSuggestion('');
    setReplyDraft('');

    if (!selectedTicket) {
      setArticles([]);
      return;
    }

    const keyword = selectedTicket.subject.split(/\s+/).slice(0, 3).join(' ');
    adminApi
      .getKnowledgeArticles({ search: keyword })
      .then((res) => setArticles((res.data?.data?.articles || []).slice(0, 5)))
      .catch(() => setArticles([]));
  }, [selectedId]);

  const appendMessage = (role, title, content, extra = {}) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role,
        title,
        content,
        createdAt: new Date().toISOString(),
        ...extra,
      },
    ]);
  };

  const runAiAction = async (actionKey, promptLabel, handler) => {
    if (!selectedTicket) return;
    setAiError(null);
    setLoadingAction(actionKey);
    appendMessage('agent', 'Copilot Request', promptLabel);
    try {
      await handler();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'AI service is unavailable or not configured.';
      setAiError(msg);
      appendMessage('error', 'AI Service Error', msg);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSummarize = () =>
    runAiAction(
      'summarize',
      `Summarize conversation for ${selectedTicket.ticketId}`,
      async () => {
        const { data } = await aiApi.summarizeTicket(selectedTicket._id);
        const summary = data.data?.summary || data.data;
        appendMessage('assistant', 'Conversation Summary', String(summary));
      }
    );

  const handleSuggestReply = () =>
    runAiAction(
      'reply',
      `Draft a customer reply for ${selectedTicket.ticketId}`,
      async () => {
        const { data } = await aiApi.suggestReply(selectedTicket._id);
        const text = data.data?.suggestion || '';
        setLastSuggestion(text);
        appendMessage('assistant', 'Suggested Reply (Review Required)', text, {
          isReplySuggestion: true,
        });
      }
    );

  const handleRecommendTriage = () =>
    runAiAction(
      'triage',
      `Recommend category and priority for ${selectedTicket.ticketId}`,
      async () => {
        const { data } = await aiApi.analyzeTicket(selectedTicket._id);
        const res = data.data;
        setLastTriage(res);
        appendMessage(
          'assistant',
          'Category & Priority Recommendation',
          `Recommended Category: ${res.category || 'N/A'}\nSuggested Priority: ${res.priority || 'N/A'}\nSentiment: ${res.sentiment || 'N/A'}\n\n${res.summary || ''}`,
          { triage: res }
        );
      }
    );

  const handleFindSimilar = () =>
    runAiAction(
      'duplicates',
      `Find similar tickets to ${selectedTicket.ticketId}`,
      async () => {
        const { data } = await aiApi.detectDuplicates(selectedTicket._id);
        const list = data.data?.duplicates || [];
        const summary =
          list.length === 0
            ? 'No similar tickets found in the system.'
            : list
                .map(
                  (d) =>
                    `${d.ticketId}: ${d.subject} (${Math.round(
                      (d.similarity || 0) * 100
                    )}% match)`
                )
                .join('\n');
        appendMessage('assistant', `Similar Tickets (${list.length})`, summary);
      }
    );

  const handleApplyTriage = async () => {
    if (!lastTriage || !selectedTicket) return;
    try {
      const payload = {};
      if (lastTriage.priority) payload.priority = lastTriage.priority;
      if (lastTriage.suggestedCategoryId) {
        payload.category = lastTriage.suggestedCategoryId;
      }
      await ticketApi.updateTicket(selectedTicket._id, payload);
      toast.success('Approved & applied AI category/priority');
    } catch (err) {
      toast.error(err.message || 'Failed to apply triage suggestions');
    }
  };

  const handleCopy = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const handleInsertIntoReply = (text) => {
    if (!text) return;
    setReplyDraft(text);
    toast.success('Inserted into reply editor — review before sending');
  };

  const handlePostReviewedReply = async (e) => {
    e.preventDefault();
    if (!replyDraft.trim() || !selectedTicket) return;
    setPostingReply(true);
    try {
      await ticketApi.addTicketComment(selectedTicket._id, {
        body: replyDraft.trim(),
        isInternal: false,
      });
      toast.success(`Reply posted to ${selectedTicket.ticketId}`);
      setReplyDraft('');
    } catch (err) {
      toast.error(err.message || 'Failed to post reply');
    } finally {
      setPostingReply(false);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const q = ticketSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      t.ticketId?.toLowerCase().includes(q) ||
      t.subject?.toLowerCase().includes(q) ||
      t.customer?.name?.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
          <Sparkles className="h-6 w-6 text-[#22D3EE]" />
          Agent AI Copilot
        </h1>
        <p className="text-sm text-muted-foreground">
          Summarize conversations, draft replies, classify tickets, detect similar cases, and surface knowledge articles. All AI suggestions require agent review before sending.
        </p>
      </div>

      {tickets.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No assigned tickets available to analyze.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* LEFT: Ticket Queue Selector */}
          <Card className="border-border bg-card shadow-sm lg:col-span-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Select Ticket</CardTitle>
              <div className="relative mt-2">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={ticketSearch}
                  onChange={(e) => setTicketSearch(e.target.value)}
                  placeholder="Search assigned tickets..."
                  className="h-8 pl-8 text-xs"
                />
              </div>
            </CardHeader>
            <CardContent className="max-h-[580px] space-y-2 overflow-y-auto">
              {filteredTickets.map((t) => (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => setSelectedId(t._id)}
                  className={`w-full rounded-lg border p-3 text-left text-xs transition-colors ${
                    t._id === selectedId
                      ? 'border-[#22D3EE] bg-[#22D3EE]/10'
                      : 'border-border hover:bg-muted/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#22D3EE]">
                      {t.ticketId}
                    </span>
                    <PriorityBadge priority={t.priority} />
                  </div>
                  <p className="mt-1 line-clamp-1 font-medium text-foreground">
                    {t.subject}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-muted-foreground">
                    <span>{t.customer?.name || 'Customer'}</span>
                    <StatusBadge status={t.status} />
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          {/* RIGHT: AI Copilot Chat + Actions + Reply Review Editor */}
          <div className="space-y-5 lg:col-span-8">
            {selectedTicket && (
              <>
                <Card className="border-border bg-card shadow-sm">
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#22D3EE]">
                          {selectedTicket.ticketId}
                        </span>
                        <StatusBadge status={selectedTicket.status} />
                        <PriorityBadge priority={selectedTicket.priority} />
                      </div>
                      <h2 className="mt-1 truncate text-base font-semibold text-foreground">
                        {selectedTicket.subject}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {selectedTicket.description}
                      </p>
                    </div>
                    <Link
                      to={`/agent/tickets/${selectedTicket._id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22D3EE] hover:underline"
                    >
                      Open Workspace <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>

                {/* Copilot Suggested Actions Bar */}
                <Card className="border-[#22D3EE]/30 bg-card shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <Bot className="h-4 w-4 text-[#22D3EE]" />
                      Copilot Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={loadingAction !== null}
                        onClick={handleSummarize}
                      >
                        {loadingAction === 'summarize' ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <FileText className="mr-1.5 h-3.5 w-3.5 text-[#22D3EE]" />
                        )}
                        Summarize Conversation
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={loadingAction !== null}
                        onClick={handleSuggestReply}
                      >
                        {loadingAction === 'reply' ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <MessageSquarePlus className="mr-1.5 h-3.5 w-3.5 text-[#8B5CF6]" />
                        )}
                        Suggest Reply
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={loadingAction !== null}
                        onClick={handleRecommendTriage}
                      >
                        {loadingAction === 'triage' ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="mr-1.5 h-3.5 w-3.5 text-[#FBBF24]" />
                        )}
                        Recommend Category & Priority
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={loadingAction !== null}
                        onClick={handleFindSimilar}
                      >
                        {loadingAction === 'duplicates' ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <SearchCheck className="mr-1.5 h-3.5 w-3.5 text-[#34D399]" />
                        )}
                        Find Similar Tickets
                      </Button>
                    </div>

                    {aiError && (
                      <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-semibold">AI Request Failed</p>
                          <p>{aiError}</p>
                        </div>
                      </div>
                    )}

                    {/* Chat-like Copilot Thread */}
                    <div className="max-h-[300px] space-y-3 overflow-y-auto rounded-xl border border-border bg-background/60 p-4">
                      {messages.length === 0 ? (
                        <p className="py-6 text-center text-xs text-muted-foreground">
                          Choose a Copilot action above to analyze{' '}
                          <span className="font-mono text-[#22D3EE]">
                            {selectedTicket.ticketId}
                          </span>
                          . No fake responses are generated when AI is unavailable.
                        </p>
                      ) : (
                        messages.map((m) => (
                          <div
                            key={m.id}
                            className={`rounded-lg border p-3 text-xs ${
                              m.role === 'agent'
                                ? 'ml-auto max-w-[85%] border-[#8B5CF6]/30 bg-[#8B5CF6]/10'
                                : m.role === 'error'
                                ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                                : 'border-border bg-card'
                            }`}
                          >
                            <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                              <span className="font-semibold text-foreground">
                                {m.title}
                              </span>
                              <span>{formatRelativeTime(m.createdAt)}</span>
                            </div>
                            <p className="whitespace-pre-wrap leading-relaxed text-foreground">
                              {m.content}
                            </p>

                            {m.role === 'assistant' && (
                              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2 text-[11px]"
                                  onClick={() => handleCopy(m.content)}
                                >
                                  <Copy className="mr-1 h-3 w-3" />
                                  Copy Response
                                </Button>
                                {m.isReplySuggestion && (
                                  <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    className="h-7 px-2 text-[11px]"
                                    onClick={() => handleInsertIntoReply(m.content)}
                                  >
                                    <CornerDownLeft className="mr-1 h-3 w-3" />
                                    Insert into Reply Editor
                                  </Button>
                                )}
                                {m.triage && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    className="h-7 bg-[#8B5CF6] px-2.5 text-[11px] text-white hover:bg-[#7C3AED]"
                                    onClick={handleApplyTriage}
                                  >
                                    <Check className="mr-1 h-3 w-3" />
                                    Approve & Apply Category/Priority
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    {/* Editable Reply Review Editor */}
                    <form
                      onSubmit={handlePostReviewedReply}
                      className="space-y-2.5 rounded-xl border border-border bg-background/40 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">
                          Reply Editor (Agent Review Required)
                        </span>
                        {lastSuggestion && (
                          <button
                            type="button"
                            onClick={() => handleInsertIntoReply(lastSuggestion)}
                            className="text-xs text-[#22D3EE] hover:underline"
                          >
                            Insert latest AI draft
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={4}
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="Insert an AI suggestion or write your reply here. Review carefully before posting..."
                        className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-muted-foreground">
                          AI drafts are never auto-sent without your approval.
                        </span>
                        <div className="flex items-center gap-2">
                          {replyDraft && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleCopy(replyDraft)}
                            >
                              <Copy className="mr-1.5 h-3.5 w-3.5" />
                              Copy
                            </Button>
                          )}
                          <Button
                            type="submit"
                            size="sm"
                            disabled={postingReply || !replyDraft.trim()}
                          >
                            {postingReply ? (
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Send className="mr-1.5 h-3.5 w-3.5" />
                            )}
                            Approve & Send Reply
                          </Button>
                        </div>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                {/* Knowledge Base Recommendations */}
                <Card className="border-border bg-card shadow-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <BookOpen className="h-4 w-4 text-[#22D3EE]" />
                      Recommended Knowledge Articles
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {articles.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No matching knowledge base articles found for this ticket.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {articles.map((art) => (
                          <div
                            key={art._id}
                            className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border bg-background/50 p-3 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-foreground">
                                {art.title}
                              </p>
                              <p className="mt-1 line-clamp-2 text-muted-foreground">
                                {art.content}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 shrink-0 px-2 text-[11px] text-[#22D3EE]"
                              onClick={() =>
                                handleInsertIntoReply(
                                  `${art.title}\n\n${art.content}`
                                )
                              }
                            >
                              <CornerDownLeft className="mr-1 h-3 w-3" />
                              Insert
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
