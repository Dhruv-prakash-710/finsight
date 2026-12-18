import { z } from 'zod';

export const listBudgetsQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const createBudgetSchema = z.object({
  categoryId: z.string().uuid().nullable().optional(),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(2100),
  amount: z.coerce.number().positive('Budget amount must be positive').max(999999999.99),
});

export const updateBudgetSchema = z.object({
  amount: z.coerce.number().positive('Budget amount must be positive').max(999999999.99).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  categoryId: z.string().uuid().nullable().optional(),
});
