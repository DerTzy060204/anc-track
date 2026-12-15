import { Router } from 'express';
import { can } from '../../../shared/permissions.js';
import { prisma } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/me', asyncHandler(async (request, response) => {
  if (request.principal!.role !== 'patient' || !request.principal!.patientId) {
    throw new HttpError(403, 'This endpoint is only available to patient accounts.', 'forbidden');
  }
  const patient = await prisma.patient.findFirst({
    where: { id: request.principal!.patientId, deletedAt: null },
    include: {
      visits: { orderBy: { visitNumber: 'asc' } },
      labResults: { orderBy: { visitNumber: 'asc' } },
      birthPlan: true,
    },
  });
  if (!patient) throw new HttpError(404, 'Patient record not found.', 'not_found');
  const storedInfo = typeof patient.info === 'object' && patient.info !== null && !Array.isArray(patient.info)
    ? patient.info as Record<string, unknown>
    : {};
  response.json({
    data: {
      ...patient,
      info: {
        ...storedInfo,
        firstName: patient.firstName,
        surname: patient.surname,
        birthday: patient.birthday.toISOString(),
        contactNumber: patient.contactNumber,
      },
    },
  });
}));

router.get('/:id', asyncHandler(async (request, response) => {
  const principal = request.principal!;
  if (principal.role !== 'admin' && principal.role !== 'patient' && !principal.facilityId) {
    throw new HttpError(403, 'Your account must be assigned to a facility to access patient records.', 'facility_required');
  }
  const patient = await prisma.patient.findFirst({
    where: {
      id: request.params.id,
      deletedAt: null,
      ...(principal.role !== 'admin' && principal.role !== 'patient' ? { facilityId: principal.facilityId! } : {}),
    },
    include: {
      spouseGuardian: true,
      obGyneHistory: { include: { obstetricEntries: true } },
      ancillaryHistory: true,
      visits: { orderBy: { visitNumber: 'asc' } },
      labResults: { orderBy: { visitNumber: 'asc' } },
      birthPlan: true,
    },
  });
  if (!patient) throw new HttpError(404, 'Patient record not found.', 'not_found');
  if (request.principal!.role === 'patient' &&
    !can(request.principal, 'view', { name: 'patient', ownerId: patient.id })) {
    throw new HttpError(403, 'You may only access your own patient record.', 'forbidden');
  }

  if (request.principal!.role === 'lab_staff') {
    response.json({
      data: {
        id: patient.id,
        patientNumber: patient.patientNumber,
        firstName: patient.firstName,
        surname: patient.surname,
        visits: patient.visits.map(({ id, visitNumber, dateOfConsult, status }) => ({
          id, visitNumber, dateOfConsult, status,
        })),
      },
    });
    return;
  }
  response.json({ data: patient });
}));

router.get('/', asyncHandler(async (request, response) => {
  if (request.principal!.role === 'patient' || request.principal!.role === 'lab_staff') {
    throw new HttpError(403, 'You do not have permission to browse patient records.', 'forbidden');
  }
  if (!can(request.principal, 'view', 'patient')) {
    throw new HttpError(403, 'You do not have permission to browse patient records.', 'forbidden');
  }
  if (request.principal!.role !== 'admin' && !request.principal!.facilityId) {
    throw new HttpError(403, 'Your account must be assigned to a facility to access patient records.', 'facility_required');
  }
  const search = typeof request.query.search === 'string' ? request.query.search.trim() : '';
  const patients = await prisma.patient.findMany({
    where: {
      deletedAt: null,
      ...(request.principal!.role !== 'admin' ? { facilityId: request.principal!.facilityId! } : {}),
      ...(search ? {
        OR: [
          { firstName: { contains: search } },
          { surname: { contains: search } },
          { patientNumber: { contains: search } },
        ],
      } : {}),
    },
    orderBy: [{ surname: 'asc' }, { firstName: 'asc' }],
    select: {
      id: true,
      patientNumber: true,
      firstName: true,
      surname: true,
      contactNumber: true,
      birthday: true,
      linkedUserId: true,
      updatedAt: true,
      _count: { select: { visits: true } },
    },
  });
  response.json({ data: patients });
}));

export default router;
