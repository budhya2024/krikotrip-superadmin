import { CheckCircle2, Clock, ShieldCheck, XCircle } from 'lucide-react';
import type { EnquiryStatus } from '../api/enquiries';

export const ENQUIRY_STATUSES: readonly EnquiryStatus[] = [
  'new',
  'pending',
  'in_progress',
  'confirmed',
  'completed',
  'cancelled',
];

export function getEnquiryStatusBadge(status: EnquiryStatus) {
  switch (status) {
    case 'new':
      return {
        label: 'New',
        className: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        textClassName: 'text-amber-600 dark:text-amber-400',
        icon: <Clock className="w-3 h-3 text-sky-500" />,
      };
    case 'pending':
      return {
        label: 'Pending',
        className: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        textClassName: 'text-amber-600 dark:text-amber-400',
        icon: <Clock className="w-3 h-3 text-amber-500" />,
      };
    case 'in_progress':
      return {
        label: 'In Progress',
        className: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
        textClassName: 'text-blue-600 dark:text-blue-400',
        icon: <Clock className="w-3 h-3 text-indigo-500" />,
      };
    case 'confirmed':
      return {
        label: 'Confirmed',
        className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        textClassName: 'text-emerald-600 dark:text-emerald-400',
        icon: <CheckCircle2 className="w-3 h-3 text-emerald-500" />,
      };
    case 'completed':
      return {
        label: 'Completed',
        className: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        textClassName: 'text-emerald-600 dark:text-emerald-400',
        icon: <ShieldCheck className="w-3 h-3 text-blue-500" />,
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        className: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        textClassName: 'text-rose-600 dark:text-rose-400',
        icon: <XCircle className="w-3 h-3 text-rose-500" />,
      };
  }
}
