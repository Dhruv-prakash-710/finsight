import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { dateRangeQuerySchema } from '../validators/analytics.validator';
import * as analyticsService from '../services/analytics.service';
import { asyncHandler } from '../utils/errors';
import { DateRangePreset } from '../utils/dates';

const router = Router();

router.use(authenticate);

router.get(
  '/overview',
  validate({ query: dateRangeQuerySchema }),
  asyncHandler(async (req, res) => {
    const { range, startDate, endDate } = req.query as unknown as {
      range: DateRangePreset;
      startDate?: Date;
      endDate?: Date;
    };
    const overview = await analyticsService.getDashboardOverview(req.user!.id, range, startDate, endDate);
    res.json({ success: true, data: overview });
  }),
);

router.get(
  '/monthly',
  asyncHandler(async (req, res) => {
    const analytics = await analyticsService.getFullAnalytics(req.user!.id);
    res.json({
      success: true,
      data: {
        monthlyTrends: analytics.monthlyTrends,
        savingsTrends: analytics.savingsTrends,
        monthOverMonthComparison: analytics.monthOverMonthComparison,
      },
    });
  }),
);

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const analytics = await analyticsService.getFullAnalytics(req.user!.id);
    res.json({
      success: true,
      data: {
        categoryDistribution: analytics.categoryDistribution,
        highestSpendingCategory: analytics.highestSpendingCategory,
        paymentMethodDistribution: analytics.paymentMethodDistribution,
        topMerchants: analytics.topMerchants,
      },
    });
  }),
);

router.get(
  '/trends',
  asyncHandler(async (req, res) => {
    const analytics = await analyticsService.getFullAnalytics(req.user!.id);
    res.json({ success: true, data: analytics });
  }),
);

router.get(
  '/forecast',
  asyncHandler(async (req, res) => {
    const forecast = await analyticsService.getExpenseForecast(req.user!.id);
    res.json({ success: true, data: forecast });
  }),
);

export default router;
