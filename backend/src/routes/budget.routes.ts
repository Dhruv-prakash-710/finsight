import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  createBudgetSchema,
  listBudgetsQuerySchema,
  updateBudgetSchema,
} from '../validators/budget.validator';
import { uuidParamSchema } from '../validators/transaction.validator';
import * as budgetService from '../services/budget.service';
import { asyncHandler } from '../utils/errors';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate({ query: listBudgetsQuerySchema }),
  asyncHandler(async (req, res) => {
    const now = new Date();
    const month = Number(req.query.month ?? now.getMonth() + 1);
    const year = Number(req.query.year ?? now.getFullYear());
    const budgets = await budgetService.listBudgetsWithProgress(req.user!.id, month, year);
    res.json({ success: true, data: { month, year, budgets } });
  }),
);

router.post(
  '/',
  validate({ body: createBudgetSchema }),
  asyncHandler(async (req, res) => {
    const created = await budgetService.createBudget(req.user!.id, req.body);
    res.status(201).json({ success: true, data: created });
  }),
);

router.put(
  '/:id',
  validate({ params: uuidParamSchema, body: updateBudgetSchema }),
  asyncHandler(async (req, res) => {
    const updated = await budgetService.updateBudget(req.user!.id, String(req.params.id), req.body);
    res.json({ success: true, data: updated });
  }),
);

router.delete(
  '/:id',
  validate({ params: uuidParamSchema }),
  asyncHandler(async (req, res) => {
    await budgetService.deleteBudget(req.user!.id, String(req.params.id));
    res.json({ success: true, message: 'Budget deleted successfully.' });
  }),
);

export default router;
