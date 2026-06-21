const prisma = require('../config/prisma');

// --- Revenue + ops snapshot, optionally scoped to one city ---
async function getAnalytics(req, res, next) {
  try {
    const { cityId, from, to } = req.query;

    const where = {
      ...(cityId ? { cityId } : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    };

    const [totalBookings, byStatus, payments, technicianCount, avgRating] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.groupBy({ by: ['status'], where, _count: true }),
      prisma.payment.findMany({ where: { status: 'succeeded', booking: where } }),
      prisma.technicianProfile.count(cityId ? { where: { cityId } } : {}),
      prisma.review.aggregate({ _avg: { rating: true } }),
    ]);

    const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);

    res.json({
      success: true,
      data: {
        totalBookings,
        bookingsByStatus: byStatus.map((s) => ({ status: s.status, count: s._count })),
        totalRevenue,
        activeTechnicians: technicianCount,
        averageRating: avgRating._avg.rating || null,
      },
    });
  } catch (err) {
    next(err);
  }
}

// --- Quality control queue: completed jobs awaiting photo review ---
async function getQualityQueue(req, res, next) {
  try {
    const bookings = await prisma.booking.findMany({
      where: { status: 'COMPLETED', OR: [{ beforePhotoUrl: null }, { afterPhotoUrl: null }] },
      include: { technician: { include: { user: true } }, customer: true },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
}

// --- Disputed bookings needing admin resolution ---
async function getDisputes(req, res, next) {
  try {
    const disputes = await prisma.booking.findMany({
      where: { status: 'DISPUTED' },
      include: { technician: { include: { user: true } }, customer: true, payment: true },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({ success: true, data: disputes });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAnalytics, getQualityQueue, getDisputes };
