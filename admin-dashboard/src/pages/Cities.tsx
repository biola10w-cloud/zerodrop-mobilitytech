import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { cityApi } from '../api/endpoints';
import type { City, VehicleType } from '../types';

const VEHICLE_TYPES: VehicleType[] = ['SEDAN', 'SUV', 'TRUCK', 'MOTORCYCLE', 'VAN'];

export default function Cities() {
  const [cities, setCities] = useState<City[]>([]);
  const [showNewCity, setShowNewCity] = useState(false);
  const [editingPricingFor, setEditingPricingFor] = useState<string | null>(null);

  const refresh = () => cityApi.list().then(setCities);

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Cities & pricing</h1>
          <p className="mt-1 text-sm text-ink/50">Manage where ZeroDrop operates and what it charges.</p>
        </div>
        <button
          onClick={() => setShowNewCity(true)}
          className="rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white hover:bg-teal-dark"
        >
          + Add city
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {cities.map((city) => (
          <div key={city.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-ink">{city.name}</h2>
                <p className="text-xs text-ink/50">
                  {city.countryCode} · {city.currency} · {city.timezone}
                </p>
              </div>
              <button
                onClick={() => setEditingPricingFor(city.id)}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-teal hover:text-teal"
              >
                Edit pricing
              </button>
            </div>

            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-ink/40">
                  <th className="pb-2 font-medium">Vehicle</th>
                  <th className="pb-2 font-medium">Base</th>
                  <th className="pb-2 font-medium">Per km</th>
                </tr>
              </thead>
              <tbody>
                {VEHICLE_TYPES.map((vt) => {
                  const plan = city.pricingPlans.find((p) => p.vehicleType === vt);
                  return (
                    <tr key={vt} className="border-t border-line">
                      <td className="py-1.5 font-medium text-ink/80">{vt}</td>
                      <td className="py-1.5 font-mono text-ink/70">
                        {plan ? `${city.currency} ${plan.basePrice}` : '—'}
                      </td>
                      <td className="py-1.5 font-mono text-ink/70">{plan ? plan.pricePerKm : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      {showNewCity && <NewCityModal onClose={() => setShowNewCity(false)} onCreated={refresh} />}
      {editingPricingFor && (
        <PricingModal
          city={cities.find((c) => c.id === editingPricingFor)!}
          onClose={() => setEditingPricingFor(null)}
          onSaved={refresh}
        />
      )}
    </div>
  );
}

function NewCityModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    name: '',
    countryCode: '',
    timezone: 'UTC',
    currency: 'USD',
    centerLat: '',
    centerLng: '',
  });
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await cityApi.create({
        name: form.name,
        countryCode: form.countryCode.toUpperCase(),
        timezone: form.timezone,
        currency: form.currency.toUpperCase(),
        centerLat: Number(form.centerLat),
        centerLng: Number(form.centerLng),
      });
      onCreated();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add a city" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
        <Field
          label="Country code"
          value={form.countryCode}
          onChange={(v) => setForm({ ...form, countryCode: v })}
          placeholder="NG"
          required
        />
        <Field label="Timezone" value={form.timezone} onChange={(v) => setForm({ ...form, timezone: v })} placeholder="Africa/Lagos" />
        <Field label="Currency" value={form.currency} onChange={(v) => setForm({ ...form, currency: v })} placeholder="NGN" />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Center latitude" value={form.centerLat} onChange={(v) => setForm({ ...form, centerLat: v })} required />
          <Field label="Center longitude" value={form.centerLng} onChange={(v) => setForm({ ...form, centerLng: v })} required />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-2 w-full rounded-lg bg-teal py-2.5 text-sm font-semibold text-white hover:bg-teal-dark disabled:opacity-60"
        >
          {saving ? 'Adding…' : 'Add city'}
        </button>
      </form>
    </Modal>
  );
}

function PricingModal({ city, onClose, onSaved }: { city: City; onClose: () => void; onSaved: () => void }) {
  const [vehicleType, setVehicleType] = useState<VehicleType>('SEDAN');
  const [basePrice, setBasePrice] = useState('');
  const [pricePerKm, setPricePerKm] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await cityApi.setPricing(city.id, {
        vehicleType,
        basePrice: Number(basePrice),
        pricePerKm: Number(pricePerKm),
        currency: city.currency,
      });
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Pricing — ${city.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">Vehicle type</label>
          <select
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value as VehicleType)}
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-teal"
          >
            {VEHICLE_TYPES.map((vt) => (
              <option key={vt} value={vt}>
                {vt}
              </option>
            ))}
          </select>
        </div>
        <Field label={`Base price (${city.currency})`} value={basePrice} onChange={setBasePrice} required />
        <Field label={`Price per km (${city.currency})`} value={pricePerKm} onChange={setPricePerKm} required />
        <button
          type="submit"
          disabled={saving}
          className="mt-2 w-full rounded-lg bg-teal py-2.5 text-sm font-semibold text-white hover:bg-teal-dark disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save pricing'}
        </button>
      </form>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-teal"
      />
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-ink">{title}</h2>
          <button onClick={onClose} className="text-ink/40 hover:text-ink">
            ✕
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
