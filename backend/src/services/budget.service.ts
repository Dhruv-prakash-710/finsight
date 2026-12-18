import { TransactionType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';

export type BudgetAlertStatus = 'HEALTHY' | 'WARNING' | 'REACHED' | 'EXCEEDED';

export function evaluateBudgetStatus(spent: number, budgetAmount: number): {
  remaining: number;
  utilizationPercent: number;
  status: BudgetAlertStatus;
  alertMessage: string | null;
} {
  const utilizationPercent = budgetAmount > 0 ? Number(((spent / budgetAmount) * 100).toFixed(2)) : 0;
  const remaining = Number((budgetAmount - spent).toFixed(2));

  if (utilizationPercent > 100) {
    return {
      remaining,
      utilizationPercent,
      status: 'EXCEEDED',
      alertMessage: `Budget exceeded by ${Math.abs(remaining).toFixed(2)} (${utilizationPercent}%)`,
    };
  }
  if (utilizationPercent === 100) {
    return {
      remaining: 0,
      utilizationPercent: 100,
      status: 'REACHED',
      alertMessage: 'Budget limit reached (100% utilized)',
    };
  }
  if (utilizationPercent >= 80) {
    return {
      remaining,
      utilizationPercent,
      status: 'WARNING',
      alertMessage: `Approaching budget limit (${utilizationPercent}% utilized)`,
    };
  }
  return {
    remaining,
    utilizationPercent,
    status: 'HEALTHY',
    alertMessage: null,
  };
}

export async function listBudgetsWithProgress(userId: string, month: number, year: number) {
  const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const endDate = new Date(year, month, 0, 23, 59, 59, 999);

  const [budgets, expenses] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, month, year },
      include: { category: true },
      orderBy: [{ categoryId: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId,
        type: TransactionType.EXPENSE,
        transactionDate: { gte: startDate, lte: endDate },
      },
      _sum: { amount: true },
    }),
  ]);

  const spentByCategory = new Map<string, number>();
  let totalSpent = 0;
  for (const row of expenses) {
    const val = Number(row._sum.amount ?? 0);
    spentByCategory.set(row.categoryId, val);
    totalSpent += val;
  }

  return budgets.map((b) => {
    const budgetAmount = Number(b.amount);
    const spent = b.categoryId ? (spentByCategory.get(b.categoryId) ?? 0) : totalSpent;
    const progress = evaluateBudgetStatus(spent, budgetAmount);
    return {
      id: b.id,
      userId: b.userId,
      categoryId: b.categoryId,
      categoryName: b.category ? b.category.name : 'Overall Monthly Budget',
      categoryColor: b.category ? b.category.color : '#111827',
      month: b.month,
      year: b.year,
      amount: budgetAmount,
      spent: Number(spent.toFixed(2)),
      ...progress,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
    };
  });
}

export async function createBudget(
  userId: string,
  input: { categoryId?: string | null; month: number; year: number; amount: number },
) {
  const categoryId = input.categoryId ?? null;

  if (categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: categoryId, OR: [{ userId }, { userId: null }] },
    });
    if (!category) {
      throw new AppError('Category not found or inaccessible.', 404, 'CATEGORY_NOT_FOUND');
    }
    if (category.type !== TransactionType.EXPENSE) {
      throw new AppError('Budgets can only be set for expense categories.', 400, 'INVALID_CATEGORY_TYPE');
    }
  }

  const existing = await prisma.budget.findFirst({
    where: { userId, categoryId, month: input.month, year: input.year },
  });
  if (existing) {
    throw new AppError('A budget already exists for this category and month.', 409, 'BUDGET_EXISTS');
  }

  const created = await prisma.budget.create({
    data: {
      userId,
      categoryId,
      month: input.month,
      year: input.year,
      amount: input.amount.toFixed(2),
    },
  });

  const all = await listBudgetsWithProgress(userId, input.month, input.year);
  return all.find((b) => b.id === created.id)!;
}

export async function updateBudget(
  userId: string,
  budgetId: string,
  input: { amount?: number; month?: number; year?: number; categoryId?: string | null },
) {
  const existing = await prisma.budget.findUnique({ where: { id: budgetId } });
  if (!existing || existing.userId !== userId) {
    throw new AppError('Budget not found.', 404, 'BUDGET_NOT_FOUND');
  }

  if (input.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: input.categoryId, OR: [{ userId }, { userId: null }] },
    });
    if (!category) {
      throw new AppError('Category not found.', 404, 'CATEGORY_NOT_FOUND');
    }
  }

  const updated = await prisma.budget.update({
    where: { id: budgetId },
    data: {
      ...(input.amount !== undefined ? { amount: input.amount.toFixed(2) } : {}),
      ...(input.month !== undefined ? { month: input.month } : {}),
      ...(input.year !== undefined ? { year: input.year } : {}),
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
    },
  });

  const all = await listBudgetsWithProgress(userId, updated.month, updated.year);
  return all.find((b) => b.id === updated.id)!;
}

export async function deleteBudget(userId: string, budgetId: string) {
  const existing = await prisma.budget.findUnique({ where: { id: budgetId } });
  if (!existing || existing.userId !== userId) {
    throw new AppError('Budget not found.', 404, 'BUDGET_NOT_FOUND');
  }
  await prisma.budget.delete({ where: { id: budgetId } });
}
