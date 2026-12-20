import { randomBytes, createHash } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { writeAudit } from '../audit.js';
import { prisma } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { requireAuth, signAccessToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { isPasswordResetEmailConfigured, sendPasswordResetEmail } from '../passwordResetEmail.js';
import { invalidatePasswordResetTokens } from '../passwordResetTokens.js';

const router = Router();
const refreshCookie = 'anc_refresh';
const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const strongPassword = z.string()
  .min(12, 'Password must be at least 12 characters.')
  .max(128, 'Password must not exceed 128 characters.')
  .regex(/[a-z]/, 'Password must include a lowercase letter.')
  .regex(/[A-Z]/, 'Password must include an uppercase letter.')
  .regex(/[0-9]/, 'Password must include a number.')
  .regex(/[^A-Za-z0-9]/, 'Password must include a symbol.');

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().email().max(254),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1).max(128),
  newPassword: strongPassword,
});

const changePasswordSchema = z.object({
  currentPassword: z.string().max(128).optional(),
  newPassword: strongPassword,
});

const profileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  email: z.string().email().max(254).optional(),
  licenseNumber: z.string().trim().max(80).nullable().optional(),
  ptrNumber: z.string().trim().max(80).nullable().optional(),
  avatar: z.string().max(1_500_000).nullable().optional(),
  currentPassword: z.string().max(128).optional(),
  newPassword: strongPassword.optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one field must be provided.');

function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function hashPasswordResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function cookieOptions() {
  const secure = process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/api/auth',
    maxAge: sessionLifetimeMs,
  };
}

function publicUser(user: {
  id: string;
  email: string;
  name: string;
  role: string;
  facilityId: string | null;
  licenseNumber: string | null;
  ptrNumber: string | null;
  avatar: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
  patientProfile?: { id: string } | null;
  lastLoginAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    facilityId: user.facilityId,
    licenseNumber: user.licenseNumber,
    ptrNumber: user.ptrNumber,
    avatar: user.avatar,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    patientId: user.patientProfile?.id ?? null,
    lastLoginAt: user.lastLoginAt ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function refreshTokenValue(request: Request): string | undefined {
  const token: unknown = request.cookies?.[refreshCookie];
  return typeof token === 'string' ? token : undefined;
}

function clearRefreshCookie(response: Response): void {
  const { maxAge: _maxAge, ...options } = cookieOptions();
  response.clearCookie(refreshCookie, options);
}

router.post('/login', validateBody(loginSchema), asyncHandler(async (request, response) => {
  const { email, password } = request.body as z.infer<typeof loginSchema>;
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { patientProfile: { select: { id: true } } },
  });

  if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Email or password is incorrect.', 'invalid_credentials');
  }

  const refreshToken = randomBytes(48).toString('base64url');
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      refreshTokenHash: hashRefreshToken(refreshToken),
      expiresAt: new Date(Date.now() + sessionLifetimeMs),
      lastActivityAt: new Date(),
      userAgent: request.get('user-agent'),
      ipAddress: request.ip,
    },
  });
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  request.principal = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as import('../../../shared/permissions.js').UserRole,
    facilityId: user.facilityId,
    patientId: user.patientProfile?.id ?? null,
    sessionId: session.id,
  };
  await writeAudit(request, { action: 'login', resourceType: 'session', resourceId: session.id });
  response.cookie(refreshCookie, refreshToken, cookieOptions());
  response.json({
    accessToken: signAccessToken(request.principal),
    user: publicUser(user),
  });
}));

