import PDFDocument from 'pdfkit';
import { prisma } from '../config/prisma';
import { getDashboardOverview } from './analytics.service';
import { listBudgetsWithProgress } from './budget.service';

export async function generateStructuredReport(
  userId: string,
  options: { period: 'monthly' | 'yearly'; month?: number; year?: number },
) {
  const now = new Date();
  const year = options.year ?? now.getFullYear();
  const month = options.month ?? now.getMonth() + 1;

  const startDate =
    options.period === 'yearly'
      ? new Date(year, 0, 1, 0, 0, 0, 0)
      : new Date(year, month - 1, 1, 0, 0, 0, 0);
  const endDate =
    options.period === 'yearly'
      ? new Date(year, 11, 31, 23, 59, 59, 999)
      : new Date(year, month, 0, 23, 59, 59, 999);

  const periodLabel =
    options.period === 'yearly'
      ? `Annual Report ${year}`
      : startDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const [user, overview, transactions, budgets] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true, email: true, currency: true },
    }),
    getDashboardOverview(userId, 'custom', startDate, endDate),
    prisma.transaction.findMany({
      where: { userId, transactionDate: { gte: startDate, lte: endDate } },
      include: { category: { select: { name: true } } },
      orderBy: { transactionDate: 'desc' },
    }),
    listBudgetsWithProgress(userId, month, year),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    period: options.period,
    periodLabel,
    user: user ?? { fullName: 'User', email: '', currency: 'INR' },
    summary: overview.kpis,
    categoryBreakdown: overview.categoryDistribution,
    monthlyBreakdown: overview.monthlyComparison,
    budgetPerformance: budgets,
    transactions: transactions.map((t) => ({
      id: t.id,
      date: t.transactionDate.toISOString().slice(0, 10),
      title: t.title,
      type: t.type,
      category: t.category.name,
      amount: Number(t.amount),
      paymentMethod: t.paymentMethod,
      merchantName: t.merchantName ?? '',
      description: t.description ?? '',
    })),
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCsv(
  report: Awaited<ReturnType<typeof generateStructuredReport>>,
): string {
  const headers = [
    'Transaction ID',
    'Date',
    'Title',
    'Type',
    'Category',
    'Amount',
    'Payment Method',
    'Merchant',
    'Description',
  ];
  const lines = [headers.join(',')];

  for (const tx of report.transactions) {
    lines.push(
      [
        escapeCsvCell(tx.id),
        escapeCsvCell(tx.date),
        escapeCsvCell(tx.title),
        escapeCsvCell(tx.type),
        escapeCsvCell(tx.category),
        escapeCsvCell(tx.amount.toFixed(2)),
        escapeCsvCell(tx.paymentMethod),
        escapeCsvCell(tx.merchantName),
        escapeCsvCell(tx.description),
      ].join(','),
    );
  }

  return lines.join('\n');
}

export function buildPdfReportBuffer(
  report: Awaited<ReturnType<typeof generateStructuredReport>>,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 45, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const currency = report.user.currency || 'INR';

    // Header banner
    doc.rect(0, 0, doc.page.width, 90).fill('#111827');
    doc.fillColor('#FFFFFF').fontSize(22).text('FinSight Financial Report', 45, 25);
    doc.fontSize(11).fillColor('#CBD5E1').text(`${report.periodLabel}  |  Prepared for ${report.user.fullName}`, 45, 55);

    doc.moveDown(3);
    doc.fillColor('#1E293B');

    // Summary section
    doc.fontSize(14).fillColor('#111827').text('Executive Summary', 45, 110);
    doc.moveTo(45, 128).lineTo(550, 128).strokeColor('#E2E8F0').stroke();

    const s = report.summary;
    doc.fontSize(10).fillColor('#1E293B');
    doc.text(`Total Income (${report.periodLabel}): ${currency} ${s.income.toLocaleString()}`, 45, 140);
    doc.text(`Total Expenses (${report.periodLabel}): ${currency} ${s.expenses.toLocaleString()}`, 45, 158);
    doc.text(`Net Savings: ${currency} ${s.savings.toLocaleString()} (${s.savingsPercentage}%)`, 45, 176);
    doc.text(`All-Time Account Balance: ${currency} ${s.totalBalance.toLocaleString()}`, 45, 194);

    // Category Breakdown
    let y = 225;
    doc.fontSize(14).fillColor('#111827').text('Category-wise Expense Distribution', 45, y);
    y += 18;
    doc.moveTo(45, y).lineTo(550, y).strokeColor('#E2E8F0').stroke();
    y += 10;

    if (report.categoryBreakdown.length === 0) {
      doc.fontSize(10).fillColor('#64748B').text('No expenses recorded in this period.', 45, y);
      y += 20;
    } else {
      for (const cat of report.categoryBreakdown.slice(0, 10)) {
        doc.fontSize(10).fillColor('#1E293B').text(cat.name, 45, y, { width: 220 });
        doc.text(`${currency} ${cat.amount.toLocaleString()}`, 280, y, { width: 120, align: 'right' });
        doc.fillColor('#6366F1').text(`${cat.percentage}%`, 420, y, { width: 80, align: 'right' });
        y += 18;
      }
    }

    // Budget Performance
    y += 15;
    if (y > 680) {
      doc.addPage();
      y = 50;
    }
    doc.fontSize(14).fillColor('#111827').text('Budget Performance', 45, y);
    y += 18;
    doc.moveTo(45, y).lineTo(550, y).strokeColor('#E2E8F0').stroke();
    y += 10;

    if (report.budgetPerformance.length === 0) {
      doc.fontSize(10).fillColor('#64748B').text('No budgets configured for this month.', 45, y);
      y += 20;
    } else {
      for (const b of report.budgetPerformance) {
        doc.fontSize(10).fillColor('#1E293B').text(b.categoryName, 45, y, { width: 180 });
        doc.text(`Spent: ${currency} ${b.spent.toLocaleString()} / ${b.amount.toLocaleString()}`, 230, y, { width: 200 });
        doc.text(`${b.utilizationPercent}% (${b.status})`, 430, y, { width: 120, align: 'right' });
        y += 18;
      }
    }

    // Recent Transactions Table
    y += 15;
    if (y > 640) {
      doc.addPage();
      y = 50;
    }
    doc.fontSize(14).fillColor('#111827').text('Transactions Ledger (Top 25)', 45, y);
    y += 18;
    doc.moveTo(45, y).lineTo(550, y).strokeColor('#E2E8F0').stroke();
    y += 10;

    for (const tx of report.transactions.slice(0, 25)) {
      if (y > 760) {
        doc.addPage();
        y = 50;
      }
      doc.fontSize(9).fillColor('#475569').text(tx.date, 45, y, { width: 70 });
      doc.fillColor('#1E293B').text(tx.title, 120, y, { width: 180 });
      doc.fillColor('#64748B').text(tx.category, 305, y, { width: 110 });
      const sign = tx.type === 'INCOME' ? '+' : '-';
      doc
        .fillColor(tx.type === 'INCOME' ? '#10B981' : '#EF4444')
        .text(`${sign}${currency} ${tx.amount.toLocaleString()}`, 420, y, { width: 125, align: 'right' });
      y += 16;
    }

    doc.end();
  });
}
