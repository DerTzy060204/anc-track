import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const passwordsByRole = {
  admin: process.env.SEED_ADMIN_PASSWORD,
  doctor: process.env.SEED_DOCTOR_PASSWORD,
  healthcare_worker: process.env.SEED_HCW_PASSWORD,
  lab_staff: process.env.SEED_LAB_PASSWORD,
  patient: process.env.SEED_PATIENT_PASSWORD,
} as const;
const passwordEnvNames: Record<keyof typeof passwordsByRole, string> = {
  admin: 'SEED_ADMIN_PASSWORD',
  doctor: 'SEED_DOCTOR_PASSWORD',
  healthcare_worker: 'SEED_HCW_PASSWORD',
  lab_staff: 'SEED_LAB_PASSWORD',
  patient: 'SEED_PATIENT_PASSWORD',
};

function passwordForRole(role: keyof typeof passwordsByRole): string {
  const password = passwordsByRole[role];
  if (
    !password ||
    password.length < 12 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^A-Za-z0-9]/.test(password) ||
    password.startsWith('replace-with-')
  ) {
    throw new Error(
      `${passwordEnvNames[role]} in .env must be at least 12 characters and include lowercase, uppercase, a number, and a symbol. Replace the example value.`,
    );
  }
  return password;
}

const seedRoles = ['admin', 'doctor', 'healthcare_worker', 'lab_staff', 'patient'] as const;
const seedPasswords = seedRoles.map(passwordForRole);
if (new Set(seedPasswords).size !== seedPasswords.length) {
  throw new Error('Each SEED_*_PASSWORD in .env must be different.');
}

const facilityData = {
  name: 'ANC-Track Primary Care Facility',
  code: 'ANC-TRACK-PHC',
  address: 'Facility address to be configured',
  city: 'To be configured',
  province: 'To be configured',
  level: 'Primary care',
  isActive: true,
};

