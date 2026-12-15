import type { Request } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from './db.js';
import type { AuthenticatedPrincipal } from './middleware/auth.js';

interface AuditEvent {
  action: string;
  resourceType: string;
  resourceId?: string;
  oldValue?: Prisma.InputJsonValue;
  newValue?: Prisma.InputJsonValue;
}

export async function writeAudit(request: Request, event: AuditEvent): Promise<void> {
  const principal = request.principal as AuthenticatedPrincipal | undefined;
  await prisma.auditLog.create({
    data: {
      userId: principal?.id,
      userName: principal?.name || 'Unauthenticated',
      userRole: principal?.role || 'anonymous',
      action: event.action,
      resourceType: event.resourceType,
      resourceId: event.resourceId,
      oldValue: event.oldValue,
      newValue: event.newValue,
      ipAddress: request.ip,
      userAgent: request.get('user-agent'),
    },
  });
}
