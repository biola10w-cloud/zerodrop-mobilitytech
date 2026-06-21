const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

async function listCities(req, res, next) {
  try {
    const cities = await prisma.city.findMany({
      where: { isActive: true },
      include: { pricingPlans: true },
    });
    res.json({ success: true, data: cities });
  } catch (err) {
    next(err);
  }
}

async function createCity(req, res, next) {
  // Admin-only — enforced via authorize('ADMIN') middleware on the route
  try {
    const { name, countryCode, timezone, currency, centerLat, centerLng } = req.body;
    const city = await prisma.city.create({
      data: { name, countryCode, timezone, currency, centerLat, centerLng },
    });
    res.status(201).json({ success: true, data: city });
  } catch (err) {
    next(err);
  }
}

async function setCityPricing(req, res, next) {
  try {
    const { cityId } = req.params;
    const { vehicleType, basePrice, pricePerKm, currency } = req.body;

    const pricing = await prisma.cityPricing.upsert({
      where: { cityId_vehicleType: { cityId, vehicleType } },
      update: { basePrice, pricePerKm, currency },
      create: { cityId, vehicleType, basePrice, pricePerKm, currency },
    });

    res.json({ success: true, data: pricing });
  } catch (err) {
    next(err);
  }
}

module.exports = { listCities, createCity, setCityPricing };
