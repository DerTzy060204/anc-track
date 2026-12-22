import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { can } from '../../../shared/permissions.js';
import { writeAudit } from '../audit.js';
import { prisma } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { authorize, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth);

const labSchema = z.object({
  patientId: z.string().min(1),
  visitNumber: z.number().int().min(1).max(8),
  testType: z.string().min(1).max(64),
  testName: z.string().trim().min(1).max(200),
  value: z.string().trim().max(500).optional(),
  unit: z.string().trim().max(100).optional(),
  referenceRange: z.string().trim().max(500).optional(),
  isAbnormal: z.boolean(),
  dateDone: z.string().optional(),
  notes: z.string().max(5000).optional(),
});

const labUpdateSchema = labSchema.partial().extend({
  patientId: z.string().min(1).optional(),
  visitNumber: z.number().int().min(1).max(8).optional(),
  testType: z.string().min(1).max(64).optional(),
  testName: z.string().trim().min(1).max(200).optional(),
  isAbnormal: z.boolean().optional(),
});

function calculateAbnormal(testType: string, value: string | undefined, referenceRange: string | undefined): boolean {
  if (!value) return false;
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return false;
  const rangeText = referenceRange || '';
  const standardRange = rangeText.match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/);
  if (standardRange) {
    return numericValue < Number(standardRange[1]) || numericValue > Number(standardRange[2]);
  }
  if (testType === 'ogtt_75g') return numericValue >= 92;
  return false;
}

function labResponse(record: {
  id: string;
  patientId: string;
  visitNumber: number;
  testType: string;
  testName: string;
  value: string | null;
  unit: string | null;
  referenceRange: string | null;
  isAbnormal: boolean;
  dateDone: Date | null;
  performedById: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  attachment?: { labResultId: string } | null;
}) {
  return {
    id: record.id,
    patientId: record.patientId,
    visitNumber: record.visitNumber,
    testType: record.testType,
    testName: record.testName,
    value: record.value ?? undefined,
    unit: record.unit ?? undefined,
    referenceRange: record.referenceRange ?? undefined,
    isAbnormal: record.isAbnormal,
    dateDone: record.dateDone ? record.dateDone.toISOString().slice(0, 10) : '',
    performedBy: record.performedById ?? '',
    attachmentUrl: record.attachment ? `/api/labs/${record.id}/attachment` : undefined,
    notes: record.notes ?? undefined,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

async function ensurePatientAccess(request: Parameters<typeof requireAuth>[0], patientId: string) {
  const patient = await prisma.patient.findFirst({
    where: {
      id: patientId,
      deletedAt: null,
      ...(request.principal!.role !== 'admin' && request.principal!.role !== 'patient'
        ? { facilityId: request.principal!.facilityId! }
        : {}),
    },
  });
  if (!patient) throw new HttpError(404, 'Patient record not found.', 'not_found');
  if (request.principal!.role === 'patient' &&
    !can(request.principal, 'view', { name: 'annex_b', ownerId: patient.id })) {
    throw new HttpError(403, 'You may only access your own lab records.', 'forbidden');
  }
  return patient;
}

router.get('/', asyncHandler(async (request, response) => {
  const patientId = typeof request.query.patientId === 'string' ? request.query.patientId : '';
  if (!patientId) throw new HttpError(400, 'A patient ID is required.', 'validation_error');
  await ensurePatientAccess(request, patientId);
  if (!can(request.principal, 'view', 'annex_b')) {
    throw new HttpError(403, 'You do not have permission to view lab records.', 'forbidden');
  }
  const records = await prisma.labResult.findMany({
    where: { patientId },
    include: { attachment: { select: { labResultId: true } } },
    orderBy: [{ visitNumber: 'asc' }, { testName: 'asc' }, { createdAt: 'asc' }],
  });
  await writeAudit(request, { action: 'view', resourceType: 'lab', resourceId: patientId });
  response.json(records.map(labResponse));
}));

router.post('/', authorize('create', 'annex_b'), validateBody(labSchema), asyncHandler(async (request, response) => {
  const body = request.body as z.infer<typeof labSchema>;
  await ensurePatientAccess(request, body.patientId);
  const existing = await prisma.labResult.findFirst({
    where: {
      patientId: body.patientId,
      visitNumber: body.visitNumber,
      testType: body.testType,
    },
  });
  if (existing) {
    throw new HttpError(409, 'A result for this test and visit already exists. Use edit instead.', 'duplicate_lab_result');
  }
  const visit = await prisma.aNCVisit.findUnique({
    where: { patientId_visitNumber: { patientId: body.patientId, visitNumber: body.visitNumber } },
  });
  if (!visit && body.visitNumber > 0) {
    // The lab sheet may be filled when a visit record is still being finalized.
  }
  const record = await prisma.labResult.create({
    data: {
      patientId: body.patientId,
      visitId: visit?.id,
      visitNumber: body.visitNumber,
      testType: body.testType,
      testName: body.testName,
      value: body.value,
      unit: body.unit,
      referenceRange: body.referenceRange,
      isAbnormal: calculateAbnormal(body.testType, body.value, body.referenceRange),
      dateDone: body.dateDone ? new Date(`${body.dateDone}T00:00:00.000Z`) : null,
      notes: body.notes,
      performedById: request.principal!.id,
    },
    include: { attachment: { select: { labResultId: true } } },
  });
  await writeAudit(request, {
    action: 'create',
    resourceType: 'lab',
    resourceId: record.id,
    newValue: { patientId: record.patientId, visitNumber: record.visitNumber, testType: record.testType },
  });
  response.status(201).json({ data: labResponse(record) });
}));

router.patch('/:id', authorize('edit', 'annex_b'), validateBody(labUpdateSchema), asyncHandler(async (request, response) => {
  const current = await prisma.labResult.findUnique({
    where: { id: request.params.id },
    include: { attachment: { select: { labResultId: true } } },
  });
  if (!current) throw new HttpError(404, 'Lab result not found.', 'not_found');
  await ensurePatientAccess(request, current.patientId);
  const body = request.body as z.infer<typeof labUpdateSchema>;
  const patientId = body.patientId ?? current.patientId;
  const visitNumber = body.visitNumber ?? current.visitNumber;
  const visit = await prisma.aNCVisit.findUnique({
    where: { patientId_visitNumber: { patientId, visitNumber } },
  });
  const finalValue = body.value ?? current.value ?? undefined;
  const finalReference = body.referenceRange ?? current.referenceRange ?? undefined;
  const finalTestType = body.testType ?? current.testType;
  const record = await prisma.labResult.update({
    where: { id: request.params.id },
    data: {
      ...(body.patientId !== undefined ? { patientId: body.patientId } : {}),
      visitId: visit?.id ?? null,
      ...(body.visitNumber !== undefined ? { visitNumber: body.visitNumber } : {}),
      ...(body.testType !== undefined ? { testType: body.testType } : {}),
      ...(body.testName !== undefined ? { testName: body.testName } : {}),
      ...(body.value !== undefined ? { value: body.value } : {}),
      ...(body.unit !== undefined ? { unit: body.unit } : {}),
      ...(body.referenceRange !== undefined ? { referenceRange: body.referenceRange } : {}),
      isAbnormal: calculateAbnormal(finalTestType, finalValue, finalReference),
      ...(body.dateDone !== undefined ? { dateDone: body.dateDone ? new Date(`${body.dateDone}T00:00:00.000Z`) : null } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
    },
    include: { attachment: { select: { labResultId: true } } },
  });
  await writeAudit(request, {
    action: 'update',
    resourceType: 'lab',
    resourceId: record.id,
    oldValue: { visitNumber: current.visitNumber, testType: current.testType, value: current.value },
    newValue: { visitNumber: record.visitNumber, testType: record.testType, value: record.value },
  });
  response.json({ data: labResponse(record) });
}));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      callback(new HttpError(400, 'Only PDF, JPEG, PNG, or WebP files are allowed.', 'invalid_file_type'));
      return;
    }
    callback(null, true);
  },
});

