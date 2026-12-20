import { Router } from 'express';
import { prisma } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', asyncHandler(async (request, response) => {
  const recipientId = request.principal!.id;
  const [notifications, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({
      where: { recipientId },
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        targetPath: true,
        patientId: true,
        visitId: true,
        createdAt: true,
        readAt: true,
      },
    }),
    prisma.notification.count({ where: { recipientId, readAt: null } }),
  ]);
  response.json({ data: { notifications, unreadCount } });
}));

router.patch('/:id/read', asyncHandler(async (request, response) => {
  const recipientId = request.principal!.id;
  const notification = await prisma.notification.findFirst({
    where: { id: request.params.id, recipientId },
    select: { id: true, readAt: true },
  });
  if (!notification) throw new HttpError(404, 'Notification not found.', 'not_found');

  if (!notification.readAt) {
    await prisma.notification.updateMany({
      where: { id: notification.id, recipientId, readAt: null },
      data: { readAt: new Date() },
    });
  }

  const updatedNotification = await prisma.notification.findFirst({
    where: { id: notification.id, recipientId },
    select: {
      id: true,
      type: true,
      title: true,
      message: true,
      targetPath: true,
      patientId: true,
      visitId: true,
      createdAt: true,
      readAt: true,
    },
  });
  if (!updatedNotification) throw new HttpError(404, 'Notification not found.', 'not_found');
  response.json({ data: updatedNotification });
}));

export default router;
