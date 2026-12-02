import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { ArrowLeft, Loader2, Send } from 'lucide-react';
import {
  createNewTicket,
  fetchCategories,
  fetchAgents,
  fetchCustomers,
} from './ticketSlice';
import useAuth from '@/hooks/useAuth';
import { ROLES, TICKET_PRIORITY } from '@/utils/constants';
import { formatLabel } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import FileUploader from '@/components/common/FileUploader';

const createSchema = z.object({
  subject: z
    .string()
    .min(3, 'Subject must be at least 3 characters')
    .max(200, 'Subject cannot exceed 200 characters'),
  description: z
    .string()
    .min(10, 'Please provide at least 10 characters of detail')
    .max(5000, 'Description cannot exceed 5000 characters'),
  category: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  customer: z.string().optional(),
  assignedAgent: z.string().optional(),
  tagsInput: z.string().optional(),
});

export default function CreateTicketPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { categories, agents, customers, isSubmitting } = useSelector(
    (state) => state.tickets
  );
  const [attachments, setAttachments] = useState([]);

  const isAdmin =
    user?.role === ROLES.ADMIN;

  useEffect(() => {
    dispatch(fetchCategories());
    if (isAdmin) {
      dispatch(fetchAgents());
      dispatch(fetchCustomers());
    }
  }, [dispatch, isAdmin]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createSchema),
    defaultValues: {
      subject: '',
      description: '',
      category: '',
      priority: 'MEDIUM',
      customer: '',
      assignedAgent: '',
      tagsInput: '',
    },
  });

  const subjectValue = watch('subject') || '';
  const descriptionValue = watch('description') || '';
  const basePath = isAdmin ? '/admin/tickets' : '/customer/tickets';

  const onSubmit = async (values) => {
    try {
      const tags = values.tagsInput
        ? values.tagsInput
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

      const payload = {
        subject: values.subject,
        description: values.description,
        priority: values.priority,
        category: values.category || undefined,
        customer: isAdmin && values.customer ? values.customer : undefined,
        assignedAgent:
          isAdmin && values.assignedAgent ? values.assignedAgent : undefined,
        tags,
        attachments: attachments.map((a) => a._id),
      };

      const ticket = await dispatch(createNewTicket(payload)).unwrap();
      toast.success(`Ticket ${ticket.ticketId} created!`);
      navigate(`${basePath}/${ticket._id}`);
    } catch (err) {
      toast.error(err || 'Failed to create ticket');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate(-1)}
        className="-ml-2"
      >
        <ArrowLeft className="mr-1.5 h-4 w-4" />
        Back
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">
            {isAdmin ? 'Submit a Support Ticket' : 'How Can We Help You?'}
          </CardTitle>
          <CardDescription>
            Describe the issue in detail so our team can resolve it quickly.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="subject">Subject</Label>
                <span className="text-xs text-muted-foreground">
                  {subjectValue.length} / 200
                </span>
              </div>
              <Input
                id="subject"
                maxLength={200}
                placeholder="Brief summary of the issue"
                {...register('subject')}
              />
              {errors.subject && (
                <p className="text-xs text-destructive">
                  {errors.subject.message}
                </p>
              )}
            </div>

            {isAdmin && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="customer">Customer</Label>
                  <select
                    id="customer"
                    {...register('customer')}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Myself ({user?.name})</option>
                    {customers.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} ({c.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="assignedAgent">Assigned Agent</Label>
                  <select
                    id="assignedAgent"
                    {...register('assignedAgent')}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {agents.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.name} ({a.department || a.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <select
                  id="category"
                  {...register('category')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Select a category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <select
                  id="priority"
                  {...register('priority')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {Object.values(TICKET_PRIORITY).map((p) => (
                    <option key={p} value={p}>
                      {formatLabel(p)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="description">Description</Label>
                <span className="text-xs text-muted-foreground">
                  {descriptionValue.length} / 5000
                </span>
              </div>
              <textarea
                id="description"
                rows={6}
                maxLength={5000}
                placeholder="Include steps to reproduce, expected behavior, and any error messages..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                {...register('description')}
              />
              {errors.description && (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="tagsInput">Tags (comma-separated, optional)</Label>
              <Input
                id="tagsInput"
                placeholder="e.g. billing, invoice, urgent"
                {...register('tagsInput')}
              />
            </div>

            <div className="space-y-2">
              <Label>Attachments (optional)</Label>
              <FileUploader
                attachments={attachments}
                onChange={setAttachments}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Submit Ticket
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
