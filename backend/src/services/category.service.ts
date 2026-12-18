import { TransactionType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';

const DEFAULT_EXPENSE_CATS = [
  { name: 'Food & Dining', color: '#EF4444', icon: 'utensils' },
  { name: 'Transportation', color: '#3B82F6', icon: 'car' },
  { name: 'Shopping', color: '#8B5CF6', icon: 'shopping-bag' },
  { name: 'Entertainment', color: '#EC4899', icon: 'film' },
  { name: 'Healthcare', color: '#10B981', icon: 'heart-pulse' },
  { name: 'Education', color: '#F59E0B', icon: 'graduation-cap' },
  { name: 'Housing', color: '#6366F1', icon: 'home' },
  { name: 'Utilities', color: '#06B6D4', icon: 'zap' },
  { name: 'Travel', color: '#14B8A6', icon: 'plane' },
  { name: 'Personal Care', color: '#F97316', icon: 'sparkles' },
  { name: 'Subscriptions', color: '#A855F7', icon: 'repeat' },
  { name: 'Other', color: '#64748B', icon: 'tag' },
] as const;

const DEFAULT_INCOME_CATS = [
  { name: 'Salary', color: '#10B981', icon: 'briefcase' },
  { name: 'Freelance', color: '#6366F1', icon: 'laptop' },
  { name: 'Refunds & Cashback', color: '#14B8A6', icon: 'rotate-ccw' },
  { name: 'Other Income', color: '#3B82F6', icon: 'wallet' },
] as const;

export async function listCategories(userId: string) {
  let categories = await prisma.category.findMany({
    where: { OR: [{ userId: null }, { userId }] },
    orderBy: [{ isDefault: 'desc' }, { type: 'asc' }, { name: 'asc' }],
  });

  // Auto-bootstrap default categories on a fresh cloud Postgres database
  if (!categories.some((c) => c.isDefault)) {
    for (const c of DEFAULT_EXPENSE_CATS) {
      await prisma.category.create({
        data: { userId: null, name: c.name, type: TransactionType.EXPENSE, color: c.color, icon: c.icon, isDefault: true },
      }).catch(() => undefined);
    }
    for (const c of DEFAULT_INCOME_CATS) {
      await prisma.category.create({
        data: { userId: null, name: c.name, type: TransactionType.INCOME, color: c.color, icon: c.icon, isDefault: true },
      }).catch(() => undefined);
    }
    categories = await prisma.category.findMany({
      where: { OR: [{ userId: null }, { userId }] },
      orderBy: [{ isDefault: 'desc' }, { type: 'asc' }, { name: 'asc' }],
    });
  }

  return categories;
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
