import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { reportQuerySchema } from '../validators/analytics.validator';
import * as reportService from '../services/report.service';
import { asyncHandler } from '../utils/errors';

const router = Router();

router.use(authenticate);

router.get(
  '/monthly',
  validate({ query: reportQuerySchema }),
  asyncHandler(async (req, res) => {
    const { period, month, year } = req.query as unknown as {
      period: 'monthly' | 'yearly';
      month?: number;
      year?: number;
    };
    const report = await reportService.generateStructuredReport(req.user!.id, {
      period,
      month,
      year,
    });
    res.json({ success: true, data: report });
  }),
);

router.get(
  '/export',
  validate({ query: reportQuerySchema }),
  asyncHandler(async (req, res) => {
    const { period, month, year, format } = req.query as unknown as {
      period: 'monthly' | 'yearly';
      month?: number;
      year?: number;
      format: 'json' | 'csv' | 'pdf';
    };

    const report = await reportService.generateStructuredReport(req.user!.id, {
      period,
      month,
      year,
    });

    const slug = report.periodLabel.toLowerCase().replace(/\s+/g, '-');

    if (format === 'csv') {
      const csv = reportService.buildTransactionsCsv(report);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="finsight-${slug}.csv"`);
      res.send(csv);
      return;
    }

    if (format === 'pdf') {
      const pdfBuffer = await reportService.buildPdfReportBuffer(report);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="finsight-${slug}.pdf"`);
      res.send(pdfBuffer);
      return;
    }

    res.json({ success: true, data: report });
  }),
);

export default router;
