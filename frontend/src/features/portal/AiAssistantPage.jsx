import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Sparkles, Send, Loader2, PlusCircle, BookOpen } from 'lucide-react';
import { askCustomerAssistant } from '@/api/aiApi';
import axiosInstance from '@/api/axiosInstance';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function AiAssistantPage() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [recommendedArticles, setRecommendedArticles] = useState([]);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am SupportPro AI. Ask me about your tickets, account access, billing, or troubleshooting steps.',
    },
  ]);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;

    const question = prompt.trim();
    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setPrompt('');
    setLoading(true);

    try {
      const [aiRes, kbRes] = await Promise.all([
        askCustomerAssistant(question),
        axiosInstance
          .get('/knowledge-articles', {
            params: { search: question.split(/\s+/).slice(0, 3).join(' ') },
          })
          .catch(() => ({ data: { data: { articles: [] } } })),
      ]);

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: aiRes.data.data.answer },
      ]);
      setRecommendedArticles((kbRes.data?.data?.articles || []).slice(0, 3));
    } catch (err) {
      toast.error(err.message || 'AI Assistant is unavailable');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            AI Support Assistant
          </h1>
          <p className="text-sm text-muted-foreground">
            Get instant answers, troubleshooting steps, and knowledge base recommendations.
          </p>
        </div>

        <Button asChild variant="outline">
          <Link to="/user/tickets/new">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Support Ticket
          </Link>
        </Button>
      </div>

      <Card className="rounded-xl shadow-sm">
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            SupportPro Copilot
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 p-5">
          <div className="max-h-96 space-y-3 overflow-y-auto">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={
                  m.role === 'user'
                    ? 'ml-auto max-w-xl rounded-xl bg-blue-600 p-3.5 text-sm text-white'
                    : 'max-w-xl rounded-xl bg-muted p-3.5 text-sm'
                }
              >
                {m.text}
              </div>
            ))}
          </div>

          <form onSubmit={handleAsk} className="flex gap-2 pt-2">
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask SupportPro AI anything..."
              className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            <Button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {loading ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-1.5 h-4 w-4" />
              )}
              Ask AI
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3 text-xs">
            <span className="text-muted-foreground">
              Couldn&apos;t resolve your issue? Our support team is ready to help.
            </span>
            <Link
              to="/user/tickets/new"
              className="font-semibold text-primary hover:underline"
            >
              Open a Support Ticket →
            </Link>
          </div>
        </CardContent>
      </Card>

      {recommendedArticles.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-primary" />
              Recommended Knowledge Base Articles
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recommendedArticles.map((art) => (
              <Link
                key={art._id}
                to="/user/help-center"
                className="block rounded-lg border p-3 text-xs hover:bg-muted/30"
              >
                <p className="font-semibold">{art.title}</p>
                <p className="mt-1 line-clamp-2 text-muted-foreground">
                  {art.content}
                </p>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
