import { useEffect, useState } from 'react';
import { adminApi, bookingApi } from '../api/endpoints';
import type { Booking } from '../types';
import StatusBadge from '../components/StatusBadge';

export default function Disputes() {
  const [disputes, setDisputes] = useState<Booking[]>([]);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const refresh = () => adminApi.disputes().then(setDisputes);

  useEffect(() => {
    refresh();
  }, []);

  const resolve = async (id: string, outcome: 'COMPLETED' | 'CANCELLED') => {
    setResolvingId(id);
    try {
      await bookingApi.updateStatus(id, outcome);
      await refresh();
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="p-8">
      <h1 className="font-display text-2xl font-bold text-ink">Disputes</h1>
      <p className="mt-1 text-sm text-ink/50">Resolve in favor of completion or cancellation/refund.</p>

      {disputes.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <p className="text-sm text-ink/50">No open disputes.</p>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {disputes.map((d) => (
          <div key={d.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-display text-sm font-bold text-ink">{d.address}</p>
                <p className="mt-1 text-xs text-ink/50">
                  {d.customer?.fullName} · {d.technician?.user.fullName ?? 'Unassigned'} · {d.currency} {d.price}
                </p>
              </div>
              <StatusBadge status={d.status} />
            </div>

            {d.payment && (
              <p className="mt-2 text-xs text-ink/40">
                Payment: {d.payment.status} ({d.currency} {d.payment.amount})
              </p>
            )}

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => resolve(d.id, 'COMPLETED')}
                disabled={resolvingId === d.id}
                className="rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-dark disabled:opacity-60"
              >
                Mark completed
              </button>
              <button
                onClick={() => resolve(d.id, 'CANCELLED')}
                disabled={resolvingId === d.id}
                className="rounded-lg border border-danger px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/5 disabled:opacity-60"
              >
                Cancel & refund
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
