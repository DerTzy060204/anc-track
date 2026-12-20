import { Prisma } from '@prisma/client';
import { prisma } from './db.js';

export async function invalidatePasswordResetTokens(userId: string): Promise<void> {
  const resetTokens = prisma.passwordResetToken;
  if (!resetTokens) {
    console.warn('Password reset token storage is unavailable; regenerate the Prisma client and restart the API.');
    return;
  }

  try {
    await resetTokens.deleteMany({ where: { userId } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2021') {
      console.warn('Password reset token table is missing; run npm run db:migrate to enable password reset links.');
      return;
    }
    throw error;
  }
}
