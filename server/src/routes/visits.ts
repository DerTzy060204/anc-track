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

const createVisitSchema = z.object({
  patientId: z.string().min(1),
  visitNumber: z.number().int().min(1).max(8),
  dateOfConsult: z.string().min(1),
  aogByLmp: z.number().min(0).max(45),
  aogByUtz: z.number().min(0).max(45).optional(),
  status: z.enum(['draft', 'completed', 'endorsed']).optional(),
});

const updateVisitSchema = z.object({
  dateOfConsult: z.string().optional(),
  aogByLmp: z.number().min(0).max(45).optional(),
  aogByUtz: z.number().min(0).max(45).optional(),
  generalSurvey: z.record(z.string(), z.unknown()).optional(),
  vitalSigns: z.record(z.string(), z.unknown()).optional(),
  anthropometrics: z.record(z.string(), z.unknown()).optional(),
  obWarningSigns: z.record(z.string(), z.unknown()).optional(),
  reviewOfSystems: z.record(z.string(), z.unknown()).optional(),
  abdominalExam: z.record(z.string(), z.unknown()).optional(),
  otherPhysicalExam: z.record(z.string(), z.unknown()).optional(),
  diagnosis: z.record(z.string(), z.unknown()).optional(),
  plansReferrals: z.record(z.string(), z.unknown()).optional(),
  seenByHcw: z.record(z.string(), z.unknown()).optional(),
  endorsedByDoctor: z.record(z.string(), z.unknown()).optional(),
  status: z.enum(['draft', 'completed', 'endorsed']).optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one visit field is required.');

function jsonObject(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

function detectHighRiskFactors(
  warningSigns: Record<string, unknown> | undefined,
  reviewOfSystems: Record<string, unknown> | undefined,
  anthropometrics: Record<string, unknown> | undefined,
  abdominalExam: Record<string, unknown> | undefined,
): string[] {
  const factors: string[] = [];
  if (warningSigns && Object.entries(warningSigns).some(([key, value]) => key !== 'anyPresent' && value === true)) {
    factors.push('Positive OB warning sign');
  }
  if (reviewOfSystems?.suicidalThoughts === true) factors.push('Suicidal thoughts');
  if (reviewOfSystems?.bleeding === true) factors.push('Bleeding symptoms');
  if (anthropometrics?.bmiCategory === 'underweight') factors.push('Underweight BMI');
  if (anthropometrics?.bmiCategory === 'obese') factors.push('Obesity');
  const fetalHeartTones = abdominalExam?.fetalHeartTones;
  if (typeof fetalHeartTones === 'number' && (fetalHeartTones < 110 || fetalHeartTones > 160)) {
    factors.push('Abnormal fetal heart tones');
  }
  return factors;
}

async function ensureVisitAccess(request: Parameters<typeof requireAuth>[0], patientId: string) {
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
    !can(request.principal, 'view', { name: 'visit', ownerId: patient.id })) {
    throw new HttpError(403, 'You may only access your own visits.', 'forbidden');
  }
  return patient;
}

async function visitInclude() {
  return {
    vitals: true,
    anthropometrics: true,
    warningSigns: true,
    reviewOfSystems: true,
    abdominalExam: true,
    physicalExam: true,
    diagnosis: true,
    plans: true,
  };
}

function visitResponse(record: Awaited<ReturnType<typeof prisma.aNCVisit.findFirst>>) {
  if (!record) return null;
  const r = record as typeof record & {
    vitals?: { data: unknown } | null;
    anthropometrics?: { height: number | null; prePregnancyWeight: number | null; currentWeight: number | null; bmi: number | null; data: unknown } | null;
    warningSigns?: { data: unknown } | null;
    reviewOfSystems?: { data: unknown } | null;
    abdominalExam?: { data: unknown } | null;
    physicalExam?: { data: unknown } | null;
    diagnosis?: { riskLevel: string; diagnosis: string | null; overrideReason: string | null; data: unknown } | null;
    plans?: Array<{ category: string; details: unknown }>;
    seenByHcw?: unknown;
    endorsement?: unknown;
  };
  const diagnosisData = jsonObject(r.diagnosis?.data) || {};
  const plans = r.plans || [];
  const labsNeeded = plans.filter((plan) => plan.category === 'labs').flatMap((plan) => {
    const details = jsonObject(plan.details);
    return Array.isArray(details?.items) ? details.items.filter((item): item is string => typeof item === 'string') : [];
  });
  const medications = plans.filter((plan) => plan.category === 'medications').flatMap((plan) => {
    const details = jsonObject(plan.details);
    return Array.isArray(details?.items) ? details.items.filter((item): item is string => typeof item === 'string') : [];
  });
  const referrals = plans.filter((plan) => plan.category === 'referrals').flatMap((plan) => {
    const details = jsonObject(plan.details);
    return Array.isArray(details?.items) ? details.items.filter((item): item is string => typeof item === 'string') : [];
  });
  const instructionsPlan = plans.find((plan) => plan.category === 'instructions');
  const followUpPlan = plans.find((plan) => plan.category === 'follow_up');
  const instructionsDetails = jsonObject(instructionsPlan?.details);
  const followUpDetails = jsonObject(followUpPlan?.details);

  return {
    id: r.id,
    patientId: r.patientId,
    visitNumber: r.visitNumber,
    dateOfConsult: r.dateOfConsult.toISOString(),
    aogByLmp: r.aogByLmp,
    ...(r.aogByUtz !== null ? { aogByUtz: r.aogByUtz } : {}),
    recordedBy: r.recordedById || '',
    recordedByName: r.recordedById ? 'System user' : '',
    recordedAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    updatedBy: r.recordedById || undefined,
    generalSurvey: r.vitals ? jsonObject(r.vitals.data)?.generalSurvey as Record<string, unknown> | undefined : undefined,
    vitalSigns: r.vitals ? jsonObject(r.vitals.data)?.vitalSigns as Record<string, unknown> | undefined : undefined,
    anthropometrics: r.anthropometrics ? (jsonObject(r.anthropometrics.data) as Record<string, unknown> | undefined) : undefined,
    obWarningSigns: r.warningSigns ? jsonObject(r.warningSigns.data) : undefined,
    reviewOfSystems: r.reviewOfSystems ? jsonObject(r.reviewOfSystems.data) : undefined,
    abdominalExam: r.abdominalExam ? jsonObject(r.abdominalExam.data) : undefined,
    otherPhysicalExam: r.physicalExam ? jsonObject(r.physicalExam.data) : undefined,
    diagnosis: r.diagnosis ? {
      riskClassification: r.diagnosis.riskLevel === 'high' ? 'high_risk' : 'low_risk',
      diagnosisText: r.diagnosis.diagnosis || '',
      highRiskFactors: Array.isArray(diagnosisData.highRiskFactors)
        ? diagnosisData.highRiskFactors.filter((item): item is string => typeof item === 'string')
        : [],
      doctorOverride: !!r.diagnosis.overrideReason,
    } : undefined,
    plansReferrals: plans.length ? {
      labsNeeded,
      medications,
      referrals,
      specialInstructions: typeof instructionsDetails?.text === 'string' ? instructionsDetails.text : '',
      followUpSchedule: typeof followUpDetails?.text === 'string' ? followUpDetails.text : '',
    } : undefined,
    seenByHcw: jsonObject(r.seenByHcw),
    endorsedByDoctor: jsonObject(r.endorsement),
    status: r.status as 'draft' | 'completed' | 'endorsed',
  };
}

router.get('/', asyncHandler(async (request, response) => {
  const patientId = typeof request.query.patientId === 'string' ? request.query.patientId : '';
  if (!patientId) throw new HttpError(400, 'A patient ID is required.', 'validation_error');
  await ensureVisitAccess(request, patientId);
  if (!can(request.principal, 'view', 'visit')) throw new HttpError(403, 'You do not have permission to view visits.', 'forbidden');
  const records = await prisma.aNCVisit.findMany({
    where: { patientId },
    include: await visitInclude(),
    orderBy: { visitNumber: 'asc' },
  });
  await writeAudit(request, { action: 'view', resourceType: 'visit', resourceId: patientId });
  response.json(records.map((record) => visitResponse(record)));
}));

router.get('/:id', asyncHandler(async (request, response) => {
  const record = await prisma.aNCVisit.findUnique({
    where: { id: request.params.id },
    include: await visitInclude(),
  });
  if (!record) throw new HttpError(404, 'Visit not found.', 'not_found');
  await ensureVisitAccess(request, record.patientId);
  if (!can(request.principal, 'view', 'visit')) throw new HttpError(403, 'You do not have permission to view this visit.', 'forbidden');
  await writeAudit(request, { action: 'view', resourceType: 'visit', resourceId: record.id });
  response.json({ data: visitResponse(record) });
}));

router.post('/', authorize('create', 'visit'), validateBody(createVisitSchema), asyncHandler(async (request, response) => {
  const body = request.body as z.infer<typeof createVisitSchema>;
  await ensureVisitAccess(request, body.patientId);
  try {
    const record = await prisma.aNCVisit.create({
      data: {
        patientId: body.patientId,
        visitNumber: body.visitNumber,
        dateOfConsult: new Date(body.dateOfConsult),
        aogByLmp: body.aogByLmp,
        aogByUtz: body.aogByUtz,
        status: body.status || 'draft',
        recordedById: request.principal!.id,
      },
      include: await visitInclude(),
    });
    await writeAudit(request, { action: 'create', resourceType: 'visit', resourceId: record.id, newValue: { patientId: body.patientId, visitNumber: body.visitNumber } });
    response.status(201).json({ data: visitResponse(record) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'This ANC visit number already exists for the patient.', 'duplicate_visit');
    }
    throw error;
  }
}));

router.patch('/:id', authorize('edit', 'visit'), validateBody(updateVisitSchema), asyncHandler(async (request, response) => {
  const current = await prisma.aNCVisit.findUnique({ where: { id: request.params.id }, include: await visitInclude() });
  if (!current) throw new HttpError(404, 'Visit not found.', 'not_found');
  await ensureVisitAccess(request, current.patientId);
  const body = request.body as z.infer<typeof updateVisitSchema>;

  const doctorOnly =
    body.abdominalExam !== undefined ||
    body.otherPhysicalExam !== undefined ||
    body.diagnosis !== undefined ||
    body.plansReferrals !== undefined ||
    body.endorsedByDoctor !== undefined;
  if (doctorOnly && request.principal!.role !== 'doctor') {
    throw new HttpError(403, 'Only doctors can update exam findings, diagnosis, plans, and endorsements.', 'forbidden');
  }
  if (body.endorsedByDoctor !== undefined && current.status !== 'completed') {
    throw new HttpError(400, 'Only completed visits can be endorsed.', 'invalid_visit_status');
  }

  const clinicalSectionsChanged =
    body.abdominalExam !== undefined ||
    body.otherPhysicalExam !== undefined ||
    body.diagnosis !== undefined ||
    body.plansReferrals !== undefined;
  const reopening = current.status === 'endorsed' && clinicalSectionsChanged;
  const nextStatus = reopening ? 'completed' : body.status;

  await prisma.$transaction(async (transaction) => {
    await transaction.aNCVisit.update({
      where: { id: current.id },
      data: {
        ...(body.dateOfConsult !== undefined ? { dateOfConsult: new Date(body.dateOfConsult) } : {}),
        ...(body.aogByLmp !== undefined ? { aogByLmp: body.aogByLmp } : {}),
        ...(body.aogByUtz !== undefined ? { aogByUtz: body.aogByUtz } : {}),
        ...(nextStatus !== undefined ? { status: nextStatus } : {}),
        ...(reopening ? { endorsedByDoctorId: null, endorsement: Prisma.DbNull } : {}),
      },
    });

    if (body.vitalSigns !== undefined || body.generalSurvey !== undefined) {
      const existing = jsonObject(current.vitals?.data) || {};
      const vitalsData = {
        ...existing,
        ...(body.generalSurvey !== undefined ? { generalSurvey: body.generalSurvey } : {}),
        ...(body.vitalSigns !== undefined ? { vitalSigns: body.vitalSigns } : {}),
      } as Prisma.InputJsonValue;
      await transaction.visitVitals.upsert({
        where: { visitId: current.id },
        create: {
          visitId: current.id,
          data: vitalsData,
        },
        update: {
          data: vitalsData,
        },
      });
    }

    if (body.anthropometrics !== undefined) {
      const anth = body.anthropometrics;
      await transaction.anthropometrics.upsert({
        where: { visitId: current.id },
        create: {
          visitId: current.id,
          height: typeof anth.height === 'number' ? anth.height : null,
          prePregnancyWeight: typeof anth.prePregnancyWeight === 'number' ? anth.prePregnancyWeight : null,
          currentWeight: typeof anth.currentWeight === 'number' ? anth.currentWeight : null,
          bmi: typeof anth.currentBmi === 'number' ? anth.currentBmi : null,
          data: anth as Prisma.InputJsonValue,
        },
        update: {
          height: typeof anth.height === 'number' ? anth.height : null,
          prePregnancyWeight: typeof anth.prePregnancyWeight === 'number' ? anth.prePregnancyWeight : null,
          currentWeight: typeof anth.currentWeight === 'number' ? anth.currentWeight : null,
          bmi: typeof anth.currentBmi === 'number' ? anth.currentBmi : null,
          data: anth as Prisma.InputJsonValue,
        },
      });
    }

    if (body.obWarningSigns !== undefined) {
      await transaction.warningSigns.upsert({
        where: { visitId: current.id },
        create: { visitId: current.id, data: body.obWarningSigns as Prisma.InputJsonValue },
        update: { data: body.obWarningSigns as Prisma.InputJsonValue },
      });
    }
    if (body.reviewOfSystems !== undefined) {
      await transaction.reviewOfSystems.upsert({
        where: { visitId: current.id },
        create: { visitId: current.id, data: body.reviewOfSystems as Prisma.InputJsonValue },
        update: { data: body.reviewOfSystems as Prisma.InputJsonValue },
      });
    }
    if (body.abdominalExam !== undefined) {
      await transaction.abdominalExam.upsert({
        where: { visitId: current.id },
        create: { visitId: current.id, data: body.abdominalExam as Prisma.InputJsonValue },
        update: { data: body.abdominalExam as Prisma.InputJsonValue },
      });
    }
    if (body.otherPhysicalExam !== undefined) {
      await transaction.physicalExam.upsert({
        where: { visitId: current.id },
        create: { visitId: current.id, data: body.otherPhysicalExam as Prisma.InputJsonValue },
        update: { data: body.otherPhysicalExam as Prisma.InputJsonValue },
      });
    }
    if (body.diagnosis !== undefined) {
      const diagnosis = body.diagnosis;
      const detected = detectHighRiskFactors(
        body.obWarningSigns as Record<string, unknown> | undefined ||
          jsonObject(current.warningSigns?.data),
        body.reviewOfSystems as Record<string, unknown> | undefined ||
          jsonObject(current.reviewOfSystems?.data),
        body.anthropometrics as Record<string, unknown> | undefined ||
          jsonObject(current.anthropometrics?.data),
        body.abdominalExam as Record<string, unknown> | undefined ||
          jsonObject(current.abdominalExam?.data),
      );
      const manualFactors = Array.isArray(diagnosis.highRiskFactors)
        ? diagnosis.highRiskFactors.filter((item): item is string => typeof item === 'string')
        : [];
      const allFactors = [...new Set([...detected, ...manualFactors])];
      const riskIsHigh = diagnosis.riskClassification === 'high_risk' || allFactors.length > 0;
      const diagnosisData = {
        ...diagnosis,
        highRiskFactors: allFactors,
      };
      await transaction.diagnosis.upsert({
        where: { visitId: current.id },
        create: {
          visitId: current.id,
          riskLevel: riskIsHigh ? 'high' : 'low',
          diagnosis: typeof diagnosis.diagnosisText === 'string' ? diagnosis.diagnosisText : null,
          overrideReason: diagnosis.doctorOverride ? 'Doctor override' : null,
          data: diagnosisData as Prisma.InputJsonValue,
        },
        update: {
          riskLevel: riskIsHigh ? 'high' : 'low',
          diagnosis: typeof diagnosis.diagnosisText === 'string' ? diagnosis.diagnosisText : null,
          overrideReason: diagnosis.doctorOverride ? 'Doctor override' : null,
          data: diagnosisData as Prisma.InputJsonValue,
        },
      });
    }
    if (body.plansReferrals !== undefined) {
      await transaction.planReferral.deleteMany({ where: { visitId: current.id } });
      const plans = body.plansReferrals;
      const records: Array<{ category: string; details: Prisma.InputJsonValue }> = [
        { category: 'labs', details: { items: plans.labsNeeded || [] } },
        { category: 'medications', details: { items: plans.medications || [] } },
        { category: 'referrals', details: { items: plans.referrals || [] } },
        { category: 'instructions', details: { text: plans.specialInstructions || '' } },
        { category: 'follow_up', details: { text: plans.followUpSchedule || '' } },
      ];
      await transaction.planReferral.createMany({
        data: records.map((plan) => ({ visitId: current.id, category: plan.category, details: plan.details })),
      });
    }
    if (body.seenByHcw !== undefined) {
      await transaction.aNCVisit.update({
        where: { id: current.id },
        data: { seenByHcwId: request.principal!.id, seenByHcw: body.seenByHcw as Prisma.InputJsonValue },
      });
    }
    if (body.endorsedByDoctor !== undefined) {
      await transaction.aNCVisit.update({
        where: { id: current.id },
        data: { endorsedByDoctorId: request.principal!.id, endorsement: body.endorsedByDoctor as Prisma.InputJsonValue, status: 'endorsed' },
      });
    }
  });

  const record = await prisma.aNCVisit.findUnique({ where: { id: current.id }, include: await visitInclude() });
  await writeAudit(request, {
    action: 'update',
    resourceType: 'visit',
    resourceId: current.id,
    oldValue: { status: current.status },
    newValue: { status: record?.status, updatedFields: Object.keys(body) },
  });
  response.json({ data: visitResponse(record) });
}));

export default router;
