import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import {
  computeRefreshExpiryDate,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens';

const BCRYPT_ROUNDS = 12;

export function sanitizeUser(user: {
  id: string;
  email: string;
  fullName: string;
  currency: string;
  monthlyIncomeGoal: unknown;
  createdAt: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    currency: user.currency,
    monthlyIncomeGoal: user.monthlyIncomeGoal !== null && user.monthlyIncomeGoal !== undefined
      ? Number(user.monthlyIncomeGoal)
      : null,
    createdAt: user.createdAt,
  };
}

async function issueTokenPair(userId: string, email: string, existingFamilyId?: string) {
  const familyId = existingFamilyId ?? crypto.randomUUID();
  const accessToken = signAccessToken(userId, email);
  const { token: refreshToken } = signRefreshToken(userId, familyId);
  const tokenHash = hashToken(refreshToken);

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      familyId,
      expiresAt: computeRefreshExpiryDate(),
    },
  });

  return { accessToken, refreshToken };
}

export async function registerUser(input: {
  email: string;
  password: string;
  fullName: string;
  currency: string;
  monthlyIncomeGoal?: number;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      currency: input.currency,
      monthlyIncomeGoal: input.monthlyIncomeGoal !== undefined ? input.monthlyIncomeGoal.toFixed(2) : null,
    },
  });

  const tokens = await issueTokenPair(user.id, user.email);
  return { user: sanitizeUser(user), ...tokens };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const tokens = await issueTokenPair(user.id, user.email);
  return { user: sanitizeUser(user), ...tokens };
}

export async function rotateRefreshToken(rawRefreshToken: string) {
  try {
    verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token.', 401, 'REFRESH_TOKEN_INVALID');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!storedToken) {
    throw new AppError('Refresh token not recognized.', 401, 'REFRESH_TOKEN_INVALID');
  }

  // Reuse detection: if a previously rotated/revoked token is replayed, revoke entire family
  if (storedToken.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { familyId: storedToken.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new AppError('Refresh token reuse detected. Please log in again.', 401, 'REFRESH_TOKEN_REUSE');
  }

  if (storedToken.expiresAt < new Date()) {
    throw new AppError('Refresh token has expired. Please log in again.', 401, 'REFRESH_TOKEN_EXPIRED');
  }

  const accessToken = signAccessToken(storedToken.user.id, storedToken.user.email);
  const { token: newRefreshToken } = signRefreshToken(storedToken.user.id, storedToken.familyId);
  const newTokenHash = hashToken(newRefreshToken);

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: {
        revokedAt: new Date(),
        replacedByTokenHash: newTokenHash,
      },
    }),
    prisma.refreshToken.create({
      data: {
        userId: storedToken.user.id,
        tokenHash: newTokenHash,
        familyId: storedToken.familyId,
        expiresAt: computeRefreshExpiryDate(),
      },
    }),
  ]);

  return {
    user: sanitizeUser(storedToken.user),
    accessToken,
    refreshToken: newRefreshToken,
  };
}

export async function logoutUser(userId: string, rawRefreshToken?: string) {
  if (rawRefreshToken) {
    const tokenHash = hashToken(rawRefreshToken);
    const existing = await prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (existing && existing.userId === userId) {
      await prisma.refreshToken.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  } else {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}

export async function getUserProfile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }
  return sanitizeUser(user);
}

export async function updateUserProfile(
  userId: string,
  input: { fullName?: string; currency?: string; monthlyIncomeGoal?: number | null },
) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.monthlyIncomeGoal !== undefined
        ? {
            monthlyIncomeGoal:
              input.monthlyIncomeGoal === null ? null : input.monthlyIncomeGoal.toFixed(2),
          }
        : {}),
    },
  });
  return sanitizeUser(updated);
}

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError('Current password is incorrect.', 400, 'INVALID_CURRENT_PASSWORD');
  }

  const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

export async function initiatePasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  // Always return uniform response to prevent user enumeration
  if (!user) {
    return {
      message: 'If an account with that email exists, password reset instructions have been prepared.',
    };
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: expiresAt,
    },
  });

  return {
    message: 'If an account with that email exists, password reset instructions have been prepared.',
    // Returned in non-production environments so local developers can test end-to-end without an SMTP service
    ...(process.env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
  };
}

export async function completePasswordReset(rawToken: string, newPassword: string) {
  const tokenHash = hashToken(rawToken);
  const user = await prisma.user.findFirst({
    where: {
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { gt: new Date() },
    },
  });

  if (!user) {
    throw new AppError('Reset token is invalid or has expired.', 400, 'INVALID_RESET_TOKEN');
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}
