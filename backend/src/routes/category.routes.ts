import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator';
import { uuidParamSchema } from '../validators/transaction.validator';
import * as categoryService from '../services/category.service';
import { asyncHandler } from '../utils/errors';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const categories = await categoryService.listCategories(req.user!.id);
    res.json({ success: true, data: categories });
  }),
);

router.post(
  '/',
  validate({ body: createCategorySchema }),
  asyncHandler(async (req, res) => {
    const created = await categoryService.createCategory(req.user!.id, req.body);
    res.status(201).json({ success: true, data: created });
  }),
);

router.put(
  '/:id',
  validate({ params: uuidParamSchema, body: updateCategorySchema }),
  asyncHandler(async (req, res) => {
    const updated = await categoryService.updateCategory(req.user!.id, String(req.params.id), req.body);
    res.json({ success: true, data: updated });
  }),
);

router.delete(
  '/:id',
  validate({ params: uuidParamSchema }),
  asyncHandler(async (req, res) => {
    await categoryService.deleteCategory(req.user!.id, String(req.params.id));
    res.json({ success: true, message: 'Category deleted successfully.' });
  }),
);

export default router;
