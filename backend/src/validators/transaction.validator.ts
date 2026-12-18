import { z } from 'zod';
import { PaymentMethod, TransactionType } from '@prisma/client';

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid resource ID'),
});

export const createTransactionSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  amount: z.coerce.number().positive('Amount must be greater than zero').max(999999999.99),
  type: z.nativeEnum(TransactionType),
  categoryId: z.string().uuid('Valid category ID is required'),
  description: z.string().trim().max(1000).optional().nullable(),
  transactionDate: z.coerce.date(),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.UPI),
  merchantName: z.string().trim().max(150).optional().nullable(),
  aiPredictedCategory: z.string().trim().max(100).optional().nullable(),
  aiConfidence: z.coerce.number().min(0).max(1).optional().nullable(),
});

export const updateTransactionSchema = createTransactionSchema.partial();

export const listTransactionsQuerySchema = z.object({
  search: z.string().trim().optional(),
  categoryId: z.string().uuid().optional(),
  type: z.nativeEnum(TransactionType).optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  sortBy: z.enum(['transactionDate', 'amount', 'createdAt']).default('transactionDate'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

export const categorizePreviewSchema = z.object({
  title: z.string().trim().min(1, 'Title or text is required').max(300),
  merchantName: z.string().trim().max(150).optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  amount: z.coerce.number().nonnegative().optional(),
});

export const categorizationFeedbackSchema = z.object({
  transactionId: z.string().uuid().optional().nullable(),
  inputText: z.string().trim().min(1).max(300),
  merchantName: z.string().trim().max(150).optional().nullable(),
  predictedCategory: z.string().trim().min(1).max(100),
  predictedConfidence: z.coerce.number().min(0).max(1),
  correctedCategory: z.string().trim().min(1).max(100),
});
