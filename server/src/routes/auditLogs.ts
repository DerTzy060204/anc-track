import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { can } from '../../../shared/permissions.js';
import { writeAudit } from '../audit.js';
import { prisma } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

function auditWhere(query: Record<string, unknown>): Prisma.AuditLogWhereInput {
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const timestamp: Prisma.DateTimeFilter = {};
  if (typeof query.dateFrom === 'string' && query.dateFrom) {
    const dateFrom = new Date(query.dateFrom);
    if (Number.isNaN(dateFrom.getTime())) throw new HttpError(400, 'Invalid start date.', 'validation_error');
    timestamp.gte = dateFrom;
  }
  if (typeof query.dateTo === 'string' && query.dateTo) {
    const dateTo = new Date(query.dateTo);
    if (Number.isNaN(dateTo.getTime())) throw new HttpError(400, 'Invalid end date.', 'validation_error');
    dateTo.setHours(23, 59, 59, 999);
    timestamp.lte = dateTo;
  }
  return {
    ...(typeof query.userId === 'string' && query.userId ? { userId: query.userId } : {}),
    ...(typeof query.resourceType === 'string' && query.resourceType ? { resourceType: query.resourceType } : {}),
    ...(typeof query.action === 'string' && query.action ? { action: query.action } : {}),
    ...(Object.keys(timestamp).length ? { timestamp } : {}),
    ...(search ? {
      OR: [
        { userName: { contains: search } },
        { resourceType: { contains: search } },
        { action: { contains: search } },
      ],
    } : {}),
  };
}

router.get('/', asyncHandler(async (request, response) => {
  if (!can(request.principal, 'view', 'audit_logs')) {
    throw new HttpError(403, 'You do not have permission to view audit logs.', 'forbidden');
  }
  const page = Math.max(1, Number(request.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(request.query.pageSize) || 25));
  const where = auditWhere(request.query);
  const [total, records] = await prisma.$transaction([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  await writeAudit(request, { action: 'view', resourceType: 'audit_logs' });
  response.json({
    data: records,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}));

router.get('/export', asyncHandler(async (request, response) => {
  if (!can(request.principal, 'export', 'audit_logs')) {
    throw new HttpError(403, 'You do not have permission to export audit logs.', 'forbidden');
  }
  const records = await prisma.auditLog.findMany({
    where: auditWhere(request.query),
    orderBy: { timestamp: 'desc' },
    take: 10000,
  });
  await writeAudit(request, { action: 'export', resourceType: 'audit_logs' });
  response.json({ data: records });
}));

export default router;
