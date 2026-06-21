jest.mock('../src/config/prisma', () => require('./__mocks__/prismaMock'));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { app } = require('../src/server');
const prisma = require('../src/config/prisma');

function signToken(payload, secret = process.env.JWT_ACCESS_SECRET, options = { expiresIn: '15m' }) {
  return jwt.sign(payload, secret, options);
}

describe('Auth middleware', () => {
  it('rejects requests with no Authorization header with 401', async () => {
    const res = await request(app).get('/api/bookings');
    expect(res.status).toBe(401);
  });

  it('rejects a malformed Authorization header with 401', async () => {
    const res = await request(app).get('/api/bookings').set('Authorization', 'NotBearer abc');
    expect(res.status).toBe(401);
  });

  it('rejects a token signed with the wrong secret with 401', async () => {
    const token = signToken({ id: 'user-1', role: 'CUSTOMER' }, 'wrong-secret');
    const res = await request(app).get('/api/bookings').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('rejects an expired token with 401', async () => {
    const token = signToken({ id: 'user-1', role: 'CUSTOMER' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '-1s' });
    const res = await request(app).get('/api/bookings').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('accepts a valid token and proceeds to the route', async () => {
    prisma.booking.findMany.mockResolvedValue([]);
    const token = signToken({ id: 'user-1', role: 'CUSTOMER', cityId: null, languageCode: 'en' });
    const res = await request(app).get('/api/bookings').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});

describe('Role-based access control', () => {
  it('blocks a CUSTOMER from admin analytics with 403', async () => {
    const token = signToken({ id: 'user-1', role: 'CUSTOMER', cityId: null, languageCode: 'en' });
    const res = await request(app).get('/api/admin/analytics').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('blocks a TECHNICIAN from admin analytics with 403', async () => {
    const token = signToken({ id: 'tech-1', role: 'TECHNICIAN', cityId: 'city-1', languageCode: 'en' });
    const res = await request(app).get('/api/admin/analytics').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('allows an ADMIN through to admin analytics', async () => {
    prisma.booking.count.mockResolvedValue(0);
    prisma.booking.groupBy.mockResolvedValue([]);
    prisma.payment.findMany.mockResolvedValue([]);
    prisma.technicianProfile.count.mockResolvedValue(0);
    prisma.review.aggregate.mockResolvedValue({ _avg: { rating: null } });

    const token = signToken({ id: 'admin-1', role: 'ADMIN', cityId: null, languageCode: 'en' });
    const res = await request(app).get('/api/admin/analytics').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('blocks a CUSTOMER from creating a city with 403', async () => {
    const token = signToken({ id: 'user-1', role: 'CUSTOMER', cityId: null, languageCode: 'en' });
    const res = await request(app)
      .post('/api/cities')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Lagos', countryCode: 'NG', timezone: 'Africa/Lagos', currency: 'NGN', centerLat: 6.5, centerLng: 3.3 });
    expect(res.status).toBe(403);
  });

  it('allows public, unauthenticated access to GET /api/cities', async () => {
    prisma.city.findMany.mockResolvedValue([]);
    const res = await request(app).get('/api/cities');
    expect(res.status).toBe(200);
  });
});