router.post('/forgot-password', validateBody(forgotPasswordSchema), asyncHandler(async (request, response) => {
  if (!isPasswordResetEmailConfigured()) {
    throw new HttpError(503, 'Password reset is not configured. Contact your system administrator.', 'email_delivery_unavailable');
  }

  const { email } = request.body as z.infer<typeof forgotPasswordSchema>;
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (user?.isActive) {
    const token = randomBytes(32).toString('base64url');
    const tokenHash = hashPasswordResetToken(token);
    await prisma.$transaction(async (transaction) => {
      await transaction.passwordResetToken.deleteMany({ where: { userId: user.id } });
      await transaction.passwordResetToken.create({
        data: {
          tokenHash,
          userId: user.id,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });
    });

    try {
      await sendPasswordResetEmail(user.email, user.name, token);
    } catch (error) {
      try {
        await prisma.passwordResetToken.deleteMany({ where: { tokenHash } });
      } catch (cleanupError) {
        console.error('Unable to remove an undelivered password reset token.', cleanupError);
      }
      console.error('Unable to send a password reset email.', error);
    }
  }

  response.status(202).json({
    message: 'If an active account uses that email, password reset instructions will be sent.',
  });
}));

router.post('/reset-password', validateBody(resetPasswordSchema), asyncHandler(async (request, response) => {
  const { token, newPassword } = request.body as z.infer<typeof resetPasswordSchema>;
  const tokenHash = hashPasswordResetToken(token);
  const reset = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!reset || reset.expiresAt <= new Date() || !reset.user.isActive) {
    throw new HttpError(400, 'This password reset link is invalid or has expired.', 'invalid_reset_token');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const now = new Date();
  await prisma.$transaction(async (transaction) => {
    const currentReset = await transaction.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    if (!currentReset || currentReset.expiresAt <= now || !currentReset.user.isActive) {
      throw new HttpError(400, 'This password reset link is invalid or has expired.', 'invalid_reset_token');
    }

    const consumed = await transaction.passwordResetToken.deleteMany({
      where: { id: currentReset.id, tokenHash, expiresAt: { gt: now } },
    });
    if (consumed.count !== 1) {
      throw new HttpError(400, 'This password reset link is invalid or has expired.', 'invalid_reset_token');
    }

    await transaction.user.update({
      where: { id: currentReset.userId },
      data: { passwordHash, mustChangePassword: false },
    });
    await transaction.passwordResetToken.deleteMany({ where: { userId: currentReset.userId } });
    await transaction.session.updateMany({
      where: { userId: currentReset.userId, revokedAt: null },
      data: { revokedAt: now },
    });
  });

  response.json({ message: 'Your password has been reset. You can now sign in with your new password.' });
}));

router.post('/refresh', asyncHandler(async (request, response) => {
  const oldToken = refreshTokenValue(request);
  if (!oldToken) throw new HttpError(401, 'Your session has expired. Sign in again.', 'session_expired');

  const current = await prisma.session.findUnique({
    where: { refreshTokenHash: hashRefreshToken(oldToken) },
    include: { user: { include: { patientProfile: { select: { id: true } } } } },
  });
  if (!current || current.revokedAt || current.expiresAt <= new Date() || !current.user.isActive) {
    clearRefreshCookie(response);
    throw new HttpError(401, 'Your session has expired. Sign in again.', 'session_expired');
  }
  if (current.lastActivityAt.getTime() < Date.now() - 15 * 60 * 1000) {
    await prisma.session.update({ where: { id: current.id }, data: { revokedAt: new Date() } });
    clearRefreshCookie(response);
    throw new HttpError(401, 'Your session expired after 15 minutes of inactivity.', 'session_idle');
  }

  const nextToken = randomBytes(48).toString('base64url');
  await prisma.session.update({
    where: { id: current.id },
    data: {
      refreshTokenHash: hashRefreshToken(nextToken),
      expiresAt: new Date(Date.now() + sessionLifetimeMs),
      lastActivityAt: new Date(),
    },
  });
  const principal = {
    id: current.user.id,
    name: current.user.name,
    email: current.user.email,
    role: current.user.role as import('../../../shared/permissions.js').UserRole,
    facilityId: current.user.facilityId,
    patientId: current.user.patientProfile?.id ?? null,
    sessionId: current.id,
  };
  response.cookie(refreshCookie, nextToken, cookieOptions());
  response.json({
    accessToken: signAccessToken(principal),
    user: publicUser(current.user),
  });
}));

router.post('/logout', asyncHandler(async (request, response) => {
  const token = refreshTokenValue(request);
  if (token) {
    const session = await prisma.session.findUnique({
      where: { refreshTokenHash: hashRefreshToken(token) },
      include: { user: true },
    });
    if (session && !session.revokedAt) {
      await prisma.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
      request.principal = {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: session.user.role as import('../../../shared/permissions.js').UserRole,
        facilityId: session.user.facilityId,
        patientId: null,
        sessionId: session.id,
      };
      await writeAudit(request, { action: 'logout', resourceType: 'session', resourceId: session.id });
    }
  }
  clearRefreshCookie(response);
  response.status(204).end();
}));

router.get('/me', requireAuth, asyncHandler(async (request, response) => {
  const user = await prisma.user.findUnique({
    where: { id: request.principal!.id },
    include: { patientProfile: { select: { id: true } } },
  });
  if (!user) throw new HttpError(401, 'Your account is no longer available.', 'session_expired');
  response.json({ user: publicUser(user) });
}));

router.post('/change-password', requireAuth, validateBody(changePasswordSchema), asyncHandler(async (request, response) => {
  const { currentPassword, newPassword } = request.body as z.infer<typeof changePasswordSchema>;
  const user = await prisma.user.findUnique({ where: { id: request.principal!.id } });
  if (!user) throw new HttpError(401, 'Your account is no longer available.', 'session_expired');
  if (!user.mustChangePassword && (!currentPassword || !(await bcrypt.compare(currentPassword, user.passwordHash)))) {
    throw new HttpError(400, 'Current password is incorrect.', 'invalid_current_password');
  }
  if (currentPassword && !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'Current password is incorrect.', 'invalid_current_password');
  }
  if (currentPassword === newPassword) {
    throw new HttpError(400, 'Choose a new password different from your current password.', 'password_unchanged');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 12), mustChangePassword: false },
  });
  await invalidatePasswordResetTokens(user.id);
  await prisma.session.updateMany({
    where: { userId: user.id, id: { not: request.principal!.sessionId }, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await writeAudit(request, {
    action: 'change_password',
    resourceType: 'user',
    resourceId: user.id,
  });
  const updatedUser = await prisma.user.findUnique({
    where: { id: user.id },
    include: { patientProfile: { select: { id: true } } },
  });
  if (!updatedUser) throw new HttpError(500, 'The password was changed but the account could not be reloaded.', 'account_reload_failed');
  response.json({ success: true, user: publicUser(updatedUser) });
}));

