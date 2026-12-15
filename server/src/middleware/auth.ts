import type { NextFunction, Request, Response } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { can, type PermissionAction, type PermissionResource, type UserRole } from '../../../shared/permissions.js';
import { prisma } from '../db.js';
import { HttpError } from '../http.js';

export interface AuthenticatedPrincipal {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  facilityId: string | null;
  patientId: string | null;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      principal?: AuthenticatedPrincipal;
    }
  }
}

function accessSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret || secret.length < 32) throw new Error('JWT_ACCESS_SECRET must be set to at least 32 characters.');
  return secret;
}

export async function requireAuth(request: Request, _response: Response, next: NextFunction) {
  try {
    const header = request.header('authorization');
    const token = header?.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) throw new HttpError(401, 'Authentication is required.', 'unauthenticated');

    let payload: JwtPayload;
    try {
      const verified = jwt.verify(token, accessSecret(), {
        issuer: 'anc-track',
        audience: 'anc-track-web',
      });
      if (typeof verified === 'string') throw new Error('Invalid token payload.');
      payload = verified;
    } catch {
      throw new HttpError(401, 'Your session has expired. Sign in again.', 'session_expired');
    }

    const userId = typeof payload.sub === 'string' ? payload.sub : '';
    const sessionId = typeof payload.sid === 'string' ? payload.sid : '';
    if (!userId || !sessionId) throw new HttpError(401, 'Invalid session.', 'invalid_session');

    const session = await prisma.session.findFirst({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: { include: { patientProfile: { select: { id: true } } } },
      },
    });

    if (!session || !session.user.isActive) throw new HttpError(401, 'Your session is no longer active.', 'session_expired');
    const passwordChangeAllowed = [
      '/api/auth/me',
      '/api/auth/change-password',
    ].includes(request.originalUrl.split('?')[0]);
    if (session.user.mustChangePassword && !passwordChangeAllowed) {
      throw new HttpError(403, 'You must change your password before continuing.', 'password_change_required');
    }
    const idleCutoff = Date.now() - 15 * 60 * 1000;
    if (session.lastActivityAt.getTime() < idleCutoff) {
      await prisma.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
      throw new HttpError(401, 'Your session expired after 15 minutes of inactivity.', 'session_idle');
    }

    await prisma.session.update({
      where: { id: session.id },
      data: { lastActivityAt: new Date() },
    });

    request.principal = {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role as UserRole,
      facilityId: session.user.facilityId,
      patientId: session.user.patientProfile?.id ?? null,
      sessionId: session.id,
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function authorize(action: PermissionAction, resource: PermissionResource) {
  return (request: Request, _response: Response, next: NextFunction) => {
    if (!can(request.principal, action, resource)) {
      next(new HttpError(403, 'You do not have permission to perform this action.', 'forbidden'));
      return;
    }
    next();
  };
}

export function signAccessToken(principal: Pick<AuthenticatedPrincipal, 'id' | 'role' | 'sessionId'>): string {
  return jwt.sign({ role: principal.role, sid: principal.sessionId }, accessSecret(), {
    subject: principal.id,
    expiresIn: '15m',
    issuer: 'anc-track',
    audience: 'anc-track-web',
  });
}
