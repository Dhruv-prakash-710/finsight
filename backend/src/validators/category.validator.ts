import { z } from 'zod';
import { TransactionType } from '@prisma/client';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(100),
  type: z.nativeEnum(TransactionType).default(TransactionType.EXPENSE),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code')
    .default('#6366F1'),
  icon: z.string().trim().min(1).max(50).default('tag'),
});

export const updateCategorySchema = createCategorySchema.partial();
