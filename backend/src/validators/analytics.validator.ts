import { z } from 'zod';

export const dateRangeQuerySchema = z.object({
  range: z
    .enum(['this_week', 'this_month', 'last_month', 'last_3_months', 'last_6_months', 'this_year', 'custom'])
    .default('this_month'),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

export const aiAskSchema = z.object({
  question: z.string().trim().min(2, 'Question is required').max(500),
  range: z
    .enum(['this_week', 'this_month', 'last_month', 'last_3_months', 'last_6_months', 'this_year'])
    .default('this_month'),
});

export const aiSummarySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const reportQuerySchema = z.object({
  period: z.enum(['monthly', 'yearly']).default('monthly'),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  format: z.enum(['json', 'csv', 'pdf']).default('json'),
});
