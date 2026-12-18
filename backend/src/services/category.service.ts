import { TransactionType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';

export async function listCategories(userId: string) {
  return prisma.category.findMany({
    where: { OR: [{ userId: null }, { userId }] },
    orderBy: [{ isDefault: 'desc' }, { type: 'asc' }, { name: 'asc' }],
  });
}

export async function createCategory(
  userId: string,
  input: { name: string; type: TransactionType; color: string; icon: string },
) {
  const existing = await prisma.category.findFirst({
    where: {
      name: { equals: input.name, mode: 'insensitive' },
      type: input.type,
      OR: [{ userId }, { userId: null }],
    },
  });

  if (existing) {
    throw new AppError('A category with this name and type already exists.', 409, 'CATEGORY_EXISTS');
  }

  return prisma.category.create({
    data: {
      userId,
      name: input.name,
      type: input.type,
      color: input.color,
      icon: input.icon,
      isDefault: false,
    },
  });
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  input: { name?: string; type?: TransactionType; color?: string; icon?: string },
) {
  const existing = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!existing) {
    throw new AppError('Category not found.', 404, 'CATEGORY_NOT_FOUND');
  }
  if (existing.isDefault || existing.userId !== userId) {
    throw new AppError('Default or system categories cannot be modified.', 403, 'FORBIDDEN');
  }

  return prisma.category.update({
    where: { id: categoryId },
    data: input,
  });
}

export async function deleteCategory(userId: string, categoryId: string) {
  const existing = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!existing) {
    throw new AppError('Category not found.', 404, 'CATEGORY_NOT_FOUND');
  }
  if (existing.isDefault || existing.userId !== userId) {
    throw new AppError('Default or system categories cannot be deleted.', 403, 'FORBIDDEN');
  }

  const txCount = await prisma.transaction.count({ where: { userId, categoryId } });
  if (txCount > 0) {
    throw new AppError(
      'Cannot delete category because it is referenced by existing transactions.',
      409,
      'CATEGORY_IN_USE',
    );
  }

  await prisma.category.delete({ where: { id: categoryId } });
}
