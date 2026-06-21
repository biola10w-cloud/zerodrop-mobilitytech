jest.mock('../src/config/prisma', () => require('./__mocks__/prismaMock'));

const request = require('supertest');
const bcrypt = require('bcryptjs');
const prisma = require('../src/config/prisma');
const { app } = require('../src/server');

describe('Auth routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('rejects invalid payloads with 422', async () => {
      const res = await request(app).post('/api/auth/register').send({ email: 'not-an-email', password: '123' });
      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('rejects a duplicate email with 409', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'existing-user', email: 'taken@zerodrop.app' });

      const res = await request(app).post('/api/auth/register').send({
        email: 'taken@zerodrop.app',
        password: 'longenoughpassword',
        fullName: 'Taken User',
      });

      expect(res.status).toBe(409);
    });

    it('creates a customer and returns tokens on success', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'user-1',
        email: 'new@zerodrop.app',
        fullName: 'New User',
        role: 'CUSTOMER',
        cityId: null,
        languageCode: 'en',
        passwordHash: 'irrelevant-in-response',
      });
      prisma.refreshToken.create.mockResolvedValue({});

      const res = await request(app).post('/api/auth/register').send({
        email: 'new@zerodrop.app',
        password: 'longenoughpassword',
        fullName: 'New User',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.accessToken).toEqual(expect.any(String));
      expect(res.body.data.refreshToken).toEqual(expect.any(String));
      expect(res.body.data.user.passwordHash).toBeUndefined(); // never leak the hash
    });

    it('creates a technician profile when role is TECHNICIAN with a cityId', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'tech-1',
        email: 'tech@zerodrop.app',
        fullName: 'Tech User',
        role: 'TECHNICIAN',
        cityId: 'city-1',
        languageCode: 'en',
      });
      prisma.refreshToken.create.mockResolvedValue({});
      prisma.technicianProfile.create.mockResolvedValue({});

      const res = await request(app).post('/api/auth/register').send({
        email: 'tech@zerodrop.app',
        password: 'longenoughpassword',
        fullName: 'Tech User',
        role: 'TECHNICIAN',
        cityId: '11111111-1111-1111-1111-111111111111',
      });

      expect(res.status).toBe(201);
      expect(prisma.technicianProfile.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('POST /api/auth/login', () => {
    it('rejects unknown email with 401', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const res = await request(app).post('/api/auth/login').send({ email: 'nobody@zerodrop.app', password: 'whatever' });
      expect(res.status).toBe(401);
    });

    it('rejects a wrong password with 401', async () => {
      const passwordHash = await bcrypt.hash('correct-password', 12);
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1', email: 'a@zerodrop.app', passwordHash, role: 'CUSTOMER' });

      const res = await request(app).post('/api/auth/login').send({ email: 'a@zerodrop.app', password: 'wrong-password' });
      expect(res.status).toBe(401);
    });

    it('logs in successfully with correct credentials', async () => {
      const passwordHash = await bcrypt.hash('correct-password', 12);
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'a@zerodrop.app',
        passwordHash,
        role: 'CUSTOMER',
        fullName: 'A User',
      });
      prisma.refreshToken.create.mockResolvedValue({});

      const res = await request(app).post('/api/auth/login').send({ email: 'a@zerodrop.app', password: 'correct-password' });
      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toEqual(expect.any(String));
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('rejects a missing refresh token with 400', async () => {
      const res = await request(app).post('/api/auth/refresh').send({});
      expect(res.status).toBe(400);
    });

    it('rejects an unknown/expired refresh token with 401', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue(null);
      const res = await request(app).post('/api/auth/refresh').send({ refreshToken: 'bogus-token' });
      expect(res.status).toBe(401);
    });

    it('rotates a valid refresh token and returns a new access token', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue({
        token: 'old-token',
        userId: 'user-1',
        revoked: false,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60),
      });
      prisma.refreshToken.update.mockResolvedValue({});
      prisma.refreshToken.create.mockResolvedValue({});
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1', role: 'CUSTOMER', cityId: null, languageCode: 'en' });

      const res = await request(app).post('/api/auth/refresh').send({ refreshToken: 'old-token' });
      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toEqual(expect.any(String));
      expect(res.body.data.refreshToken).not.toBe('old-token'); // must rotate, not reuse
    });
  });
});
