import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BookOpen, Search, Eye, ThumbsUp, ThumbsDown, X, Copy, CornerDownLeft, Flame, Clock } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';
import { getCategories } from '@/api/categoryApi';
import useAuth from '@/hooks/useAuth';
import useDebounce from '@/hooks/useDebounce';
import { ROLES } from '@/utils/constants';
import { formatDate } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Loader from '@/components/common/Loader';

export default function KnowledgeBasePage({
  title = 'Knowledge Base',
  subtitle = 'Browse guides, FAQs, and troubleshooting solutions.',
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isStaff = user?.role === ROLES.AGENT || user?.role === ROLES.ADMIN;

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [categories, setCategories] = useState([]);
  const [articles, setArticles] = useState([]);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    getCategories()
      .then((res) => setCategories(res.data?.data?.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await axiosInstance.get('/knowledge-articles', {
          params: { search: debouncedQuery, category },
        });
        setArticles(data.data?.articles || []);
      } catch (err) {
        toast.error(err.message || 'Failed to load knowledge base');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [debouncedQuery, category]);

  const handleOpenArticle = async (article) => {
    setSelectedArticle(article);
    try {
      const { data } = await axiosInstance.post(
        `/knowledge-articles/${article._id}/view`
      );
      const nextViews = data?.data?.views;
      if (typeof nextViews === 'number') {
        setArticles((prev) =>
          prev.map((a) => (a._id === article._id ? { ...a, views: nextViews } : a))
        );
        setSelectedArticle((prev) =>
          prev && prev._id === article._id ? { ...prev, views: nextViews } : prev
        );
      }
    } catch {
      // Non-blocking view count
    }
  };

  const handleHelpful = async (articleId, helpful = true) => {
    try {
      const { data } = await axiosInstance.post(
        `/knowledge-articles/${articleId}/helpful`,
        { helpful }
      );
      const nextCount = data?.data?.helpfulCount;
      const nextUnhelpful = data?.data?.unhelpfulCount;
      setArticles((prev) =>
        prev.map((a) =>
          a._id === articleId
            ? {
                ...a,
                helpfulCount: nextCount ?? a.helpfulCount,
                unhelpfulCount: nextUnhelpful ?? a.unhelpfulCount,
              }
            : a
        )
      );
      setSelectedArticle((prev) =>
        prev && prev._id === articleId
          ? {
              ...prev,
              helpfulCount: nextCount ?? prev.helpfulCount,
              unhelpfulCount: nextUnhelpful ?? prev.unhelpfulCount,
            }
          : prev
      );
      toast.success('Thanks for your feedback!');
    } catch (err) {
      toast.error(err.message || 'Could not record feedback');
    }
  };

  const popularArticles = useMemo(
    () => [...articles].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 3),
    [articles]
  );

  const recentArticles = useMemo(
    () =>
      [...articles]
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 3),
    [articles]
  );

  const relatedArticles = useMemo(() => {
    if (!selectedArticle) return [];
    return articles
      .filter((a) => a._id !== selectedArticle._id)
      .sort((a, b) => {
        const aSame = a.category?._id === selectedArticle.category?._id ? 1 : 0;
        const bSame = b.category?._id === selectedArticle.category?._id ? 1 : 0;
        return bSame - aSame;
      })
      .slice(0, 3);
  }, [articles, selectedArticle]);

  const handleCopyArticle = (article) => {
    const snippet = `${article.title}\n\n${article.content}`;
    navigator.clipboard.writeText(snippet);
    toast.success('Article copied — paste into any ticket reply');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help articles & FAQs..."
            className="pl-9"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {selectedArticle && (
        <Card className="border-primary/40 shadow-md">
          <CardContent className="space-y-4 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Badge variant="secondary">
                  {selectedArticle.category?.name || 'General'}
                </Badge>
                <h2 className="mt-2 text-lg font-bold">
                  {selectedArticle.title}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Updated {formatDate(selectedArticle.updatedAt)} ·{' '}
                  {selectedArticle.views || 0} views
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedArticle(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="whitespace-pre-wrap text-sm leading-relaxed">
              {selectedArticle.content}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  Was this article helpful?
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleHelpful(selectedArticle._id, true)}
                >
                  <ThumbsUp className="mr-1.5 h-3.5 w-3.5 text-[#34D399]" />
                  Helpful ({selectedArticle.helpfulCount || 0})
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleHelpful(selectedArticle._id, false)}
                >
                  <ThumbsDown className="mr-1.5 h-3.5 w-3.5 text-[#FB7185]" />
                  Not Helpful ({selectedArticle.unhelpfulCount || 0})
                </Button>
              </div>

              {isStaff && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopyArticle(selectedArticle)}
                  >
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                    Copy for Reply
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      handleCopyArticle(selectedArticle);
                      navigate(
                        user?.role === ROLES.AGENT
                          ? '/agent/tickets'
                          : '/admin/tickets'
                      );
                    }}
                  >
                    <CornerDownLeft className="mr-1.5 h-3.5 w-3.5" />
                    Use in Ticket
                  </Button>
                </div>
              )}
            </div>

            {relatedArticles.length > 0 && (
              <div className="space-y-2 border-t border-border pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Related Articles
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {relatedArticles.map((rel) => (
                    <button
                      key={rel._id}
                      type="button"
                      onClick={() => handleOpenArticle(rel)}
                      className="rounded-lg border border-border bg-background/50 p-2.5 text-left text-xs transition-colors hover:border-[#22D3EE]/50"
                    >
                      <p className="line-clamp-1 font-semibold text-foreground">
                        {rel.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {rel.category?.name || 'General'}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader />
        </div>
      ) : articles.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No published knowledge base articles match your search.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {!debouncedQuery && category === 'all' && articles.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="border-border bg-card shadow-sm">
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Flame className="h-3.5 w-3.5 text-[#FBBF24]" />
                    Popular Articles
                  </div>
                  <div className="space-y-2">
                    {popularArticles.map((art) => (
                      <button
                        key={art._id}
                        type="button"
                        onClick={() => handleOpenArticle(art)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-background/50 px-3 py-2 text-left text-xs transition-colors hover:border-[#22D3EE]/50"
                      >
                        <span className="truncate font-medium text-foreground">
                          {art.title}
                        </span>
                        <span className="shrink-0 text-muted-foreground">
                          {art.views || 0} views
                        </span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border bg-card shadow-sm">
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-[#22D3EE]" />
                    Recently Updated
                  </div>
                  <div className="space-y-2">
                    {recentArticles.map((art) => (
                      <button
                        key={art._id}
                        type="button"
                        onClick={() => handleOpenArticle(art)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-background/50 px-3 py-2 text-left text-xs transition-colors hover:border-[#22D3EE]/50"
                      >
                        <span className="truncate font-medium text-foreground">
                          {art.title}
                        </span>
                        <span className="shrink-0 text-muted-foreground">
                          {formatDate(art.updatedAt)}
                        </span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
          {articles.map((article) => (
            <Card
              key={article._id}
              onClick={() => handleOpenArticle(article)}
              className="cursor-pointer rounded-xl shadow-sm transition-shadow hover:shadow-md"
            >
              <CardContent className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">
                    {article.category?.name || 'General'}
                  </Badge>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3 w-3" /> {article.views || 0}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ThumbsUp className="h-3 w-3" /> {article.helpfulCount || 0}
                    </span>
                  </div>
                </div>
                <h3 className="mt-3 flex items-start gap-2 font-semibold">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  {article.title}
                </h3>
                {article.content && (
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                    {article.content}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
          </div>
        </div>
      )}
    </div>
  );
}
