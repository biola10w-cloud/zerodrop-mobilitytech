const { z } = require('zod');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { calculatePrice } = require('../services/pricingService');
const { assignTechnician } = require('../services/assignmentService');
const { sendEmail, sendPush } = require('../services/notificationService');
const { uploadToS3 } = require('../services/s3Service');

const createBookingSchema = z.object({
  cityId: z.string().uuid(),
  vehicleType: z.enum(['SEDAN', 'SUV', 'TRUCK', 'MOTORCYCLE', 'VAN']),
  scheduledAt: z.string().datetime(),
  locationLat: z.number(),
  locationLng: z.number(),
  address: z.string().min(3),
});

// --- Create booking + auto-assign nearest qualified technician ---
async function createBooking(req, res, next) {
  try {
    const data = createBookingSchema.parse(req.body);

    const { price, currency } = await calculatePrice({
      cityId: data.cityId,
      vehicleType: data.vehicleType,
      lat: data.locationLat,
      lng: data.locationLng,
    });

    const booking = await prisma.booking.create({
      data: {
        customerId: req.user.id,
        cityId: data.cityId,
        vehicleType: data.vehicleType,
        scheduledAt: new Date(data.scheduledAt),
        locationLat: data.locationLat,
        locationLng: data.locationLng,
        address: data.address,
        price,
        currency,
      },
    });

    // Best-effort auto-assignment; booking still succeeds if no technician is free yet
    const technician = await assignTechnician(booking);
    let updated = booking;

    if (technician) {
      updated = await prisma.booking.update({
        where: { id: booking.id },
        data: { technicianId: technician.id, status: 'ASSIGNED' },
        include: { technician: { include: { user: true } } },
      });

      sendPush(null, 'New job assigned', `Pickup at ${data.address}`, { bookingId: booking.id });
      sendEmail(technician.user.email, 'New ZeroDrop job assigned', `You've been assigned a job at ${data.address}.`);
    }

    res.status(201).json({ success: true, message: req.t('booking.created'), data: updated });
  } catch (err) {
    if (err.name === 'ZodError') return next(new AppError('Validation failed', 422, err.errors));
    next(err);
  }
}

// --- List bookings scoped to the requester's role ---
async function listBookings(req, res, next) {
  try {
    const where =
      req.user.role === 'CUSTOMER'
        ? { customerId: req.user.id }
        : req.user.role === 'TECHNICIAN'
        ? { technician: { userId: req.user.id } }
        : {}; // ADMIN sees all

    const bookings = await prisma.booking.findMany({
      where,
      include: { city: true, technician: { include: { user: true } }, customer: true, payment: true },
      orderBy: { scheduledAt: 'desc' },
    });

    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
}

async function getBooking(req, res, next) {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
      include: { city: true, technician: { include: { user: true } }, customer: true, payment: true, review: true },
    });
    if (!booking) return next(new AppError(req.t('booking.notFound'), 404));
    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
}

const statusSchema = z.object({
  status: z.enum(['EN_ROUTE', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'DISPUTED']),
});

// --- Technician/admin updates job status as work progresses ---
async function updateStatus(req, res, next) {
  try {
    const { status } = statusSchema.parse(req.body);
    const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
    if (!booking) return next(new AppError(req.t('booking.notFound'), 404));

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data: { status },
    });

    if (status === 'COMPLETED' && booking.technicianId) {
      await prisma.technicianProfile.update({
        where: { id: booking.technicianId },
        data: { totalJobsDone: { increment: 1 } },
      });
      await prisma.earning.create({
        data: { technicianId: booking.technicianId, bookingId: booking.id, amount: booking.price },
      });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    if (err.name === 'ZodError') return next(new AppError('Validation failed', 422, err.errors));
    next(err);
  }
}

async function cancelBooking(req, res, next) {
  try {
    const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
    if (!booking) return next(new AppError(req.t('booking.notFound'), 404));

    const isOwner = booking.customerId === req.user.id;
    if (!isOwner && req.user.role !== 'ADMIN') {
      return next(new AppError('Insufficient permissions', 403));
    }

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data: { status: 'CANCELLED' },
    });

    res.json({ success: true, message: req.t('booking.cancelled'), data: updated });
  } catch (err) {
    next(err);
  }
}

// --- Photo upload (before/after) ---
async function uploadPhoto(req, res, next) {
  try {
    const { type } = req.params; // 'before' | 'after'
    if (!['before', 'after'].includes(type)) {
      return next(new AppError('type must be "before" or "after"', 400));
    }
    if (!req.file) return next(new AppError('No file uploaded', 400));

    const url = await uploadToS3(req.file.buffer, req.file.mimetype, 'bookings');

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data: type === 'before' ? { beforePhotoUrl: url } : { afterPhotoUrl: url },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional(),
});

// --- Customer leaves a review after completion, nudging the technician's score ---
async function leaveReview(req, res, next) {
  try {
    const data = reviewSchema.parse(req.body);
    const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });

    if (!booking) return next(new AppError(req.t('booking.notFound'), 404));
    if (booking.customerId !== req.user.id) return next(new AppError('Insufficient permissions', 403));
    if (booking.status !== 'COMPLETED') return next(new AppError('Booking must be completed before review', 422));

    const review = await prisma.review.create({
      data: { bookingId: booking.id, customerId: req.user.id, rating: data.rating, comment: data.comment },
    });

    if (booking.technicianId) {
      const tech = await prisma.technicianProfile.findUnique({ where: { id: booking.technicianId } });
      // Simple running average toward the new rating
      const newScore = tech.performanceScore * 0.8 + data.rating * 0.2;
      await prisma.technicianProfile.update({
        where: { id: booking.technicianId },
        data: { performanceScore: Math.round(newScore * 100) / 100 },
      });
    }

    res.status(201).json({ success: true, data: review });
  } catch (err) {
    if (err.name === 'ZodError') return next(new AppError('Validation failed', 422, err.errors));
    next(err);
  }
}

module.exports = {
  createBooking,
  listBookings,
  getBooking,
  updateStatus,
  cancelBooking,
  uploadPhoto,
  leaveReview,
};
