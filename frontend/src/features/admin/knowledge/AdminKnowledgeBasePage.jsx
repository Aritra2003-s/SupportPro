import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  BookOpen,
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  ThumbsUp,
} from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import { getCategories } from '@/api/categoryApi';
import { formatDate } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Loader from '@/components/common/Loader';

export default function AdminKnowledgeBasePage() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
    category: '',
    tags: '',
    isPublished: true,
  });

  const loadArticles = async () => {
    setLoading(true);
    try {
      const [artRes, catRes] = await Promise.all([
        adminApi.getKnowledgeArticles({
          all: 'true',
          search,
          category: selectedCategory,
        }),
        getCategories(),
      ]);
      setArticles(artRes.data?.data?.articles || []);
      setCategories(catRes.data?.data?.categories || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load knowledge base');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArticles();
  }, [selectedCategory]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadArticles();
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({
      title: '',
      content: '',
      category: '',
      tags: '',
      isPublished: true,
    });
  };

  const handleEdit = (article) => {
    setEditingId(article._id);
    setForm({
      title: article.title,
      content: article.content,
      category: article.category?._id || '',
      tags: (article.tags || []).join(', '),
      isPublished: Boolean(article.isPublished),
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      title: form.title.trim(),
      content: form.content.trim(),
      category: form.category || null,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      isPublished: Boolean(form.isPublished),
    };

    try {
      if (editingId) {
        await adminApi.updateKnowledgeArticle(editingId, payload);
        toast.success('Article updated');
      } else {
        await adminApi.createKnowledgeArticle(payload);
        toast.success('Article created');
      }
      resetForm();
      loadArticles();
    } catch (err) {
      toast.error(err.message || 'Failed to save article');
    }
  };

  const handleTogglePublish = async (article) => {
    try {
      await adminApi.updateKnowledgeArticle(article._id, {
        isPublished: !article.isPublished,
      });
      toast.success(
        article.isPublished ? 'Article unpublished' : 'Article published'
      );
      loadArticles();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this knowledge base article?')) return;
    try {
      await adminApi.deleteKnowledgeArticle(id);
      toast.success('Article deleted');
      setArticles((prev) => prev.filter((a) => a._id !== id));
    } catch (err) {
      toast.error(err.message || 'Failed to delete article');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Knowledge Base</h1>
          <p className="text-sm text-muted-foreground">
            Create, categorize, publish, and track views & helpfulness of support articles.
          </p>
        </div>

        <Button onClick={() => (showForm ? resetForm() : setShowForm(true))}>
          <Plus className="mr-2 h-4 w-4" />
          {showForm ? 'Cancel' : 'New Article'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {editingId ? 'Edit Article' : 'Create Knowledge Base Article'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Title</Label>
                  <Input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. How to configure SSO authentication"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Content</Label>
                <textarea
                  required
                  rows={5}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Write clear troubleshooting steps or documentation..."
                  className="w-full rounded-md border border-input bg-background p-3 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Tags (comma separated)</Label>
                  <Input
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    placeholder="sso, login, billing"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={form.isPublished}
                      onChange={(e) =>
                        setForm({ ...form, isPublished: e.target.checked })
                      }
                    />
                    Publish immediately
                  </label>
                </div>
              </div>

              <Button type="submit">
                {editingId ? 'Save Changes' : 'Create Article'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search & Category Filter */}
      <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search articles by title, content, or tags..."
            className="pl-9"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      {/* Articles List */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader />
        </div>
      ) : articles.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen className="h-8 w-8 text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">
              No knowledge base articles found.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {articles.map((article) => (
            <Card key={article._id} className="shadow-sm">
              <CardContent className="flex flex-wrap items-start justify-between gap-4 p-4">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{article.title}</h3>
                    <Badge
                      variant={article.isPublished ? 'default' : 'secondary'}
                    >
                      {article.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                    {article.category?.name && (
                      <Badge variant="outline">{article.category.name}</Badge>
                    )}
                  </div>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {article.content}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" /> {article.views || 0} views
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ThumbsUp className="h-3.5 w-3.5" />{' '}
                      {article.helpfulCount || 0} helpful
                    </span>
                    <span>Updated {formatDate(article.updatedAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleTogglePublish(article)}
                  >
                    {article.isPublished ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleEdit(article)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => handleDelete(article._id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