router.patch('/profile', requireAuth, validateBody(profileSchema), asyncHandler(async (request, response) => {
  const body = request.body as z.infer<typeof profileSchema>;
  const currentUser = await prisma.user.findUnique({ where: { id: request.principal!.id } });
  if (!currentUser) throw new HttpError(401, 'Your account is no longer available.', 'session_expired');
  if (body.newPassword && (!body.currentPassword || !(await bcrypt.compare(body.currentPassword, currentUser.passwordHash)))) {
    throw new HttpError(400, 'Current password is incorrect.', 'invalid_current_password');
  }
  if (body.newPassword && body.currentPassword === body.newPassword) {
    throw new HttpError(400, 'Choose a new password different from your current password.', 'password_unchanged');
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id: currentUser.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.email !== undefined ? { email: body.email.toLowerCase() } : {}),
        ...(body.licenseNumber !== undefined ? { licenseNumber: body.licenseNumber } : {}),
        ...(body.ptrNumber !== undefined ? { ptrNumber: body.ptrNumber } : {}),
        ...(body.avatar !== undefined ? { avatar: body.avatar } : {}),
        ...(body.newPassword ? {
          passwordHash: await bcrypt.hash(body.newPassword, 12),
          mustChangePassword: false,
        } : {}),
      },
      include: { patientProfile: { select: { id: true } } },
    });
    if (body.newPassword || body.email !== undefined) {
      await invalidatePasswordResetTokens(currentUser.id);
    }
    if (body.newPassword) {
      await prisma.session.updateMany({
        where: { userId: currentUser.id, id: { not: request.principal!.sessionId }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await writeAudit(request, {
      action: body.newPassword ? 'update_profile_and_password' : 'update_profile',
      resourceType: 'user',
      resourceId: currentUser.id,
      oldValue: { name: currentUser.name, email: currentUser.email },
      newValue: { name: updatedUser.name, email: updatedUser.email },
    });
    response.json({ user: publicUser(updatedUser) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'This email address is already in use.', 'email_exists');
    }
    throw error;
  }
}));

export default router;
