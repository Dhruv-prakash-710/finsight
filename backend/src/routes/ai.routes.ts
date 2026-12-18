import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { aiAskSchema, aiSummarySchema } from '../validators/analytics.validator';
import * as analyticsService from '../services/analytics.service';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/errors';

const router = Router();

router.use(authenticate);

router.post(
  '/summary',
  validate({ body: aiSummarySchema }),
  asyncHandler(async (req, res) => {
    const summary = await analyticsService.generateAiSummary(
      req.user!.id,
      req.body.month,
      req.body.year,
    );
    res.json({ success: true, data: summary });
  }),
);

router.post(
  '/ask',
  validate({ body: aiAskSchema }),
  asyncHandler(async (req, res) => {
    const answer = await analyticsService.askAiAssistant(
      req.user!.id,
      req.body.question,
      req.body.range,
    );
    res.json({ success: true, data: answer });
  }),
);

router.get(
  '/history',
  asyncHandler(async (req, res) => {
    const insights = await prisma.financialInsight.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    res.json({ success: true, data: insights });
  }),
);

export default router;
