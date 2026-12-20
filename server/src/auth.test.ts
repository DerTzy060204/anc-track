import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';

const mocks = vi.hoisted(() => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
    },
    passwordResetToken: {
      findUnique: vi.fn(),
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
    session: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    patient: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
    },
    notification: {
      findMany: vi.fn(),
      count: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
  passwordResetEmail: {
    isConfigured: vi.fn(),
    send: vi.fn(),
  },
}));

vi.mock('./db.js', () => ({ prisma: mocks.prisma }));
vi.mock('./passwordResetEmail.js', () => ({
  isPasswordResetEmailConfigured: mocks.passwordResetEmail.isConfigured,
  sendPasswordResetEmail: mocks.passwordResetEmail.send,
}));

process.env.JWT_ACCESS_SECRET = 'test-secret-with-more-than-thirty-two-characters';

const { default: app } = await import('./app.js');

describe('authentication and role access', () => {
  let admin: Record<string, unknown>;
  let patient: Record<string, unknown>;
  let activeUser: Record<string, unknown>;
  let activeSession: Record<string, unknown>;
  let passwordHash: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    passwordHash = await bcrypt.hash('SeedTest-2026-Verify!', 4);
    admin = {
      id: 'admin-id',
      email: 'admin@example.test',
      name: 'Test Admin',
      role: 'admin',
      passwordHash,
      facilityId: null,
      licenseNumber: null,
      ptrNumber: null,
      avatar: null,
      isActive: true,
      mustChangePassword: false,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      patientProfile: null,
    };
    patient = {
      ...admin,
      id: 'patient-user-id',
      email: 'patient@example.test',
      name: 'Test Patient',
      role: 'patient',
      patientProfile: { id: 'patient-owned-id' },
    };
    activeUser = admin;
    activeSession = {
      id: 'test-session',
      userId: 'admin-id',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      lastActivityAt: new Date(),
      user: admin,
    };

    mocks.prisma.user.findUnique.mockImplementation(async ({ where }: { where: { id?: string; email?: string } }) => {
      if (where.email === admin.email) return admin;
      if (where.email === patient.email) return patient;
      if (where.id === 'other-admin-id') return { ...admin, id: 'other-admin-id' };
      return where.id === activeUser.id ? activeUser : null;
    });
    mocks.prisma.user.update.mockImplementation(async ({
      where,
      data,
    }: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => {
      activeUser = { ...activeUser, ...data, id: where.id };
      return activeUser;
    });
    mocks.prisma.session.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => {
      activeUser = data.userId === patient.id ? patient : admin;
      activeSession = {
        ...data,
        id: `session-${activeUser.id}`,
        userId: activeUser.id,
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: null,
        lastActivityAt: new Date(),
        user: activeUser,
      };
      return activeSession;
    });
    mocks.prisma.session.findFirst.mockImplementation(async () => ({
      ...activeSession,
      lastActivityAt: new Date(),
      user: {
        ...activeUser,
        patientProfile: activeUser.role === 'patient' ? patient.patientProfile : null,
      },
    }));
    mocks.prisma.session.update.mockResolvedValue(activeSession);
    mocks.prisma.session.updateMany.mockResolvedValue({ count: 0 });
    mocks.prisma.passwordResetToken.findUnique.mockResolvedValue(null);
    mocks.prisma.passwordResetToken.create.mockResolvedValue({});
    mocks.prisma.passwordResetToken.deleteMany.mockResolvedValue({ count: 1 });
    mocks.prisma.auditLog.create.mockResolvedValue({});
    mocks.prisma.notification.findMany.mockResolvedValue([]);
    mocks.prisma.notification.count.mockResolvedValue(0);
    mocks.prisma.notification.findFirst.mockResolvedValue(null);
    mocks.prisma.notification.updateMany.mockResolvedValue({ count: 1 });
    mocks.prisma.user.count.mockResolvedValue(1);
    mocks.prisma.user.findMany.mockResolvedValue([admin]);
    mocks.prisma.$transaction.mockImplementation((operation: Promise<unknown>[] | ((transaction: unknown) => Promise<unknown>)) => {
      if (typeof operation === 'function') {
        return operation({
          passwordResetToken: mocks.prisma.passwordResetToken,
          user: mocks.prisma.user,
          session: mocks.prisma.session,
        });
      }
      return Promise.all(operation);
    });
    mocks.passwordResetEmail.isConfigured.mockReturnValue(true);
    mocks.passwordResetEmail.send.mockResolvedValue(undefined);
    mocks.prisma.patient.findFirst.mockImplementation(async ({ where }: { where: { id: string } }) => ({
      id: where.id,
      patientNumber: 'ANC-TEST-1',
      firstName: 'Test',
      surname: 'Patient',
      birthday: new Date('2000-01-01'),
      info: {},
      consentGivenAt: new Date(),
      consentVersion: 'test',
      linkedUserId: patient.id,
      facilityId: null,
      createdById: null,
      deletedAt: null,
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      spouseGuardian: null,
      obGyneHistory: null,
      ancillaryHistory: null,
      visits: [],
      labResults: [],
      birthPlan: null,
    }));
  });

  async function login(email: string) {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'SeedTest-2026-Verify!' });
    expect(response.status).toBe(200);
    return response.body.accessToken as string;
  }

  it('rejects invalid credentials and unauthenticated access', async () => {
    mocks.prisma.user.findUnique.mockResolvedValueOnce(null);
    const invalid = await request(app).post('/api/auth/login').send({
      email: 'missing@example.test',
      password: 'wrong-password',
    });
    expect(invalid.status).toBe(401);

    const protectedResponse = await request(app).get('/api/users');
    expect(protectedResponse.status).toBe(401);
  });

  it('returns the same password-reset response for registered and unknown email addresses', async () => {
    const registered = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'admin@example.test' });
    const unknown = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'missing@example.test' });

    expect(registered.status).toBe(202);
    expect(unknown.status).toBe(202);
    expect(registered.body).toEqual(unknown.body);
    expect(registered.body.message).not.toContain('admin@example.test');
    expect(mocks.passwordResetEmail.send).toHaveBeenCalledTimes(1);
    expect(mocks.prisma.passwordResetToken.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: admin.id,
          expiresAt: expect.any(Date),
        }),
      }),
    );
    expect(mocks.prisma.passwordResetToken.create.mock.calls[0][0].data.tokenHash).not.toBe(
      mocks.passwordResetEmail.send.mock.calls[0][2],
    );
  });

  it('reports password recovery as unavailable when SMTP is not configured', async () => {
    mocks.passwordResetEmail.isConfigured.mockReturnValue(false);

    const response = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'admin@example.test' });

    expect(response.status).toBe(503);
    expect(response.body.code).toBe('email_delivery_unavailable');
    expect(mocks.prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('resets the password once and revokes existing sessions', async () => {
    const resetToken = {
      id: 'reset-token-id',
      userId: admin.id,
      expiresAt: new Date(Date.now() + 60_000),
      user: admin,
    };
    mocks.prisma.passwordResetToken.findUnique.mockResolvedValue(resetToken);

    const response = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'opaque-reset-token', newPassword: 'New-Strong-Password-2026!' });

    expect(response.status).toBe(200);
    expect(response.body.message).toContain('password has been reset');
    expect(mocks.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: admin.id },
        data: expect.objectContaining({ mustChangePassword: false }),
      }),
    );
    expect(mocks.prisma.session.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: admin.id, revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      }),
    );

    mocks.prisma.passwordResetToken.findUnique.mockResolvedValue(null);
    const reused = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'opaque-reset-token', newPassword: 'New-Strong-Password-2026!' });
    expect(reused.status).toBe(400);
    expect(reused.body.code).toBe('invalid_reset_token');
  });

  it('rejects expired password-reset links', async () => {
    mocks.prisma.passwordResetToken.findUnique.mockResolvedValue({
      id: 'expired-reset-token',
      userId: admin.id,
      expiresAt: new Date(Date.now() - 60_000),
      user: admin,
    });

    const response = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'expired-token', newPassword: 'New-Strong-Password-2026!' });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('invalid_reset_token');
    expect(mocks.prisma.user.update).not.toHaveBeenCalled();
  });

  it('allows administrators to list users', async () => {
    const token = await login('admin@example.test');
    const response = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
  });

  it('requires seeded accounts to change their password before accessing protected features', async () => {
    admin.mustChangePassword = true;
    const token = await login('admin@example.test');
    const headers = { Authorization: `Bearer ${token}` };

    const blocked = await request(app).get('/api/users').set(headers);
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe('password_change_required');

    const changed = await request(app)
      .post('/api/auth/change-password')
      .set(headers)
      .send({ newPassword: 'Updated-Password-2026!' });
    expect(changed.status).toBe(200);
    expect(changed.body.user.mustChangePassword).toBe(false);

    const allowed = await request(app).get('/api/users').set(headers);
    expect(allowed.status).toBe(200);
  });

  it('prevents deactivating the last active administrator', async () => {
    const token = await login('admin@example.test');
    const response = await request(app)
      .patch('/api/users/other-admin-id')
      .set('Authorization', `Bearer ${token}`)
      .send({ isActive: false });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('last_admin');
  });

  it('completes admin password updates if the optional reset-token table has not been migrated', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.prisma.passwordResetToken.deleteMany.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Password reset token table is missing.', {
        code: 'P2021',
        clientVersion: 'test',
      }),
    );
    const token = await login('admin@example.test');

    const response = await request(app)
      .patch('/api/users/other-admin-id')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: 'Admin-Updated-Password-2026!' });

    expect(response.status).toBe(200);
    expect(mocks.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ mustChangePassword: true }),
      }),
    );
    expect(warning).toHaveBeenCalledWith(expect.stringContaining('run npm run db:migrate'));
    warning.mockRestore();
  });

  it('blocks patient user management and access to another patient record', async () => {
    const token = await login('patient@example.test');
    const userManagement = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${token}`);
    expect(userManagement.status).toBe(403);

    const ownRecord = await request(app)
      .get('/api/patients/patient-owned-id')
      .set('Authorization', `Bearer ${token}`);
    expect(ownRecord.status).toBe(200);

    const otherRecord = await request(app)
      .get('/api/patients/another-patient-id')
      .set('Authorization', `Bearer ${token}`);
    expect(otherRecord.status).toBe(403);
  });

  it('lists only the signed-in user notifications and unread count', async () => {
    const token = await login('admin@example.test');
    const notification = {
      id: 'notice-1',
      type: 'lab_result',
      title: 'Lab result ready',
      message: 'A new result is available.',
      targetPath: '/patients/patient-1/annex-b',
      patientId: 'patient-1',
      visitId: null,
      createdAt: new Date(),
      readAt: null,
    };
    mocks.prisma.notification.findMany.mockResolvedValue([notification]);
    mocks.prisma.notification.count.mockResolvedValue(1);

    const response = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.notifications).toHaveLength(1);
    expect(response.body.data.unreadCount).toBe(1);
    expect(mocks.prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { recipientId: admin.id } }),
    );
  });

  it('marks a notification read only when it belongs to the signed-in user', async () => {
    const token = await login('admin@example.test');
    const notification = {
      id: 'notice-1',
      type: 'lab_result',
      title: 'Lab result ready',
      message: 'A new result is available.',
      targetPath: '/patients/patient-1/annex-b',
      patientId: 'patient-1',
      visitId: null,
      createdAt: new Date(),
      readAt: null,
    };
    mocks.prisma.notification.findFirst
      .mockResolvedValueOnce({ id: notification.id, readAt: null })
      .mockResolvedValueOnce({ ...notification, readAt: new Date() });

    const response = await request(app)
      .patch('/api/notifications/notice-1/read')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.readAt).toBeTruthy();
    expect(mocks.prisma.notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'notice-1', recipientId: admin.id, readAt: null } }),
    );

    mocks.prisma.notification.findFirst.mockResolvedValueOnce(null);
    const notOwned = await request(app)
      .patch('/api/notifications/notice-2/read')
      .set('Authorization', `Bearer ${token}`);
    expect(notOwned.status).toBe(404);
  });
});
