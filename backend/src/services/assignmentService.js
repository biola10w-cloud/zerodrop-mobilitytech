const prisma = require('../config/prisma');
const { haversineKm } = require('./pricingService');
const logger = require('../utils/logger');

const AI_ROUTING_URL = process.env.AI_ROUTING_SERVICE_URL;

/**
 * Selects the best technician for a booking.
 * Tries the AI routing microservice first (Phase 3); falls back to a local
 * weighted score (distance + performance) so the platform works standalone.
 */
async function assignTechnician(booking) {
  const candidates = await prisma.technicianProfile.findMany({
    where: {
      cityId: booking.cityId,
      isAvailable: true,
      currentLat: { not: null },
      currentLng: { not: null },
    },
    include: { user: true },
  });

  if (candidates.length === 0) return null;

  if (AI_ROUTING_URL) {
    try {
      const res = await fetch(`${AI_ROUTING_URL}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking: { lat: booking.locationLat, lng: booking.locationLng, cityId: booking.cityId },
          candidates: candidates.map((c) => ({
            id: c.id,
            lat: c.currentLat,
            lng: c.currentLng,
            performanceScore: c.performanceScore,
          })),
        }),
        signal: AbortSignal.timeout(3000),
      });

      if (res.ok) {
        const { technicianId } = await res.json();
        const chosen = candidates.find((c) => c.id === technicianId);
        if (chosen) return chosen;
      }
    } catch (err) {
      logger.warn(`AI routing service unavailable, using local fallback: ${err.message}`);
    }
  }

  return localBestMatch(booking, candidates);
}

function localBestMatch(booking, candidates) {
  // Weighted score: closer distance and higher performance score both improve ranking.
  // Distance is normalized against the farthest candidate so it's comparable to a 0-5 performance scale.
  const distances = candidates.map((c) =>
    haversineKm(booking.locationLat, booking.locationLng, c.currentLat, c.currentLng)
  );
  const maxDist = Math.max(...distances, 1);

  let best = null;
  let bestScore = -Infinity;

  candidates.forEach((c, i) => {
    const distanceScore = 1 - distances[i] / maxDist; // 0 (far) to 1 (near)
    const score = distanceScore * 0.6 + (c.performanceScore / 5) * 0.4;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  });

  return best;
}

module.exports = { assignTechnician };
