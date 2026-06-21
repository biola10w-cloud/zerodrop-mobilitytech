const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

const AI_ROUTING_URL = process.env.AI_ROUTING_SERVICE_URL;

// --- Technician requests their optimal visiting order for today's assigned jobs ---
async function getOptimizedRoute(req, res, next) {
  try {
    if (!AI_ROUTING_URL) {
      return next(new AppError('AI routing service is not configured', 503));
    }

    const profile = await prisma.technicianProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return next(new AppError('Technician profile not found', 404));
    if (profile.currentLat == null || profile.currentLng == null) {
      return next(new AppError('Update your current location before requesting a route', 422));
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const jobs = await prisma.booking.findMany({
      where: {
        technicianId: profile.id,
        scheduledAt: { gte: startOfDay, lte: endOfDay },
        status: { in: ['ASSIGNED', 'EN_ROUTE'] },
      },
    });

    if (jobs.length === 0) {
      return res.json({ success: true, data: { orderedBookingIds: [], totalDistanceKm: 0, legDistancesKm: [] } });
    }

    const response = await fetch(`${AI_ROUTING_URL}/optimize-route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        depot: { id: 'depot', lat: profile.currentLat, lng: profile.currentLng },
        stops: jobs.map((j) => ({ id: j.id, lat: j.locationLat, lng: j.locationLng })),
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return next(new AppError('AI routing service failed to compute a route', 502));
    }

    const { orderedStopIds, totalDistanceKm, legDistancesKm } = await response.json();

    res.json({
      success: true,
      data: { orderedBookingIds: orderedStopIds, totalDistanceKm, legDistancesKm },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getOptimizedRoute };
