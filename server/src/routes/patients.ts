import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { can } from '../../../shared/permissions.js';
import { writeAudit } from '../audit.js';
import { prisma } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { authorize, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth);

function jsonObject(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

const patientInfoSchema = z.record(z.string(), z.unknown());
const createPatientSchema = z.object({
  patientNumber: z.string().trim().min(1).max(50).optional(),
  firstName: z.string().trim().min(1).max(200).optional(),
  surname: z.string().trim().min(1).max(200).optional(),
  birthday: z.string().optional(),
  contactNumber: z.string().trim().max(100).optional(),
  info: patientInfoSchema.optional(),
  consentGiven: z.boolean().optional(),
  consentDate: z.string().optional(),
  spousePartner: z.record(z.string(), z.unknown()).optional(),
  facilityId: z.string().optional(),
}).passthrough();

const updatePatientSchema = z.object({
  firstName: z.string().trim().min(1).max(200).optional(),
  surname: z.string().trim().min(1).max(200).optional(),
  birthday: z.string().optional(),
  contactNumber: z.string().trim().max(100).optional(),
  info: patientInfoSchema.optional(),
  consentGiven: z.boolean().optional(),
  consentDate: z.string().optional(),
  spousePartner: z.record(z.string(), z.unknown()).optional(),
  obGyneHistory: z.record(z.string(), z.unknown()).optional(),
}).passthrough();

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
      obGyneHistory: { include: { obstetricEntries: true } },
    },
  });
  if (!patient) throw new HttpError(404, 'Patient record not found.', 'not_found');
  const storedInfo = typeof patient.info === 'object' && patient.info !== null && !Array.isArray(patient.info)
    ? patient.info as Record<string, unknown>
    : {};
  const birthdayText = patient.birthday.toISOString().slice(0, 10);
  const birthDate = new Date(`${birthdayText}T00:00:00.000Z`);
  const today = new Date();
  let age = today.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = today.getUTCMonth() - birthDate.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < birthDate.getUTCDate())) age--;
  response.json({
    data: {
      ...patient,
      obGyneHistory: patient.obGyneHistory ? {
        ...jsonObject(patient.obGyneHistory.data),
        obstetric: patient.obGyneHistory.obstetricEntries
          .sort((a, b) => a.gravidaNumber - b.gravidaNumber)
          .map((entry) => ({
            id: entry.id,
            year: entry.year,
            placeOfDelivery: entry.placeOfDelivery,
            typeOfDelivery: entry.typeOfDelivery,
            birthAttendant: entry.birthAttendant,
            birthWeight: entry.birthWeight,
            complicationsDetails: entry.complicationsDetails,
            ...(jsonObject(entry.data) || {}),
          })),
      } : undefined,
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
  const storedInfo = typeof patient.info === 'object' && patient.info !== null && !Array.isArray(patient.info)
    ? patient.info as Record<string, unknown>
    : {};
  const birthdayText = patient.birthday.toISOString().slice(0, 10);
  const birthDate = new Date(`${birthdayText}T00:00:00.000Z`);
  const today = new Date();
  let age = today.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = today.getUTCMonth() - birthDate.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < birthDate.getUTCDate())) age--;
  response.json({
    data: {
      ...patient,
      info: {
        ...storedInfo,
        firstName: patient.firstName,
        surname: patient.surname,
        birthday: birthdayText,
        age,
        contactNumber: patient.contactNumber || (typeof storedInfo.contactNumber === 'string' ? storedInfo.contactNumber : ''),
      },
    },
  });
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
      info: true,
      linkedUserId: true,
      updatedAt: true,
      _count: { select: { visits: true } },
    },
  });
  response.json({
    data: patients.map((patient) => {
      const storedInfo = typeof patient.info === 'object' && patient.info !== null && !Array.isArray(patient.info)
        ? patient.info as Record<string, unknown>
        : {};
      const birthdayText = patient.birthday.toISOString().slice(0, 10);
      const birthDate = new Date(`${birthdayText}T00:00:00.000Z`);
      const today = new Date();
      let age = today.getUTCFullYear() - birthDate.getUTCFullYear();
      const monthDiff = today.getUTCMonth() - birthDate.getUTCMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < birthDate.getUTCDate())) age--;
      return {
        ...patient,
        info: {
          ...storedInfo,
          firstName: patient.firstName,
          surname: patient.surname,
          birthday: birthdayText,
          age,
          contactNumber: patient.contactNumber || (typeof storedInfo.contactNumber === 'string' ? storedInfo.contactNumber : ''),
        },
      };
    }),
  });
}));

