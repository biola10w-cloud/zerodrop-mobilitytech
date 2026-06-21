const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

// Haversine distance in km — used to estimate price-per-km from the technician's
// city-center reference point until the AI routing service supplies a real route distance.
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function calculatePrice({ cityId, vehicleType, lat, lng }) {
  const pricing = await prisma.cityPricing.findUnique({
    where: { cityId_vehicleType: { cityId, vehicleType } },
  });

  if (!pricing) {
    throw new AppError('No pricing configured for this city/vehicle combination', 422);
  }

  const city = await prisma.city.findUnique({ where: { id: cityId } });
  const distanceKm = haversineKm(city.centerLat, city.centerLng, lat, lng);

  const price = Number(pricing.basePrice) + Number(pricing.pricePerKm) * distanceKm;

  return { price: Math.round(price * 100) / 100, currency: pricing.currency, distanceKm };
}

module.exports = { calculatePrice, haversineKm };
