import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { writeAudit } from '../audit.js';
import { prisma } from '../db.js';
import { asyncHandler, HttpError } from '../http.js';
import { authorize, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();
const settingsSchema = z.object({
  values: z.record(z.string(), z.unknown()).refine((value) => Object.keys(value).length > 0, 'At least one setting is required.'),
});

router.use(requireAuth);

router.get('/', authorize('view', 'settings'), asyncHandler(async (_request, response) => {
  const records = await prisma.setting.findMany({ orderBy: { key: 'asc' } });
  response.json({ data: Object.fromEntries(records.map((record) => [record.key, record.value])) });
}));

router.patch('/', authorize('edit', 'settings'), validateBody(settingsSchema), asyncHandler(async (request, response) => {
  const { values } = request.body as z.infer<typeof settingsSchema>;
  await prisma.$transaction(async (transaction) => {
    for (const [key, value] of Object.entries(values)) {
      await transaction.setting.upsert({
        where: { key },
        create: {
          key,
          value: value as Prisma.InputJsonValue,
          updatedById: request.principal!.id,
        },
        update: {
          value: value as Prisma.InputJsonValue,
          updatedById: request.principal!.id,
        },
      });
    }
  });
  await writeAudit(request, {
    action: 'update',
    resourceType: 'settings',
    newValue: Object.keys(values),
  });
  response.json({ success: true });
}));

router.get('/:key', authorize('view', 'settings'), asyncHandler(async (request, response) => {
  const setting = await prisma.setting.findUnique({ where: { key: request.params.key } });
  if (!setting) throw new HttpError(404, 'Setting not found.', 'not_found');
  response.json({ key: setting.key, value: setting.value });
}));

export default router;
