import { useEffect, useState } from 'react';
import { adminApi } from '../api/endpoints';
import type { Booking } from '../types';

export default function QualityControl() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .qualityQueue()
      .then(setBookings)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-8">
      <h1 className="font-display text-2xl font-bold text-ink">Quality control</h1>
      <p className="mt-1 text-sm text-ink/50">
        Completed jobs missing a before or after photo — flag for technician follow-up.
      </p>

      {!loading && bookings.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <p className="text-sm text-ink/50">Nothing in the queue. Every completed job has full photo coverage.</p>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {bookings.map((b) => (
          <div key={b.id} className="rounded-2xl border border-line bg-white p-4">
            <p className="font-display text-sm font-bold text-ink">{b.address}</p>
            <p className="mt-1 text-xs text-ink/50">{b.technician?.user.fullName ?? 'Unassigned'}</p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <PhotoSlot label="Before" url={b.beforePhotoUrl} />
              <PhotoSlot label="After" url={b.afterPhotoUrl} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PhotoSlot({ label, url }: { label: string; url: string | null }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-ink/40">{label}</p>
      {url ? (
        <img src={url} alt={label} className="h-24 w-full rounded-lg object-cover" />
      ) : (
        <div className="flex h-24 w-full items-center justify-center rounded-lg border-2 border-dashed border-rust/40 bg-rust-light">
          <span className="text-xs font-semibold text-rust">Missing</span>
        </div>
      )}
    </div>
  );
}
