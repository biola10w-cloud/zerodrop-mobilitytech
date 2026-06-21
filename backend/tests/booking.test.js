jest.mock('../src/config/prisma', () => require('./__mocks__/prismaMock'));
jest.mock('../src/services/notificationService', () => ({
  sendEmail: jest.fn(),
  sendPush: jest.fn(),
}));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { app } = require('../src/server');
const prisma = require('../src/config/prisma');

function tokenFor(user) {
  return jwt.sign(user, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
}

const customerToken = tokenFor({ id: 'customer-1', role: 'CUSTOMER', cityId: 'city-1', languageCode: 'en' });
const technicianToken = tokenFor({ id: 'tech-user-1', role: 'TECHNICIAN', cityId: 'city-1', languageCode: 'en' });
const CITY_UUID = '11111111-1111-1111-1111-111111111111';

describe('POST /api/bookings', () => {
  beforeEach(() => jest.clearAllMocks());

  it('rejects a CUSTOMER booking with an invalid vehicle type', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cityId: '11111111-1111-1111-1111-111111111111',
        vehicleType: 'SPACESHIP',
        scheduledAt: new Date().toISOString(),
        locationLat: 6.45,
        locationLng: 3.39,
        address: '1 Main St',
      });
    expect(res.status).toBe(422);
  });

  it('blocks a TECHNICIAN from creating a booking (customer-only action)', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${technicianToken}`)
      .send({
        cityId: '11111111-1111-1111-1111-111111111111',
        vehicleType: 'SEDAN',
        scheduledAt: new Date().toISOString(),
        locationLat: 6.45,
        locationLng: 3.39,
        address: '1 Main St',
      });
    expect(res.status).toBe(403);
  });

  it('creates a booking, prices it, and auto-assigns an available technician', async () => {
    prisma.cityPricing.findUnique.mockResolvedValue({ basePrice: 10, pricePerKm: 1, currency: 'USD' });
    prisma.city.findUnique.mockResolvedValue({ centerLat: 6.45, centerLng: 3.39 });
    prisma.booking.create.mockResolvedValue({
      id: 'booking-1',
      customerId: 'customer-1',
      cityId: 'city-1',
      vehicleType: 'SEDAN',
      locationLat: 6.46,
      locationLng: 3.4,
      address: '1 Main St',
      price: 11,
      currency: 'USD',
      status: 'PENDING',
    });
    prisma.technicianProfile.findMany.mockResolvedValue([
      {
        id: 'tech-profile-1',
        cityId: 'city-1',
        isAvailable: true,
        currentLat: 6.451,
        currentLng: 3.391,
        performanceScore: 4.5,
        user: { id: 'tech-user-1', email: 'tech@zerodrop.app', fullName: 'Tech One' },
      },
    ]);
    prisma.booking.update.mockResolvedValue({
      id: 'booking-1',
      status: 'ASSIGNED',
      technicianId: 'tech-profile-1',
      technician: { user: { email: 'tech@zerodrop.app', fullName: 'Tech One' } },
    });

    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cityId: CITY_UUID,
        vehicleType: 'SEDAN',
        scheduledAt: new Date().toISOString(),
        locationLat: 6.46,
        locationLng: 3.4,
        address: '1 Main St',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('ASSIGNED');
    expect(prisma.booking.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ technicianId: 'tech-profile-1', status: 'ASSIGNED' }) })
    );
  });

  it('still succeeds (PENDING, unassigned) when no technician is available', async () => {
    prisma.cityPricing.findUnique.mockResolvedValue({ basePrice: 10, pricePerKm: 1, currency: 'USD' });
    prisma.city.findUnique.mockResolvedValue({ centerLat: 6.45, centerLng: 3.39 });
    prisma.booking.create.mockResolvedValue({
      id: 'booking-2',
      status: 'PENDING',
      price: 10,
      currency: 'USD',
    });
    prisma.technicianProfile.findMany.mockResolvedValue([]); // nobody available

    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cityId: CITY_UUID,
        vehicleType: 'SEDAN',
        scheduledAt: new Date().toISOString(),
        locationLat: 6.45,
        locationLng: 3.39,
        address: '1 Main St',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('PENDING');
    expect(prisma.booking.update).not.toHaveBeenCalled();
  });
});

describe('PATCH /api/bookings/:id/status', () => {
  beforeEach(() => jest.clearAllMocks());

  it('blocks a CUSTOMER from advancing booking status', async () => {
    const res = await request(app)
      .patch('/api/bookings/booking-1/status')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: 'EN_ROUTE' });
    expect(res.status).toBe(403);
  });

  it('returns 404 for a booking that does not exist', async () => {
    prisma.booking.findUnique.mockResolvedValue(null);
    const res = await request(app)
      .patch('/api/bookings/does-not-exist/status')
      .set('Authorization', `Bearer ${technicianToken}`)
      .send({ status: 'EN_ROUTE' });
    expect(res.status).toBe(404);
  });

  it('records an earning when a technician marks a booking COMPLETED', async () => {
    prisma.booking.findUnique.mockResolvedValue({ id: 'booking-1', technicianId: 'tech-profile-1', price: 25 });
    prisma.booking.update.mockResolvedValue({ id: 'booking-1', status: 'COMPLETED' });
    prisma.technicianProfile.update.mockResolvedValue({});
    prisma.earning.create.mockResolvedValue({});

    const res = await request(app)
      .patch('/api/bookings/booking-1/status')
      .set('Authorization', `Bearer ${technicianToken}`)
      .send({ status: 'COMPLETED' });

    expect(res.status).toBe(200);
    expect(prisma.earning.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ bookingId: 'booking-1', amount: 25 }) })
    );
  });
});

describe('POST /api/bookings/:id/review', () => {
  beforeEach(() => jest.clearAllMocks());

  it('rejects a review for a booking that is not yet COMPLETED', async () => {
    prisma.booking.findUnique.mockResolvedValue({ id: 'booking-1', customerId: 'customer-1', status: 'IN_PROGRESS' });

    const res = await request(app)
      .post('/api/bookings/booking-1/review')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5 });

    expect(res.status).toBe(422);
  });

  it('rejects a review from someone other than the booking owner', async () => {
    prisma.booking.findUnique.mockResolvedValue({ id: 'booking-1', customerId: 'someone-else', status: 'COMPLETED' });

    const res = await request(app)
      .post('/api/bookings/booking-1/review')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5 });

    expect(res.status).toBe(403);
  });

  it('accepts a valid review and nudges the technician performance score', async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: 'booking-1',
      customerId: 'customer-1',
      status: 'COMPLETED',
      technicianId: 'tech-profile-1',
    });
    prisma.review.create.mockResolvedValue({ id: 'review-1', rating: 5 });
    prisma.technicianProfile.findUnique.mockResolvedValue({ id: 'tech-profile-1', performanceScore: 4.0 });
    prisma.technicianProfile.update.mockResolvedValue({});

    const res = await request(app)
      .post('/api/bookings/booking-1/review')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5 });

    expect(res.status).toBe(201);
    expect(prisma.technicianProfile.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'tech-profile-1' } })
    );
  });
});
