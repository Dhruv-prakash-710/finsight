import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  categorizationFeedbackSchema,
  categorizePreviewSchema,
  createTransactionSchema,
  listTransactionsQuerySchema,
  updateTransactionSchema,
  uuidParamSchema,
} from '../validators/transaction.validator';
import * as txService from '../services/transaction.service';
import { asyncHandler } from '../utils/errors';

const router = Router();

router.use(authenticate);

router.post(
  '/categorize',
  validate({ body: categorizePreviewSchema }),
  asyncHandler(async (req, res) => {
    const prediction = await txService.previewAutoCategorization(req.user!.id, req.body);
    res.json({ success: true, data: prediction });
  }),
);

router.post(
  '/categorize/feedback',
  validate({ body: categorizationFeedbackSchema }),
  asyncHandler(async (req, res) => {
    const feedback = await txService.recordCategorizationFeedback(req.user!.id, req.body);
    res.status(201).json({ success: true, data: feedback });
  }),
);

router.get(
  '/',
  validate({ query: listTransactionsQuerySchema }),
  asyncHandler(async (req, res) => {
    const result = await txService.listTransactions(req.user!.id, req.query as never);
    res.json({ success: true, data: result });
  }),
);

router.post(
  '/',
  validate({ body: createTransactionSchema }),
  asyncHandler(async (req, res) => {
    const created = await txService.createTransaction(req.user!.id, req.body);
    res.status(201).json({ success: true, data: created });
  }),
);

router.put(
  '/:id',
  validate({ params: uuidParamSchema, body: updateTransactionSchema }),
  asyncHandler(async (req, res) => {
    const updated = await txService.updateTransaction(req.user!.id, String(req.params.id), req.body);
    res.json({ success: true, data: updated });
  }),
);

router.delete(
  '/:id',
  validate({ params: uuidParamSchema }),
  asyncHandler(async (req, res) => {
    await txService.deleteTransaction(req.user!.id, String(req.params.id));
    res.json({ success: true, message: 'Transaction deleted successfully.' });
  }),
);

export default router;