router.post('/', authorize('create', 'patient'), validateBody(createPatientSchema), asyncHandler(async (request, response) => {
  const body = request.body as z.infer<typeof createPatientSchema>;
  const info = body.info || {};
  const firstName = body.firstName || (typeof info.firstName === 'string' ? info.firstName : '');
  const surname = body.surname || (typeof info.surname === 'string' ? info.surname : '');
  const birthdayText = body.birthday || (typeof info.birthday === 'string' ? info.birthday : '');
  if (!firstName || !surname || !birthdayText) {
    throw new HttpError(400, 'First name, surname, and birthday are required.', 'validation_error');
  }
  const birthday = new Date(`${birthdayText.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(birthday.getTime())) throw new HttpError(400, 'Invalid birthday.', 'validation_error');
  const patientNumber = body.patientNumber || `ANC-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  try {
    const patient = await prisma.patient.create({
      data: {
        patientNumber,
        firstName,
        surname,
        contactNumber: body.contactNumber || (typeof info.contactNumber === 'string' ? info.contactNumber : null),
        birthday,
        info: {
          ...info,
          firstName,
          surname,
          birthday: birthdayText.slice(0, 10),
          contactNumber: body.contactNumber || (typeof info.contactNumber === 'string' ? info.contactNumber : ''),
        } as Prisma.InputJsonValue,
        facilityId: body.facilityId || request.principal!.facilityId,
        createdById: request.principal!.id,
        consentGivenAt: body.consentGiven ? new Date(body.consentDate || Date.now()) : null,
        consentVersion: body.consentGiven ? 'registration-v1' : null,
      },
    });
    if (body.spousePartner) {
      await prisma.spouseGuardian.upsert({
        where: { patientId: patient.id },
        create: {
          patientId: patient.id,
          relationshipType: typeof body.spousePartner.relationshipType === 'string' ? body.spousePartner.relationshipType : '',
          data: body.spousePartner as Prisma.InputJsonValue,
        },
        update: {
          relationshipType: typeof body.spousePartner.relationshipType === 'string' ? body.spousePartner.relationshipType : '',
          data: body.spousePartner as Prisma.InputJsonValue,
        },
      });
    }
    if (body.obGyneHistory) {
      const history = body.obGyneHistory as Record<string, unknown>;
      const term = typeof history.term === 'number' ? history.term : 0;
      const preterm = typeof history.preterm === 'number' ? history.preterm : 0;
      const abortion = typeof history.abortion === 'number' ? history.abortion : 0;
      const living = typeof history.living === 'number' ? history.living : 0;
      const para = typeof history.para === 'number' ? history.para : undefined;
      const gravida = typeof history.gravida === 'number' ? history.gravida : undefined;
      if (para !== undefined && para !== term + preterm) {
        throw new HttpError(400, 'Para must equal Term plus Preterm.', 'invalid_ob_summary');
      }
      if (living > term + preterm) {
        throw new HttpError(400, 'Living children cannot exceed Term plus Preterm births.', 'invalid_ob_summary');
      }
      if (gravida !== undefined && abortion > gravida) {
        throw new HttpError(400, 'Abortion count cannot exceed Gravida.', 'invalid_ob_summary');
      }

      const { obstetric, ...historyData } = history;
      const obHistory = await prisma.obGyneHistory.upsert({
        where: { patientId: patient.id },
        create: {
          patientId: patient.id,
          data: historyData as Prisma.InputJsonValue,
        },
        update: {
          data: historyData as Prisma.InputJsonValue,
        },
      });
      if (Array.isArray(obstetric)) {
        await prisma.obstetricHistoryEntry.deleteMany({ where: { obGyneHistoryId: obHistory.id } });
        for (const [index, rawEntry] of obstetric.entries()) {
          if (typeof rawEntry !== 'object' || rawEntry === null || Array.isArray(rawEntry)) continue;
          const entry = rawEntry as Record<string, unknown>;
          const gravidaNumber = index + 1;
          await prisma.obstetricHistoryEntry.create({
            data: {
              obGyneHistoryId: obHistory.id,
              gravidaNumber,
              year: typeof entry.year === 'number' ? entry.year : null,
              placeOfDelivery: typeof entry.placeOfDelivery === 'string' ? entry.placeOfDelivery : null,
              typeOfDelivery: typeof entry.typeOfDelivery === 'string' ? entry.typeOfDelivery : null,
              birthAttendant: typeof entry.birthAttendant === 'string' ? entry.birthAttendant : null,
              birthWeight: typeof entry.birthWeight === 'number' ? entry.birthWeight : null,
              complicationsDetails: typeof entry.complicationsDetails === 'string' ? entry.complicationsDetails : null,
              data: entry as Prisma.InputJsonValue,
            },
          });
        }
      }
    }
    await writeAudit(request, { action: 'create', resourceType: 'patient', resourceId: patient.id, newValue: { patientNumber } });
    response.status(201).json({ data: { ...patient, info: { ...(body.info || {}), firstName, surname } } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'The patient number is already in use.', 'unique_conflict');
    }
    throw error;
  }
}));

router.patch('/:id', authorize('edit', 'patient'), validateBody(updatePatientSchema), asyncHandler(async (request, response) => {
  const current = await prisma.patient.findFirst({ where: { id: request.params.id, deletedAt: null } });
  if (!current) throw new HttpError(404, 'Patient record not found.', 'not_found');
  if (request.principal!.role !== 'admin' && current.facilityId !== request.principal!.facilityId) {
    throw new HttpError(403, 'You cannot edit a patient outside your facility.', 'forbidden');
  }
  const body = request.body as z.infer<typeof updatePatientSchema>;
  const currentInfo = typeof current.info === 'object' && current.info !== null && !Array.isArray(current.info)
    ? current.info as Record<string, unknown>
    : {};
  const mergedInfo = body.info ? { ...currentInfo, ...body.info } : currentInfo;
  const firstName = body.firstName || (typeof mergedInfo.firstName === 'string' ? mergedInfo.firstName : current.firstName);
  const surname = body.surname || (typeof mergedInfo.surname === 'string' ? mergedInfo.surname : current.surname);
  const birthdayText = body.birthday || (typeof mergedInfo.birthday === 'string' ? mergedInfo.birthday : current.birthday.toISOString().slice(0, 10));
  const patient = await prisma.patient.update({
    where: { id: current.id },
    data: {
      ...(firstName ? { firstName } : {}),
      ...(surname ? { surname } : {}),
      birthday: new Date(`${birthdayText.slice(0, 10)}T00:00:00.000Z`),
      ...(body.contactNumber !== undefined ? { contactNumber: body.contactNumber } : {}),
      info: {
        ...mergedInfo,
        firstName,
        surname,
        birthday: birthdayText.slice(0, 10),
      } as Prisma.InputJsonValue,
      ...(body.consentGiven !== undefined ? {
        consentGivenAt: body.consentGiven ? new Date(body.consentDate || Date.now()) : null,
        consentVersion: body.consentGiven ? 'registration-v1' : null,
      } : {}),
    },
  });
  if (body.spousePartner) {
    await prisma.spouseGuardian.upsert({
      where: { patientId: patient.id },
      create: {
        patientId: patient.id,
        relationshipType: typeof body.spousePartner.relationshipType === 'string' ? body.spousePartner.relationshipType : '',
        data: body.spousePartner as Prisma.InputJsonValue,
      },
      update: {
        relationshipType: typeof body.spousePartner.relationshipType === 'string' ? body.spousePartner.relationshipType : '',
        data: body.spousePartner as Prisma.InputJsonValue,
      },
    });
  }
  await writeAudit(request, { action: 'update', resourceType: 'patient', resourceId: patient.id });
  response.json({ data: { ...patient, info: { ...mergedInfo, firstName, surname } } });
}));

router.delete('/:id', authorize('delete', 'patient'), asyncHandler(async (request, response) => {
  const current = await prisma.patient.findFirst({ where: { id: request.params.id, deletedAt: null } });
  if (!current) throw new HttpError(404, 'Patient record not found.', 'not_found');
  await prisma.patient.update({ where: { id: current.id }, data: { deletedAt: new Date() } });
  await writeAudit(request, { action: 'delete', resourceType: 'patient', resourceId: current.id });
  response.status(204).send();
}));

export default router;