async function seed() {
  const facility = await prisma.facility.upsert({
    where: { code: facilityData.code },
    create: facilityData,
    update: facilityData,
  });

  const patientInfo = [
    {
      patientNumber: 'ANC-DEV-0001',
      firstName: 'Maria Clara',
      surname: 'Santos',
      birthday: new Date('1998-04-15T00:00:00.000Z'),
      contactNumber: '000-000-0001',
      info: {
        sex: 'female',
        civilStatus: 'married',
        address: { barangay: 'Development Sample', city: 'Sample City', province: 'Sample Province' },
        lmp: new Date(Date.now() - 10 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
    },
    {
      patientNumber: 'ANC-DEV-0002',
      firstName: 'Sofia Elena',
      surname: 'Reyes',
      birthday: new Date('1988-09-10T00:00:00.000Z'),
      contactNumber: '000-000-0002',
      info: {
        sex: 'female',
        civilStatus: 'married',
        address: { barangay: 'Development Sample', city: 'Sample City', province: 'Sample Province' },
        lmp: new Date(Date.now() - 31 * 7 * 24 * 60 * 60 * 1000).toISOString(),
        obstetricRisk: 'high',
      },
    },
    {
      patientNumber: 'ANC-DEV-0003',
      firstName: 'Ana Rose',
      surname: 'Garcia',
      birthday: new Date('2000-02-20T00:00:00.000Z'),
      contactNumber: '000-000-0003',
      info: {
        sex: 'female',
        civilStatus: 'single',
        address: { barangay: 'Development Sample', city: 'Sample City', province: 'Sample Province' },
        lmp: new Date(Date.now() - 25 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
    },
  ];

  const patients = [];
  for (const data of patientInfo) {
    const patient = await prisma.patient.upsert({
      where: { patientNumber: data.patientNumber },
      create: {
        ...data,
        info: data.info as Prisma.InputJsonValue,
        consentGivenAt: new Date(),
        consentVersion: 'seed-v1',
        facilityId: facility.id,
      },
      update: {
        ...data,
        info: data.info as Prisma.InputJsonValue,
        facilityId: facility.id,
        deletedAt: null,
      },
    });
    patients.push(patient);
  }

  const accountSeeds = [
    { email: 'admin@anc-track.local', name: 'System Administrator', role: 'admin' },
    { email: 'doctor@anc-track.local', name: 'ANC Doctor', role: 'doctor' },
    { email: 'healthworker@anc-track.local', name: 'Healthcare Worker', role: 'healthcare_worker' },
    { email: 'lab@anc-track.local', name: 'Laboratory Staff', role: 'lab_staff' },
    { email: 'patient@anc-track.local', name: 'Maria Clara Santos', role: 'patient' },
  ] as const;
  for (const account of accountSeeds) {
    const passwordHash = await bcrypt.hash(passwordForRole(account.role), 12);
    const user = await prisma.user.upsert({
      where: { email: account.email },
      create: {
        ...account,
        passwordHash,
        facilityId: facility.id,
        isActive: true,
        mustChangePassword: true,
        ...(account.role === 'patient' ? { patientProfile: { connect: { id: patients[0].id } } } : {}),
      },
      update: {
        ...account,
        passwordHash,
        facilityId: facility.id,
        isActive: true,
        mustChangePassword: true,
        ...(account.role === 'patient' ? { patientProfile: { connect: { id: patients[0].id } } } : {}),
      },
    });
    await prisma.session.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  await prisma.aNCVisit.upsert({
    where: { patientId_visitNumber: { patientId: patients[0].id, visitNumber: 1 } },
    create: {
      patientId: patients[0].id,
      visitNumber: 1,
      dateOfConsult: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      aogByLmp: 10,
      status: 'completed',
      diagnosis: {
        create: {
          riskLevel: 'low',
          diagnosis: 'Routine antenatal follow-up',
        },
      },
    },
    update: { status: 'completed', aogByLmp: 10 },
  });

  const highRiskVisitDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  await prisma.aNCVisit.upsert({
    where: { patientId_visitNumber: { patientId: patients[1].id, visitNumber: 1 } },
    create: {
      patientId: patients[1].id,
      visitNumber: 1,
      dateOfConsult: highRiskVisitDate,
      aogByLmp: 31,
      status: 'completed',
      warningSigns: {
        create: {
          data: { severeHeadache: true, blurredVision: true, elevatedBloodPressure: true },
        },
      },
      diagnosis: {
        create: {
          riskLevel: 'high',
          diagnosis: 'High-risk pregnancy requiring clinical follow-up',
        },
      },
    },
    update: { status: 'completed', aogByLmp: 31 },
  });

  const midPregnancyVisit = await prisma.aNCVisit.upsert({
    where: { patientId_visitNumber: { patientId: patients[2].id, visitNumber: 3 } },
    create: {
      patientId: patients[2].id,
      visitNumber: 3,
      dateOfConsult: new Date(Date.now() - 24 * 60 * 60 * 1000),
      aogByLmp: 25,
      status: 'completed',
    },
    update: { status: 'completed', aogByLmp: 25 },
  });
  await prisma.labResult.upsert({
    where: { id: 'seed-mid-pregnancy-hemoglobin' },
    create: {
      id: 'seed-mid-pregnancy-hemoglobin',
      patientId: patients[2].id,
      visitId: midPregnancyVisit.id,
      visitNumber: 3,
      testType: 'blood',
      testName: 'Hemoglobin',
      value: '11.4',
      unit: 'g/dL',
      referenceRange: '11.0-14.0',
      isAbnormal: false,
      dateDone: new Date(Date.now() - 24 * 60 * 60 * 1000),
    },
    update: {
      patientId: patients[2].id,
      visitId: midPregnancyVisit.id,
      visitNumber: 3,
      value: '11.4',
      isAbnormal: false,
    },
  });

  console.log('Seeded development facility, five role accounts, and three sample patient records.');
}

seed()
  .catch((error: unknown) => {
    console.error('Database seed failed.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
