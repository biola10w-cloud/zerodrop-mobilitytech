import type { BookingStatus } from '../types';

const STYLES: Record<BookingStatus, string> = {
  PENDING: 'bg-line text-ink/60',
  ASSIGNED: 'bg-teal-light text-teal-dark',
  EN_ROUTE: 'bg-teal-light text-teal-dark',
  IN_PROGRESS: 'bg-rust-light text-rust',
  COMPLETED: 'bg-teal text-white',
  CANCELLED: 'bg-line text-ink/40',
  DISPUTED: 'bg-danger/10 text-danger',
};

export default function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STYLES[status]}`}>
      {status.replace('_', ' ')}
    </span>
  );
}
