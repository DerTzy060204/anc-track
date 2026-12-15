-- CreateTable
CREATE TABLE "Facility" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "address" TEXT,
    "city" TEXT,
    "province" TEXT,
    "zipCode" TEXT,
    "contactNumber" TEXT,
    "email" TEXT,
    "level" TEXT,
    "philHealthStatus" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "facilityId" TEXT,
    "licenseNumber" TEXT,
    "ptrNumber" TEXT,
    "avatar" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "lastLoginAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "User_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "refreshTokenHash" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "revokedAt" DATETIME,
    "lastActivityAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userAgent" TEXT,
    "ipAddress" TEXT,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Patient" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientNumber" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "surname" TEXT NOT NULL,
    "contactNumber" TEXT,
    "birthday" DATETIME NOT NULL,
    "info" JSONB NOT NULL,
    "consentGivenAt" DATETIME,
    "consentVersion" TEXT,
    "linkedUserId" TEXT,
    "facilityId" TEXT,
    "createdById" TEXT,
    "deletedAt" DATETIME,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Patient_linkedUserId_fkey" FOREIGN KEY ("linkedUserId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Patient_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Patient_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SpouseGuardian" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "relationshipType" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    CONSTRAINT "SpouseGuardian_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ObGyneHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ObGyneHistory_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ObstetricHistoryEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "obGyneHistoryId" TEXT NOT NULL,
    "gravidaNumber" INTEGER NOT NULL,
    "year" INTEGER,
    "placeOfDelivery" TEXT,
    "typeOfDelivery" TEXT,
    "birthAttendant" TEXT,
    "birthWeight" REAL,
    "complicationsDetails" TEXT,
    "data" JSONB,
    CONSTRAINT "ObstetricHistoryEntry_obGyneHistoryId_fkey" FOREIGN KEY ("obGyneHistoryId") REFERENCES "ObGyneHistory" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AncillaryHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "personalSocial" JSONB NOT NULL,
    "familyHistory" JSONB NOT NULL,
    "pastMedicalHistory" JSONB NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AncillaryHistory_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ANCVisit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "visitNumber" INTEGER NOT NULL,
    "dateOfConsult" DATETIME NOT NULL,
    "aogByLmp" REAL NOT NULL,
    "aogByUtz" REAL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "recordedById" TEXT,
    "seenByHcwId" TEXT,
    "endorsedByDoctorId" TEXT,
    "seenByHcw" JSONB,
    "endorsement" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ANCVisit_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ANCVisit_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ANCVisit_seenByHcwId_fkey" FOREIGN KEY ("seenByHcwId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ANCVisit_endorsedByDoctorId_fkey" FOREIGN KEY ("endorsedByDoctorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VisitVitals" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "visitId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    CONSTRAINT "VisitVitals_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ANCVisit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Anthropometrics" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "visitId" TEXT NOT NULL,
    "height" REAL,
    "prePregnancyWeight" REAL,
    "currentWeight" REAL,
    "bmi" REAL,
    "data" JSONB,
    CONSTRAINT "Anthropometrics_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ANCVisit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WarningSigns" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "visitId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    CONSTRAINT "WarningSigns_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ANCVisit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReviewOfSystems" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "visitId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    CONSTRAINT "ReviewOfSystems_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ANCVisit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AbdominalExam" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "visitId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    CONSTRAINT "AbdominalExam_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ANCVisit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PhysicalExam" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "visitId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    CONSTRAINT "PhysicalExam_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ANCVisit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Diagnosis" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "visitId" TEXT NOT NULL,
    "riskLevel" TEXT NOT NULL,
    "diagnosis" TEXT,
    "overrideReason" TEXT,
    "data" JSONB,
    CONSTRAINT "Diagnosis_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ANCVisit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlanReferral" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "visitId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PlanReferral_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ANCVisit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LabResult" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "visitId" TEXT,
    "visitNumber" INTEGER NOT NULL,
    "testType" TEXT NOT NULL,
    "testName" TEXT NOT NULL,
    "value" TEXT,
    "unit" TEXT,
    "referenceRange" TEXT,
    "isAbnormal" BOOLEAN NOT NULL DEFAULT false,
    "dateDone" DATETIME,
    "notes" TEXT,
    "performedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "LabResult_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LabResult_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ANCVisit" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LabAttachment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "labResultId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "uploadedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uploadedById" TEXT,
    CONSTRAINT "LabAttachment_labResultId_fkey" FOREIGN KEY ("labResultId") REFERENCES "LabResult" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BirthPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BirthPlan_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "recipientId" TEXT NOT NULL,
    "patientId" TEXT,
    "visitId" TEXT,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "targetPath" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" DATETIME,
    CONSTRAINT "Notification_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Notification_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Notification_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "ANCVisit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "userName" TEXT NOT NULL,
    "userRole" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceId" TEXT,
    "oldValue" JSONB,
    "newValue" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Setting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedById" TEXT,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Setting_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Facility_code_key" ON "Facility"("code");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_facilityId_idx" ON "User"("facilityId");

