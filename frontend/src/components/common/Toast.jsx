import toast from 'react-hot-toast';

export const toastSuccess = (message, options) =>
  toast.success(message, {
    style: {
      background: 'var(--sp-bg-elevated)',
      color: 'var(--sp-text-main)',
      border: '1px solid rgba(52, 211, 153, 0.35)',
    },
    ...options,
  });

export const toastError = (message, options) =>
  toast.error(message, {
    style: {
      background: 'var(--sp-bg-elevated)',
      color: 'var(--sp-text-main)',
      border: '1px solid rgba(251, 113, 133, 0.35)',
    },
    ...options,
  });

export const toastInfo = (message, options) =>
  toast(message, {
    style: {
      background: 'var(--sp-bg-elevated)',
      color: 'var(--sp-text-main)',
      border: '1px solid rgba(34, 211, 238, 0.35)',
    },
    ...options,
  });

export const toastWarning = (message, options) =>
  toast(message, {
    style: {
      background: 'var(--sp-bg-elevated)',
      color: 'var(--sp-text-main)',
      border: '1px solid rgba(251, 191, 36, 0.35)',
    },
    ...options,
  });

export default toast;
