const bcrypt = require('bcryptjs');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { signAccessToken, issueRefreshToken, rotateRefreshToken } = require('../utils/tokenService');

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  role: z.enum(['CUSTOMER', 'TECHNICIAN']).default('CUSTOMER'),
  cityId: z.string().uuid().optional(),
  languageCode: z.string().default('en'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return next(new AppError(req.t('auth.emailInUse'), 409));
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        fullName: data.fullName,
        role: data.role,
        cityId: data.cityId,
        languageCode: data.languageCode,
      },
    });

    if (data.role === 'TECHNICIAN' && data.cityId) {
      await prisma.technicianProfile.create({
        data: { userId: user.id, cityId: data.cityId },
      });
    }

    const accessToken = signAccessToken(user);
    const refreshToken = await issueRefreshToken(user.id);

    res.status(201).json({
      success: true,
      message: req.t('auth.registerSuccess'),
      data: { user: sanitizeUser(user), accessToken, refreshToken },
    });
  } catch (err) {
    if (err.name === 'ZodError') return next(new AppError('Validation failed', 422, err.errors));
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });

    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
      return next(new AppError(req.t('auth.invalidCredentials'), 401));
    }

    const accessToken = signAccessToken(user);
    const refreshToken = await issueRefreshToken(user.id);

    res.json({
      success: true,
      message: req.t('auth.loginSuccess'),
      data: { user: sanitizeUser(user), accessToken, refreshToken },
    });
  } catch (err) {
    if (err.name === 'ZodError') return next(new AppError('Validation failed', 422, err.errors));
    next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return next(new AppError('Refresh token required', 400));

    const result = await rotateRefreshToken(refreshToken);
    if (!result) return next(new AppError('Invalid or expired refresh token', 401));

    const user = await prisma.user.findUnique({ where: { id: result.userId } });
    const accessToken = signAccessToken(user);

    res.json({ success: true, data: { accessToken, refreshToken: result.newToken } });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await prisma.refreshToken.updateMany({
        where: { token: refreshToken },
        data: { revoked: true },
      });
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

module.exports = { register, login, refresh, logout };
