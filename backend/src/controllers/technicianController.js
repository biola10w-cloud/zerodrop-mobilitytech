const { z } = require('zod');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

// --- Technician toggles their own availability ---
async function setAvailability(req, res, next) {
  try {
    const { isAvailable } = z.object({ isAvailable: z.boolean() }).parse(req.body);

    const profile = await prisma.technicianProfile.update({
      where: { userId: req.user.id },
      data: { isAvailable },
    });

    res.json({ success: true, data: profile });
  } catch (err) {
    if (err.name === 'ZodError') return next(new AppError('Validation failed', 422, err.errors));
    next(err);
  }
}

// --- Technician's live GPS ping (also broadcast via socket for in-app map tracking) ---
async function updateLocation(req, res, next) {
  try {
    const { lat, lng } = z.object({ lat: z.number(), lng: z.number() }).parse(req.body);

    const profile = await prisma.technicianProfile.update({
      where: { userId: req.user.id },
      data: { currentLat: lat, currentLng: lng },
    });

    res.json({ success: true, data: profile });
  } catch (err) {
    if (err.name === 'ZodError') return next(new AppError('Validation failed', 422, err.errors));
    next(err);
  }
}

// --- Technician's own earnings summary ---
async function getEarnings(req, res, next) {
  try {
    const profile = await prisma.technicianProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return next(new AppError('Technician profile not found', 404));

    const earnings = await prisma.earning.findMany({
      where: { technicianId: profile.id },
      include: { booking: true },
      orderBy: { createdAt: 'desc' },
    });

    const total = earnings.reduce((sum, e) => sum + Number(e.amount), 0);
    const pending = earnings.filter((e) => e.payoutStatus === 'PENDING').reduce((sum, e) => sum + Number(e.amount), 0);

    res.json({ success: true, data: { total, pending, jobsCompleted: profile.totalJobsDone, history: earnings } });
  } catch (err) {
    next(err);
  }
}

// --- Admin: list/filter technicians by city ---
async function listTechnicians(req, res, next) {
  try {
    const { cityId } = req.query;
    const technicians = await prisma.technicianProfile.findMany({
      where: cityId ? { cityId } : {},
      include: { user: true, city: true },
    });
    res.json({ success: true, data: technicians });
  } catch (err) {
    next(err);
  }
}

module.exports = { setAvailability, updateLocation, getEarnings, listTechnicians };
