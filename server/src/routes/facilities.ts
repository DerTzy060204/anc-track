import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { writeAudit } from '../audit.js';
import { prisma } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { authorize, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const facilitySchema = z.object({
  name: z.string().trim().min(1).max(160),
  code: z.string().trim().min(1).max(40),
  address: z.string().trim().max(240).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  province: z.string().trim().max(100).nullable().optional(),
  zipCode: z.string().trim().max(20).nullable().optional(),
  contactNumber: z.string().trim().max(40).nullable().optional(),
  email: z.string().email().max(254).nullable().optional(),
  level: z.string().trim().max(80).nullable().optional(),
  philHealthStatus: z.string().trim().max(80).nullable().optional(),
});

const updateFacilitySchema = facilitySchema.partial().extend({
  isActive: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one field must be provided.');

router.use(requireAuth, authorize('view', 'facility'));

router.get('/', asyncHandler(async (_request, response) => {
  const facilities = await prisma.facility.findMany({ orderBy: { name: 'asc' } });
  response.json({ data: facilities });
}));

router.post('/', authorize('create', 'facility'), validateBody(facilitySchema), asyncHandler(async (request, response) => {
  try {
    const facility = await prisma.facility.create({ data: request.body });
    await writeAudit(request, {
      action: 'create',
      resourceType: 'facility',
      resourceId: facility.id,
      newValue: { name: facility.name, code: facility.code },
    });
    response.status(201).json({ data: facility });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'A facility with this code already exists.', 'facility_code_exists');
    }
    throw error;
  }
}));

router.patch('/:id', authorize('edit', 'facility'), validateBody(updateFacilitySchema), asyncHandler(async (request, response) => {
  try {
    const facility = await prisma.facility.update({ where: { id: request.params.id }, data: request.body });
    await writeAudit(request, {
      action: 'update',
      resourceType: 'facility',
      resourceId: facility.id,
      newValue: { name: facility.name, code: facility.code, isActive: facility.isActive },
    });
    response.json({ data: facility });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new HttpError(404, 'Facility not found.', 'not_found');
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'A facility with this code already exists.', 'facility_code_exists');
    }
    throw error;
  }
}));

router.delete('/:id', authorize('delete', 'facility'), asyncHandler(async (request, response) => {
  try {
    const facility = await prisma.facility.update({
      where: { id: request.params.id },
      data: { isActive: false },
    });
    await writeAudit(request, {
      action: 'deactivate',
      resourceType: 'facility',
      resourceId: facility.id,
      newValue: { isActive: facility.isActive },
    });
    response.status(204).end();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new HttpError(404, 'Facility not found.', 'not_found');
    }
    throw error;
  }
}));

export default router;