router.post('/:id/attachment', authorize('edit', 'annex_b'), upload.single('file'), asyncHandler(async (request, response) => {
  if (!request.file) throw new HttpError(400, 'A file is required.', 'validation_error');
  const current = await prisma.labResult.findUnique({
    where: { id: request.params.id },
    include: { attachment: true },
  });
  if (!current) throw new HttpError(404, 'Lab result not found.', 'not_found');
  await ensurePatientAccess(request, current.patientId);

  const uploadDirectory = path.resolve(process.cwd(), 'uploads', 'lab-results');
  await fs.mkdir(uploadDirectory, { recursive: true });
  const extension = path.extname(request.file.originalname).toLowerCase() || '.bin';
  const storageKey = `${randomUUID()}${extension}`;
  await fs.writeFile(path.join(uploadDirectory, storageKey), request.file.buffer, { flag: 'wx', mode: 0o600 });

  if (current.attachment) {
    await fs.rm(path.join(uploadDirectory, path.basename(current.attachment.storageKey)), { force: true });
  }
  await prisma.labAttachment.upsert({
    where: { labResultId: current.id },
    create: {
      labResultId: current.id,
      storageKey,
      originalName: request.file.originalname,
      mimeType: request.file.mimetype,
      byteSize: request.file.size,
      uploadedById: request.principal!.id,
    },
    update: {
      storageKey,
      originalName: request.file.originalname,
      mimeType: request.file.mimetype,
      byteSize: request.file.size,
      uploadedById: request.principal!.id,
    },
  });
  await writeAudit(request, {
    action: 'upload',
    resourceType: 'lab_attachment',
    resourceId: current.id,
    newValue: { originalName: request.file.originalname, mimeType: request.file.mimetype, byteSize: request.file.size },
  });
  response.status(201).json({ data: { url: `/api/labs/${current.id}/attachment` } });
}));

router.get('/:id/attachment', asyncHandler(async (request, response) => {
  const record = await prisma.labResult.findUnique({
    where: { id: request.params.id },
    include: { attachment: true },
  });
  if (!record) throw new HttpError(404, 'Lab result not found.', 'not_found');
  await ensurePatientAccess(request, record.patientId);
  if (!can(request.principal, 'view', 'annex_b')) {
    throw new HttpError(403, 'You do not have permission to view lab attachments.', 'forbidden');
  }
  if (!record.attachment) throw new HttpError(404, 'Lab attachment not found.', 'not_found');
  const filePath = path.resolve(process.cwd(), 'uploads', 'lab-results', path.basename(record.attachment.storageKey));
  await fs.access(filePath);
  response.setHeader('Content-Type', record.attachment.mimeType);
  response.setHeader('Content-Disposition', `inline; filename="${record.attachment.originalName.replace(/["\r\n]/g, '_')}"`);
  response.sendFile(filePath);
}));

export default router;
