import { format, formatDistanceToNow } from 'date-fns';
import { STATUS_COLORS, PRIORITY_COLORS } from './constants';

export const formatDate = (date) => {
  if (!date) return '—';
  return format(new Date(date), 'MMM dd, yyyy');
};

export const formatDateTime = (date) => {
  if (!date) return '—';
  return format(new Date(date), 'MMM dd, yyyy HH:mm');
};

export const formatRelativeTime = (date) => {
  if (!date) return '—';
  return formatDistanceToNow(new Date(date), { addSuffix: true });
};

export const truncateText = (text, length = 80) => {
  if (!text) return '';
  return text.length > length ? `${text.slice(0, length)}...` : text;
};

export const getInitials = (name) => {
  if (!name) return 'U';
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

export const getStatusColor = (status) => {
  const key = String(status || '').toUpperCase();
  return STATUS_COLORS[key] || STATUS_COLORS.OPEN;
};

export const getPriorityColor = (priority) => {
  const key = String(priority || '').toUpperCase();
  return PRIORITY_COLORS[key] || PRIORITY_COLORS.MEDIUM;
};

export const formatLabel = (str) => {
  if (!str) return '';
  return str
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};
