const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const prisma = require('../config/prisma');

const ACCESS_EXPIRY = '15m';
const REFRESH_EXPIRY_DAYS = 30;

function signAccessToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, cityId: user.cityId, languageCode: user.languageCode },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRY }
  );
}

async function issueRefreshToken(userId) {
  const token = uuidv4() + uuidv4();
  const expiresAt = new Date(Date.now() + REFRESH_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

  await prisma.refreshToken.create({
    data: { token, userId, expiresAt },
  });

  return token;
}

async function rotateRefreshToken(oldToken) {
  const existing = await prisma.refreshToken.findUnique({ where: { token: oldToken } });

  if (!existing || existing.revoked || existing.expiresAt < new Date()) {
    return null; // caller must reject the request
  }

  // Revoke the old token (rotation) and issue a new one
  await prisma.refreshToken.update({
    where: { token: oldToken },
    data: { revoked: true },
  });

  const newToken = await issueRefreshToken(existing.userId);
  return { userId: existing.userId, newToken };
}

module.exports = { signAccessToken, issueRefreshToken, rotateRefreshToken };
