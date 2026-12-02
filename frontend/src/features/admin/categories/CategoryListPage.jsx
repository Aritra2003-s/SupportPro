import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FolderTree, Plus, Trash2 } from 'lucide-react';
import * as categoryApi from '@/api/categoryApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Loader from '@/components/common/Loader';

export default function CategoryListPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: '',
    description: '',
    color: '#2563EB',
  });

  const loadCategories = async () => {
    try {
      const { data } = await categoryApi.getCategories({ all: true });
      setCategories(data.data.categories || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await categoryApi.createCategory(form);
      toast.success('Category created');
      setForm({ name: '', description: '', color: '#2563EB' });
      loadCategories();
    } catch (err) {
      toast.error(err.message || 'Failed to create category');
    }
  };

  const handleDelete = async (id) => {
    try {
      await categoryApi.deleteCategory(id);
      toast.success('Category deleted');
      setCategories((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      toast.error(err.message || 'Failed to delete category');
    }
  };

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
        <h1 className="text-2xl font-bold tracking-tight">Ticket Categories</h1>
        <p className="text-sm text-muted-foreground">
          Organize incoming support requests into structured categories.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add New Category</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreate}
            className="grid items-end gap-4 sm:grid-cols-4"
          >
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                required
                placeholder="e.g. API & Integrations"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Input
                placeholder="Short description"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </div>
            <Button type="submit">
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Card key={cat._id} className="shadow-sm">
            <CardContent className="flex items-start justify-between p-4">
              <div className="flex items-start gap-3">
                <div
                  className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: cat.color || '#2563EB' }}
                >
                  <FolderTree className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-semibold">{cat.name}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {cat.description || 'No description'}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive"
                onClick={() => handleDelete(cat._id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
