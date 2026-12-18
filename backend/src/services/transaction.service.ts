import { PaymentMethod, Prisma, TransactionType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { requestAutoCategorization, triggerCategorizerRetrain } from './analyticsClient.service';

export function formatTransaction(tx: {
  id: string;
  userId: string;
  categoryId: string;
  title: string;
  amount: Prisma.Decimal;
  type: TransactionType;
  description: string | null;
  transactionDate: Date;
  paymentMethod: PaymentMethod;
  merchantName: string | null;
  aiPredictedCategory: string | null;
  aiConfidence: Prisma.Decimal | null;
  createdAt: Date;
  updatedAt: Date;
  category?: { id: string; name: string; color: string; icon: string; type: TransactionType };
}) {
  return {
    id: tx.id,
    userId: tx.userId,
    categoryId: tx.categoryId,
    category: tx.category ?? null,
    title: tx.title,
    amount: Number(tx.amount),
    type: tx.type,
    description: tx.description,
    transactionDate: tx.transactionDate,
    paymentMethod: tx.paymentMethod,
    merchantName: tx.merchantName,
    aiPredictedCategory: tx.aiPredictedCategory,
    aiConfidence: tx.aiConfidence !== null ? Number(tx.aiConfidence) : null,
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
  };
}

export async function listTransactions(
  userId: string,
  filters: {
    search?: string;
    categoryId?: string;
    type?: TransactionType;
    paymentMethod?: PaymentMethod;
    startDate?: Date;
    endDate?: Date;
    sortBy: 'transactionDate' | 'amount' | 'createdAt';
    sortOrder: 'asc' | 'desc';
    page: number;
    limit: number;
  },
) {
  const where: Prisma.TransactionWhereInput = {
    userId,
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.type ? { type: filters.type } : {}),
    ...(filters.paymentMethod ? { paymentMethod: filters.paymentMethod } : {}),
    ...(filters.startDate || filters.endDate
      ? {
          transactionDate: {
            ...(filters.startDate ? { gte: filters.startDate } : {}),
            ...(filters.endDate ? { lte: filters.endDate } : {}),
          },
        }
      : {}),
    ...(filters.search
      ? {
          OR: [
            { title: { contains: filters.search, mode: 'insensitive' } },
            { description: { contains: filters.search, mode: 'insensitive' } },
            { merchantName: { contains: filters.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (filters.page - 1) * filters.limit;

  const [total, items] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include: {
        category: {
          select: { id: true, name: true, color: true, icon: true, type: true },
        },
      },
      orderBy: [{ [filters.sortBy]: filters.sortOrder }, { createdAt: 'desc' }],
      skip,
      take: filters.limit,
    }),
  ]);

  return {
    items: items.map(formatTransaction),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.limit)),
    },
  };
}

export async function createTransaction(
  userId: string,
  input: {
    title: string;
    amount: number;
    type: TransactionType;
    categoryId: string;
    description?: string | null;
    transactionDate: Date;
    paymentMethod: PaymentMethod;
    merchantName?: string | null;
    aiPredictedCategory?: string | null;
    aiConfidence?: number | null;
  },
) {
  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, OR: [{ userId }, { userId: null }] },
  });
  if (!category) {
    throw new AppError('Category not found or inaccessible.', 404, 'CATEGORY_NOT_FOUND');
  }

  const created = await prisma.transaction.create({
    data: {
      userId,
      categoryId: input.categoryId,
      title: input.title,
      amount: input.amount.toFixed(2),
      type: input.type,
      description: input.description ?? null,
      transactionDate: input.transactionDate,
      paymentMethod: input.paymentMethod,
      merchantName: input.merchantName ?? null,
      aiPredictedCategory: input.aiPredictedCategory ?? null,
      aiConfidence: input.aiConfidence !== undefined && input.aiConfidence !== null
        ? input.aiConfidence.toFixed(4)
        : null,
    },
    include: {
      category: { select: { id: true, name: true, color: true, icon: true, type: true } },
    },
  });

  // Record feedback automatically if user chose a different category than AI predicted
  if (
    input.type === TransactionType.EXPENSE &&
    input.aiPredictedCategory &&
    input.aiPredictedCategory !== category.name
  ) {
    await recordCategorizationFeedback(userId, {
      transactionId: created.id,
      inputText: input.title,
      merchantName: input.merchantName,
      predictedCategory: input.aiPredictedCategory,
      predictedConfidence: input.aiConfidence ?? 0.5,
      correctedCategory: category.name,
    });
  }

  return formatTransaction(created);
}

