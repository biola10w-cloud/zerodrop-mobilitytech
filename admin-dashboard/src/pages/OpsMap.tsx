import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import { cityApi, technicianApi, bookingApi } from '../api/endpoints';
import type { City, TechnicianProfile, Booking } from '../types';

const REFRESH_MS = 15000;

export default function OpsMap() {
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState<string>('');
  const [technicians, setTechnicians] = useState<TechnicianProfile[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => {
    cityApi.list().then((list) => {
      setCities(list);
      if (list.length > 0) setCityId(list[0].id);
    });
  }, []);

  useEffect(() => {
    if (!cityId) return;

    const load = () => {
      technicianApi.list(cityId).then(setTechnicians);
      bookingApi.list().then((all) =>
        setBookings(all.filter((b) => b.cityId === cityId && ['ASSIGNED', 'EN_ROUTE', 'IN_PROGRESS'].includes(b.status)))
      );
    };

    load();
    const interval = setInterval(load, REFRESH_MS);
    return () => clearInterval(interval);
  }, [cityId]);

  const activeCity = cities.find((c) => c.id === cityId);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line bg-white px-8 py-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Ops map</h1>
          <p className="mt-1 text-sm text-ink/50">
            {technicians.filter((t) => t.isAvailable).length} technicians live · refreshes every 15s
          </p>
        </div>
        <select
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-teal"
        >
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1">
        {activeCity && (
          <MapContainer
            key={activeCity.id}
            center={[activeCity.centerLat, activeCity.centerLng]}
            zoom={12}
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {technicians
              .filter((t) => t.currentLat != null && t.currentLng != null)
              .map((t) => (
                <CircleMarker
                  key={t.id}
                  center={[t.currentLat as number, t.currentLng as number]}
                  radius={7}
                  pathOptions={{
                    color: t.isAvailable ? '#0B5E59' : '#94A3B8',
                    fillColor: t.isAvailable ? '#0B5E59' : '#94A3B8',
                    fillOpacity: 0.9,
                  }}
                >
                  <Popup>
                    <p className="font-semibold">{t.user.fullName}</p>
                    <p className="text-xs text-ink/60">
                      {t.isAvailable ? 'Available' : 'Offline'} · {t.totalJobsDone} jobs · ★{' '}
                      {t.performanceScore.toFixed(1)}
                    </p>
                  </Popup>
                </CircleMarker>
              ))}

            {bookings.map((b) => (
              <Marker key={b.id} position={[b.locationLat, b.locationLng]}>
                <Popup>
                  <p className="font-semibold">{b.address}</p>
                  <p className="text-xs text-ink/60">
                    {b.status.replace('_', ' ')} · {b.vehicleType}
                  </p>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>
    </div>
  );
}
