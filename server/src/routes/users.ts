import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { writeAudit } from '../audit.js';
import { prisma } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { authorize, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { invalidatePasswordResetTokens } from '../passwordResetTokens.js';

const router = Router();
const passwordSchema = z.string()
  .min(12, 'Password must be at least 12 characters.')
  .max(128)
  .regex(/[a-z]/, 'Password must include a lowercase letter.')
  .regex(/[A-Z]/, 'Password must include an uppercase letter.')
  .regex(/[0-9]/, 'Password must include a number.')
  .regex(/[^A-Za-z0-9]/, 'Password must include a symbol.');
const roles = ['admin', 'doctor', 'healthcare_worker', 'lab_staff', 'patient'] as const;
const userFields = {
  id: true,
  email: true,
  name: true,
  role: true,
  facilityId: true,
  licenseNumber: true,
  ptrNumber: true,
  avatar: true,
  isActive: true,
  mustChangePassword: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  patientProfile: { select: { id: true } },
} as const;

const createUserSchema = z.object({
  email: z.string().email().max(254),
  name: z.string().trim().min(1).max(120),
  role: z.enum(roles),
  password: passwordSchema,
  facilityId: z.string().nullable().optional(),
  licenseNumber: z.string().trim().max(80).nullable().optional(),
  ptrNumber: z.string().trim().max(80).nullable().optional(),
  patientId: z.string().optional(),
}).superRefine((value, context) => {
  if (value.role === 'patient' && !value.patientId) {
    context.addIssue({ code: 'custom', message: 'Link a patient record to create a patient account.', path: ['patientId'] });
  }
  if (value.role !== 'patient' && value.patientId) {
    context.addIssue({ code: 'custom', message: 'Only patient accounts can be linked to a patient record.', path: ['patientId'] });
  }
});

const updateUserSchema = z.object({
  email: z.string().email().max(254).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  role: z.enum(roles).optional(),
  password: passwordSchema.optional(),
  facilityId: z.string().nullable().optional(),
  licenseNumber: z.string().trim().max(80).nullable().optional(),
  ptrNumber: z.string().trim().max(80).nullable().optional(),
  isActive: z.boolean().optional(),
  patientId: z.string().nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one field must be provided.');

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
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  patientProfile?: { id: string } | null;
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
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    patientId: user.patientProfile?.id ?? null,
  };
}

function pageNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

router.use(requireAuth);
router.get('/', authorize('view', 'user_management'), asyncHandler(async (request, response) => {
  const page = pageNumber(request.query.page, 1);
  const pageSize = Math.min(pageNumber(request.query.pageSize, 25), 100);
  const search = typeof request.query.search === 'string' ? request.query.search.trim() : '';
  const where: Prisma.UserWhereInput = {
    ...(search ? {
      OR: [
        { name: { contains: search } },
        { email: { contains: search.toLowerCase() } },
      ],
    } : {}),
    ...(typeof request.query.role === 'string' && roles.includes(request.query.role as typeof roles[number])
      ? { role: request.query.role }
      : {}),
    ...(request.query.active === 'true' ? { isActive: true } : {}),
    ...(request.query.active === 'false' ? { isActive: false } : {}),
  };
  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: userFields,
      orderBy: [{ name: 'asc' }, { email: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  response.json({
    data: users.map(publicUser),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}));

router.get('/:id', authorize('view', 'user_management'), asyncHandler(async (request, response) => {
  const user = await prisma.user.findUnique({ where: { id: request.params.id }, select: userFields });
  if (!user) throw new HttpError(404, 'User not found.', 'not_found');
  response.json({ data: publicUser(user) });
}));

router.post('/', authorize('create', 'user_management'), validateBody(createUserSchema), asyncHandler(async (request, response) => {
  const body = request.body as z.infer<typeof createUserSchema>;
  try {
    const user = await prisma.user.create({
      data: {
        email: body.email.toLowerCase(),
        name: body.name,
        role: body.role,
        passwordHash: await bcrypt.hash(body.password, 12),
        facilityId: body.facilityId ?? undefined,
        licenseNumber: body.licenseNumber ?? undefined,
        ptrNumber: body.ptrNumber ?? undefined,
        mustChangePassword: true,
        ...(body.patientId ? { patientProfile: { connect: { id: body.patientId } } } : {}),
      },
      select: userFields,
    });
    await writeAudit(request, {
      action: 'create',
      resourceType: 'user',
      resourceId: user.id,
      newValue: { email: user.email, name: user.name, role: user.role },
    });
    response.status(201).json({ data: publicUser(user) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'The email or linked patient account is already in use.', 'unique_conflict');
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new HttpError(400, 'The selected facility or patient record does not exist.', 'invalid_relation');
    }
    throw error;
  }
}));

router.patch('/:id', authorize('edit', 'user_management'), validateBody(updateUserSchema), asyncHandler(async (request, response) => {
  const body = request.body as z.infer<typeof updateUserSchema>;
  const current = await prisma.user.findUnique({ where: { id: request.params.id }, select: userFields });
  if (!current) throw new HttpError(404, 'User not found.', 'not_found');
  if (current.id === request.principal!.id &&
    ((body.role !== undefined && body.role !== 'admin') || body.isActive === false)) {
    throw new HttpError(400, 'You cannot deactivate or remove your own administrator access.', 'self_lockout');
  }
  if (body.role === 'patient' && !body.patientId && !current.patientProfile) {
    throw new HttpError(400, 'Link a patient record before assigning the patient role.', 'patient_link_required');
  }
  const removesActiveAdmin = current.role === 'admin' && current.isActive &&
    ((body.role !== undefined && body.role !== 'admin') || body.isActive === false);
  if (removesActiveAdmin && await prisma.user.count({ where: { role: 'admin', isActive: true } }) <= 1) {
    throw new HttpError(400, 'At least one active administrator account must remain.', 'last_admin');
  }

  const updateData: Prisma.UserUpdateInput = {
    ...(body.email !== undefined ? { email: body.email.toLowerCase() } : {}),
    ...(body.name !== undefined ? { name: body.name } : {}),
    ...(body.role !== undefined ? { role: body.role } : {}),
    ...(body.facilityId !== undefined ? { facility: body.facilityId ? { connect: { id: body.facilityId } } : { disconnect: true } } : {}),
    ...(body.licenseNumber !== undefined ? { licenseNumber: body.licenseNumber } : {}),
    ...(body.ptrNumber !== undefined ? { ptrNumber: body.ptrNumber } : {}),
    ...(body.patientId !== undefined
      ? { patientProfile: body.patientId ? { connect: { id: body.patientId } } : { disconnect: true } }
      : body.role !== undefined && body.role !== 'patient' && current.role === 'patient'
        ? { patientProfile: { disconnect: true } }
        : {}),
    ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    ...(body.password ? {
      passwordHash: await bcrypt.hash(body.password, 12),
      mustChangePassword: true,
    } : {}),
  };

  try {
    const user = await prisma.user.update({
      where: { id: current.id },
      data: updateData,
      select: userFields,
    });
    if (body.password || body.email !== undefined || body.isActive === false) {
      await invalidatePasswordResetTokens(user.id);
    }
    if (body.password || body.isActive === false) {
      await prisma.session.updateMany({
        where: {
          userId: user.id,
          revokedAt: null,
          ...(user.id === request.principal!.id ? { id: { not: request.principal!.sessionId } } : {}),
        },
        data: { revokedAt: new Date() },
      });
    }
    await writeAudit(request, {
      action: 'update',
      resourceType: 'user',
      resourceId: user.id,
      oldValue: { role: current.role, isActive: current.isActive },
      newValue: { role: user.role, isActive: user.isActive },
    });
    response.json({ data: publicUser(user) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'The email or linked patient account is already in use.', 'unique_conflict');
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new HttpError(400, 'The selected facility or patient record does not exist.', 'invalid_relation');
    }
    throw error;
  }
}));

router.post('/:id/reset-password', authorize('edit', 'user_management'), validateBody(z.object({ password: passwordSchema })), asyncHandler(async (request, response) => {
  const { password } = request.body as { password: string };
  const user = await prisma.user.findUnique({ where: { id: request.params.id }, select: { id: true } });
  if (!user) throw new HttpError(404, 'User not found.', 'not_found');
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(password, 12), mustChangePassword: true },
  });
  await invalidatePasswordResetTokens(user.id);
  await prisma.session.updateMany({
    where: {
      userId: user.id,
      revokedAt: null,
      ...(user.id === request.principal!.id ? { id: { not: request.principal!.sessionId } } : {}),
    },
    data: { revokedAt: new Date() },
  });
  await writeAudit(request, {
    action: 'reset_password',
    resourceType: 'user',
    resourceId: user.id,
  });
  response.json({ success: true, mustChangePassword: true });
}));

router.delete('/:id', authorize('delete', 'user_management'), asyncHandler(async (request, response) => {
  if (request.params.id === request.principal!.id) {
    throw new HttpError(400, 'You cannot deactivate your own account.', 'self_lockout');
  }
  const user = await prisma.user.findUnique({ where: { id: request.params.id } });
  if (!user) throw new HttpError(404, 'User not found.', 'not_found');
  if (user.role === 'admin' && user.isActive &&
    await prisma.user.count({ where: { role: 'admin', isActive: true } }) <= 1) {
    throw new HttpError(400, 'At least one active administrator account must remain.', 'last_admin');
  }
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { isActive: false },
  });
  await prisma.session.updateMany({
    where: { userId: user.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await writeAudit(request, {
    action: 'deactivate',
    resourceType: 'user',
    resourceId: user.id,
    oldValue: { isActive: user.isActive },
    newValue: { isActive: updated.isActive },
  });
  response.status(204).end();
}));

export default router;