export async function updateTransaction(
  userId: string,
  transactionId: string,
  input: Partial<{
    title: string;
    amount: number;
    type: TransactionType;
    categoryId: string;
    description: string | null;
    transactionDate: Date;
    paymentMethod: PaymentMethod;
    merchantName: string | null;
    aiPredictedCategory: string | null;
    aiConfidence: number | null;
  }>,
) {
  const existing = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!existing || existing.userId !== userId) {
    throw new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND');
  }

  if (input.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: input.categoryId, OR: [{ userId }, { userId: null }] },
    });
    if (!category) {
      throw new AppError('Category not found or inaccessible.', 404, 'CATEGORY_NOT_FOUND');
    }
  }

  const updated = await prisma.transaction.update({
    where: { id: transactionId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.amount !== undefined ? { amount: input.amount.toFixed(2) } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.transactionDate !== undefined ? { transactionDate: input.transactionDate } : {}),
      ...(input.paymentMethod !== undefined ? { paymentMethod: input.paymentMethod } : {}),
      ...(input.merchantName !== undefined ? { merchantName: input.merchantName } : {}),
      ...(input.aiPredictedCategory !== undefined ? { aiPredictedCategory: input.aiPredictedCategory } : {}),
      ...(input.aiConfidence !== undefined
        ? { aiConfidence: input.aiConfidence === null ? null : input.aiConfidence.toFixed(4) }
        : {}),
    },
    include: {
      category: { select: { id: true, name: true, color: true, icon: true, type: true } },
    },
  });

  return formatTransaction(updated);
}

export async function deleteTransaction(userId: string, transactionId: string) {
  const existing = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!existing || existing.userId !== userId) {
    throw new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND');
  }
  await prisma.transaction.delete({ where: { id: transactionId } });
}

export async function previewAutoCategorization(
  userId: string,
  input: { title: string; merchantName?: string | null; description?: string | null; amount?: number },
) {
  const recentFeedback = await prisma.categorizationFeedback.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      inputText: true,
      merchantName: true,
      correctedCategory: true,
    },
  });

  const prediction = await requestAutoCategorization({
    ...input,
    feedbackSamples: recentFeedback,
  });

  const matchedCategory = await prisma.category.findFirst({
    where: {
      name: { equals: prediction.predictedCategory, mode: 'insensitive' },
      type: TransactionType.EXPENSE,
      OR: [{ userId }, { userId: null }],
    },
    select: { id: true, name: true, color: true, icon: true },
  });

  return {
    ...prediction,
    matchedCategoryId: matchedCategory?.id ?? null,
    matchedCategory,
  };
}

export async function recordCategorizationFeedback(
  userId: string,
  input: {
    transactionId?: string | null;
    inputText: string;
    merchantName?: string | null;
    predictedCategory: string;
    predictedConfidence: number;
    correctedCategory: string;
  },
) {
  const saved = await prisma.categorizationFeedback.create({
    data: {
      userId,
      transactionId: input.transactionId ?? null,
      inputText: input.inputText,
      merchantName: input.merchantName ?? null,
      predictedCategory: input.predictedCategory,
      predictedConfidence: input.predictedConfidence.toFixed(4),
      correctedCategory: input.correctedCategory,
    },
  });

  const allFeedback = await prisma.categorizationFeedback.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: { inputText: true, merchantName: true, correctedCategory: true },
  });

  await triggerCategorizerRetrain(allFeedback);
  return saved;
}