-- CreateIndex
CREATE INDEX "User_role_isActive_idx" ON "User"("role", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Session_refreshTokenHash_key" ON "Session"("refreshTokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_expiresAt_idx" ON "Session"("userId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Patient_patientNumber_key" ON "Patient"("patientNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Patient_linkedUserId_key" ON "Patient"("linkedUserId");

-- CreateIndex
CREATE INDEX "Patient_surname_firstName_idx" ON "Patient"("surname", "firstName");

-- CreateIndex
CREATE INDEX "Patient_contactNumber_idx" ON "Patient"("contactNumber");

-- CreateIndex
CREATE INDEX "Patient_deletedAt_idx" ON "Patient"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SpouseGuardian_patientId_key" ON "SpouseGuardian"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "ObGyneHistory_patientId_key" ON "ObGyneHistory"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "ObstetricHistoryEntry_obGyneHistoryId_gravidaNumber_key" ON "ObstetricHistoryEntry"("obGyneHistoryId", "gravidaNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AncillaryHistory_patientId_key" ON "AncillaryHistory"("patientId");

-- CreateIndex
CREATE INDEX "ANCVisit_dateOfConsult_idx" ON "ANCVisit"("dateOfConsult");

-- CreateIndex
CREATE INDEX "ANCVisit_status_idx" ON "ANCVisit"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ANCVisit_patientId_visitNumber_key" ON "ANCVisit"("patientId", "visitNumber");

-- CreateIndex
CREATE UNIQUE INDEX "VisitVitals_visitId_key" ON "VisitVitals"("visitId");

-- CreateIndex
CREATE UNIQUE INDEX "Anthropometrics_visitId_key" ON "Anthropometrics"("visitId");

-- CreateIndex
CREATE UNIQUE INDEX "WarningSigns_visitId_key" ON "WarningSigns"("visitId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewOfSystems_visitId_key" ON "ReviewOfSystems"("visitId");

-- CreateIndex
CREATE UNIQUE INDEX "AbdominalExam_visitId_key" ON "AbdominalExam"("visitId");

-- CreateIndex
CREATE UNIQUE INDEX "PhysicalExam_visitId_key" ON "PhysicalExam"("visitId");

-- CreateIndex
CREATE UNIQUE INDEX "Diagnosis_visitId_key" ON "Diagnosis"("visitId");

-- CreateIndex
CREATE INDEX "PlanReferral_visitId_idx" ON "PlanReferral"("visitId");

-- CreateIndex
CREATE INDEX "LabResult_patientId_visitNumber_idx" ON "LabResult"("patientId", "visitNumber");

-- CreateIndex
CREATE INDEX "LabResult_testType_isAbnormal_idx" ON "LabResult"("testType", "isAbnormal");

-- CreateIndex
CREATE UNIQUE INDEX "LabAttachment_labResultId_key" ON "LabAttachment"("labResultId");

-- CreateIndex
CREATE UNIQUE INDEX "LabAttachment_storageKey_key" ON "LabAttachment"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "BirthPlan_patientId_key" ON "BirthPlan"("patientId");

-- CreateIndex
CREATE INDEX "Notification_recipientId_readAt_createdAt_idx" ON "Notification"("recipientId", "readAt", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_timestamp_idx" ON "AuditLog"("timestamp");

-- CreateIndex
CREATE INDEX "AuditLog_userId_timestamp_idx" ON "AuditLog"("userId", "timestamp");

-- CreateIndex
CREATE INDEX "AuditLog_resourceType_resourceId_idx" ON "AuditLog"("resourceType", "resourceId");

-- CreateIndex
CREATE UNIQUE INDEX "Setting_key_key" ON "Setting"("key");
