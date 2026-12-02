import { useState } from 'react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Sparkles,
  MessageSquarePlus,
  Copy,
  Loader2,
  Check,
  SearchCheck,
  Wand2,
} from 'lucide-react';
import * as aiApi from '@/api/aiApi';
import { editTicket } from '@/features/tickets/ticketSlice';
import { Button } from '@/components/ui/button';
import SentimentIndicator from './SentimentIndicator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function AiSuggestionPanel({
  ticketId,
  initialSuggestion = '',
  initialSentiment = 'neutral',
  initialAnalysis = null,
}) {
  const dispatch = useDispatch();
  const [loadingAction, setLoadingAction] = useState(null);
  const [suggestion, setSuggestion] = useState(initialSuggestion);
  const [sentiment, setSentiment] = useState(initialSentiment);
  const [analysis, setAnalysis] = useState(initialAnalysis);
  const [duplicates, setDuplicates] = useState(null);

  const runAction = async (key, fn) => {
    setLoadingAction(key);
    try {
      await fn();
    } catch (err) {
      toast.error(err.message || 'AI request failed');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleFullAnalyze = () =>
    runAction('analyze', async () => {
      const { data } = await aiApi.analyzeTicket(ticketId);
      const res = data.data;
      setAnalysis(res);
      if (res.sentiment) setSentiment(res.sentiment.toLowerCase());
      toast.success('AI triage complete — review before applying');
    });

  const handleApplyTriage = () =>
    runAction('apply', async () => {
      const payload = {};
      if (analysis?.priority) payload.priority = analysis.priority;
      if (analysis?.suggestedCategoryId) {
        payload.category = analysis.suggestedCategoryId;
      }
      await dispatch(editTicket({ id: ticketId, data: payload })).unwrap();
      toast.success('Approved & applied AI priority/category');
    });

  const handleSuggestReply = () =>
    runAction('reply', async () => {
      const { data } = await aiApi.suggestReply(ticketId);
      setSuggestion(data.data.suggestion);
      toast.success('AI reply draft ready — you can edit it below');
    });

  const handleCheckDuplicates = () =>
    runAction('duplicates', async () => {
      const { data } = await aiApi.detectDuplicates(ticketId);
      setDuplicates(data.data.duplicates || []);
      toast.success('Duplicate scan complete');
    });

  const handleCopy = () => {
    if (!suggestion) return;
    navigator.clipboard.writeText(suggestion);
    toast.success('Reply copied to clipboard');
  };

  return (
    <Card className="border-[#22D3EE]/30 bg-card shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base text-foreground">
            <Sparkles className="h-4 w-4 text-[#22D3EE]" />
            AI Assistant
          </CardTitle>
          <SentimentIndicator sentiment={sentiment} />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Action Buttons */}
        <div className="grid grid-cols-1 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleFullAnalyze}
            disabled={loadingAction !== null}
            className="justify-start border-border bg-[var(--sp-bg-elevated)] hover:border-[#22D3EE]/50"
          >
            {loadingAction === 'analyze' ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin text-[#22D3EE]" />
            ) : (
              <Wand2 className="mr-1.5 h-3.5 w-3.5 text-[#22D3EE]" />
            )}
            Run Full AI Triage (Category, Priority, Sentiment)
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSuggestReply}
              disabled={loadingAction !== null}
              className="justify-start border-border bg-[var(--sp-bg-elevated)] hover:border-[#8B5CF6]/50"
            >
              {loadingAction === 'reply' ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin text-[#8B5CF6]" />
              ) : (
                <MessageSquarePlus className="mr-1.5 h-3.5 w-3.5 text-[#8B5CF6]" />
              )}
              Suggest Reply
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCheckDuplicates}
              disabled={loadingAction !== null}
              className="justify-start border-border bg-[var(--sp-bg-elevated)] hover:border-[#22D3EE]/50"
            >
              {loadingAction === 'duplicates' ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin text-[#22D3EE]" />
              ) : (
                <SearchCheck className="mr-1.5 h-3.5 w-3.5 text-[#22D3EE]" />
              )}
              Duplicates
            </Button>
          </div>
        </div>

        {/* Structured Triage Output + Human Approval */}
        {analysis && analysis.summary && (
          <div className="space-y-2 rounded-lg border border-border bg-[var(--sp-bg-elevated)] p-3 text-xs">
            <div className="flex flex-wrap gap-1.5 font-semibold">
              <span className="rounded bg-[#8B5CF6]/15 px-2 py-0.5 text-[#8B5CF6]">
                {analysis.category}
              </span>
              <span className="rounded bg-[#FBBF24]/15 px-2 py-0.5 text-[#FBBF24]">
                {analysis.priority}
              </span>
            </div>
            <p className="text-foreground">{analysis.summary}</p>
            {analysis.suggestedAction && (
              <p className="text-muted-foreground">
                <strong>Next Step:</strong> {analysis.suggestedAction}
              </p>
            )}
            <Button
              type="button"
              size="sm"
              onClick={handleApplyTriage}
              disabled={loadingAction !== null}
              className="w-full bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
            >
              <Check className="mr-1.5 h-3.5 w-3.5" />
              Approve & Apply Suggestions
            </Button>
          </div>
        )}

        {/* Duplicate Ticket Detection Results */}
        {duplicates !== null && (
          <div className="rounded-lg border border-border bg-[var(--sp-bg-elevated)] p-3 text-xs">
            <p className="mb-1.5 font-semibold text-foreground">
              Potential Duplicates ({duplicates.length})
            </p>
            {duplicates.length === 0 ? (
              <p className="text-muted-foreground">No similar tickets found.</p>
            ) : (
              <ul className="space-y-1.5">
                {duplicates.map((d) => (
                  <li key={d._id} className="flex justify-between gap-2">
                    <span className="truncate text-foreground">
                      <strong className="font-mono text-[#22D3EE]">
                        {d.ticketId}
                      </strong>{' '}
                      {d.subject}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {Math.round(d.similarity * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Editable Suggested Reply */}
        {suggestion && (
          <div className="space-y-2 rounded-lg border border-border bg-[var(--sp-bg-elevated)] p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground">
                Editable Reply Draft
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-[#22D3EE] hover:underline"
              >
                <Copy className="h-3 w-3" />
                Copy
              </button>
            </div>
            <textarea
              rows={5}
              value={suggestion}
              onChange={(e) => setSuggestion(e.target.value)}
              className="w-full rounded border border-border bg-background p-2 text-xs leading-relaxed text-foreground focus:border-primary focus:outline-none"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
