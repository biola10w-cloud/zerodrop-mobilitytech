import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminApi, cityApi } from '../api/endpoints';
import type { Analytics, City } from '../types';
import StatCard from '../components/StatCard';

export default function Dashboard() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState<string>('');

  useEffect(() => {
    cityApi.list().then(setCities);
  }, []);

  useEffect(() => {
    adminApi.analytics(cityId ? { cityId } : undefined).then(setAnalytics);
  }, [cityId]);

  const chartData =
    analytics?.bookingsByStatus.map((s) => ({ status: s.status.replace('_', ' '), count: s.count })) ?? [];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Overview</h1>
          <p className="mt-1 text-sm text-ink/50">Operations across all active cities.</p>
        </div>

        <select
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-teal"
        >
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {analytics && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total bookings" value={analytics.totalBookings.toLocaleString()} />
            <StatCard label="Revenue" value={`$${analytics.totalRevenue.toLocaleString()}`} />
            <StatCard label="Active technicians" value={analytics.activeTechnicians.toLocaleString()} />
            <StatCard
              label="Avg. rating"
              value={analytics.averageRating ? analytics.averageRating.toFixed(2) : '—'}
              hint={analytics.averageRating ? 'out of 5' : 'no reviews yet'}
            />
          </div>

          <div className="mt-6 rounded-2xl border border-line bg-white p-6">
            <h2 className="font-display text-sm font-bold text-ink">Bookings by status</h2>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E1D8" vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 12, fill: '#0F172A99' }} axisLine={{ stroke: '#E5E1D8' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#0F172A99' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip cursor={{ fill: '#F7F5F0' }} contentStyle={{ borderRadius: 8, borderColor: '#E5E1D8', fontSize: 13 }} />
                  <Bar dataKey="count" fill="#0B5E59" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
