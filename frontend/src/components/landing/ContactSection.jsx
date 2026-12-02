import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Send, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import axiosInstance from '@/api/axiosInstance';

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(120, 'Full name cannot exceed 120 characters'),
  email: z.string().email('Please enter a valid email address'),
  subject: z
    .string()
    .trim()
    .min(3, 'Subject must be at least 3 characters')
    .max(200, 'Subject cannot exceed 200 characters'),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(3000, 'Message cannot exceed 3000 characters'),
});

export default function ContactSection() {
  const [submittedMessage, setSubmittedMessage] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });

  const onSubmit = async (values) => {
    setSubmitError(null);
    try {
      const { data } = await axiosInstance.post('/contact', values);
      const msg =
        data?.message ||
        'Thank you! Your message has been received by our support team.';
      setSubmittedMessage(msg);
      toast.success(msg);
      reset();
    } catch (err) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Unable to send your message right now. Please try again.';
      setSubmitError(errMsg);
      toast.error(errMsg);
    }
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="border-b border-[var(--sp-border)] bg-[var(--sp-bg-section)] py-20"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex items-center rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#8B5CF6]">
            Contact
          </span>
          <h2
            id="contact-heading"
            className="mt-4 text-3xl font-bold tracking-tight text-[var(--sp-text-main)] sm:text-4xl"
          >
            Let&apos;s Talk About Better Support.
          </h2>
          <p className="mt-3 text-base text-[var(--sp-text-secondary)]">
            Have questions about onboarding, enterprise plans, or platform setup?
            Send us a message.
          </p>
        </div>

        <div className="mt-10 rounded-2xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-6 sm:p-8">
          {submittedMessage ? (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#34D399]/15 text-[#34D399]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[var(--sp-text-main)]">
                Message Sent
              </h3>
              <p className="mt-2 text-sm text-[var(--sp-text-secondary)]">
                {submittedMessage}
              </p>
              <button
                type="button"
                onClick={() => setSubmittedMessage(null)}
                className="mt-5 inline-flex h-9 items-center rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-elevated)] px-4 text-xs font-semibold text-[var(--sp-text-main)] hover:border-[#8B5CF6]"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FB7185]/35 bg-[#FB7185]/10 p-3.5 text-xs text-[#FB7185]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="mb-1.5 block text-xs font-medium text-[var(--sp-text-secondary)]"
                  >
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    {...register('name')}
                    placeholder="Alex Morgan"
                    className="h-10 w-full rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-main)] px-3.5 text-sm text-[var(--sp-text-main)] placeholder:text-[var(--sp-text-muted)] focus:border-[#8B5CF6] focus:outline-none"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-[#FB7185]">{errors.name.message}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-1.5 block text-xs font-medium text-[var(--sp-text-secondary)]"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    {...register('email')}
                    placeholder="alex@company.com"
                    className="h-10 w-full rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-main)] px-3.5 text-sm text-[var(--sp-text-main)] placeholder:text-[var(--sp-text-muted)] focus:border-[#8B5CF6] focus:outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-[#FB7185]">{errors.email.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="mb-1.5 block text-xs font-medium text-[var(--sp-text-secondary)]"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  {...register('subject')}
                  placeholder="Enterprise workspace inquiry"
                  className="h-10 w-full rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-main)] px-3.5 text-sm text-[var(--sp-text-main)] placeholder:text-[var(--sp-text-muted)] focus:border-[#8B5CF6] focus:outline-none"
                />
                {errors.subject && (
                  <p className="mt-1 text-xs text-[#FB7185]">{errors.subject.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="mb-1.5 block text-xs font-medium text-[var(--sp-text-secondary)]"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  {...register('message')}
                  placeholder="Tell us how we can help..."
                  className="w-full rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-main)] p-3.5 text-sm text-[var(--sp-text-main)] placeholder:text-[var(--sp-text-muted)] focus:border-[#8B5CF6] focus:outline-none"
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-[#FB7185]">{errors.message.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#8B5CF6] text-sm font-semibold text-white transition-colors hover:bg-[#7C3AED] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending Message...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Send Message
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
