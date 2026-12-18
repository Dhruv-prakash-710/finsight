import { PrismaClient, PaymentMethod, TransactionType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Food & Dining', color: '#EF4444', icon: 'utensils' },
  { name: 'Transportation', color: '#3B82F6', icon: 'car' },
  { name: 'Shopping', color: '#8B5CF6', icon: 'shopping-bag' },
  { name: 'Entertainment', color: '#EC4899', icon: 'film' },
  { name: 'Healthcare', color: '#10B981', icon: 'heart-pulse' },
  { name: 'Education', color: '#F59E0B', icon: 'graduation-cap' },
  { name: 'Housing', color: '#6366F1', icon: 'home' },
  { name: 'Utilities', color: '#06B6D4', icon: 'zap' },
  { name: 'Travel', color: '#14B8A6', icon: 'plane' },
  { name: 'Personal Care', color: '#F97316', icon: 'sparkles' },
  { name: 'Subscriptions', color: '#A855F7', icon: 'repeat' },
  { name: 'Other', color: '#64748B', icon: 'tag' },
] as const;

export const DEFAULT_INCOME_CATEGORIES = [
  { name: 'Salary', color: '#10B981', icon: 'briefcase' },
  { name: 'Freelance', color: '#6366F1', icon: 'laptop' },
  { name: 'Refunds & Cashback', color: '#14B8A6', icon: 'rotate-ccw' },
  { name: 'Other Income', color: '#3B82F6', icon: 'wallet' },
] as const;

export async function ensureDefaultCategories() {
  const created: Record<string, string> = {};

  for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
    let existing = await prisma.category.findFirst({
      where: { userId: null, name: cat.name, type: TransactionType.EXPENSE },
    });
    if (!existing) {
      existing = await prisma.category.create({
        data: {
          userId: null,
          name: cat.name,
          type: TransactionType.EXPENSE,
          color: cat.color,
          icon: cat.icon,
          isDefault: true,
        },
      });
    }
    created[`EXPENSE:${cat.name}`] = existing.id;
  }

  for (const cat of DEFAULT_INCOME_CATEGORIES) {
    let existing = await prisma.category.findFirst({
      where: { userId: null, name: cat.name, type: TransactionType.INCOME },
    });
    if (!existing) {
      existing = await prisma.category.create({
        data: {
          userId: null,
          name: cat.name,
          type: TransactionType.INCOME,
          color: cat.color,
          icon: cat.icon,
          isDefault: true,
        },
      });
    }
    created[`INCOME:${cat.name}`] = existing.id;
  }

  return created;
}

function makeDate(monthsAgo: number, day: number, hour = 12): Date {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1, hour, 0, 0, 0);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const safeDay = Math.min(day, maxDay);
  // Ensure current month dates don't end up in the future relative to today
  if (monthsAgo === 0 && safeDay > now.getDate()) {
    target.setDate(Math.max(1, now.getDate()));
  } else {
    target.setDate(safeDay);
  }
  return target;
}

async function seed() {
  console.log('Seeding FinSight database...');
  const catMap = await ensureDefaultCategories();

  const demoEmail = 'demo@finsight.app';
  let demoUser = await prisma.user.findUnique({ where: { email: demoEmail } });

  if (!demoUser) {
    const passwordHash = await bcrypt.hash('DemoPass@123', 12);
    demoUser = await prisma.user.create({
      data: {
        email: demoEmail,
        passwordHash,
        fullName: 'Anshika Srivastava',
        currency: 'INR',
        monthlyIncomeGoal: '95000.00',
      },
    });
  } else if (demoUser.fullName !== 'Anshika Srivastava') {
    demoUser = await prisma.user.update({
      where: { id: demoUser.id },
      data: { fullName: 'Anshika Srivastava' },
    });
  }

  const existingTxCount = await prisma.transaction.count({ where: { userId: demoUser.id } });

  if (existingTxCount === 0) {
    const transactionsToInsert: Array<{
      userId: string;
      categoryId: string;
      title: string;
      amount: string;
      type: TransactionType;
      description: string;
      transactionDate: Date;
      paymentMethod: PaymentMethod;
      merchantName: string;
      aiPredictedCategory: string;
      aiConfidence: string;
    }> = [];

    // Generate 6 months of realistic financial history (monthsAgo: 5 down to 0)
    for (let m = 5; m >= 0; m--) {
      // Monthly salary
      transactionsToInsert.push({
        userId: demoUser.id,
        categoryId: catMap['INCOME:Salary'],
        title: 'Monthly Tech Salary',
        amount: m === 0 ? '92000.00' : '88000.00',
        type: TransactionType.INCOME,
        description: 'Direct salary credit from employer',
        transactionDate: makeDate(m, 1, 9),
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        merchantName: 'NovaTech Systems Pvt Ltd',
        aiPredictedCategory: 'Salary',
        aiConfidence: '0.9800',
      });

      // Occasional freelance project
      if (m % 2 === 0) {
        transactionsToInsert.push({
          userId: demoUser.id,
          categoryId: catMap['INCOME:Freelance'],
          title: 'UI Consulting Sprint',
          amount: m === 0 ? '14500.00' : '12000.00',
          type: TransactionType.INCOME,
          description: 'Design system review for client',
          transactionDate: makeDate(m, 10, 15),
          paymentMethod: PaymentMethod.NET_BANKING,
          merchantName: 'PixelCraft Studio',
          aiPredictedCategory: 'Freelance',
          aiConfidence: '0.9400',
        });
      }

      // Housing rent
      transactionsToInsert.push({
        userId: demoUser.id,
        categoryId: catMap['EXPENSE:Housing'],
        title: 'Apartment Monthly Rent',
        amount: '24000.00',
        type: TransactionType.EXPENSE,
        description: '2BHK apartment monthly lease',
        transactionDate: makeDate(m, 3, 10),
        paymentMethod: PaymentMethod.NET_BANKING,
        merchantName: 'Skyline Residency',
        aiPredictedCategory: 'Housing',
        aiConfidence: '0.9700',
      });

      // Utilities
      transactionsToInsert.push({
        userId: demoUser.id,
        categoryId: catMap['EXPENSE:Utilities'],
        title: 'Electricity & Fiber Internet',
        amount: (2650 + m * 120).toFixed(2),
        type: TransactionType.EXPENSE,
        description: 'BESCOM electricity + Airtel Fiber bill',
        transactionDate: makeDate(m, 6, 11),
        paymentMethod: PaymentMethod.UPI,
        merchantName: 'Airtel & BESCOM',
        aiPredictedCategory: 'Utilities',
        aiConfidence: '0.9500',
      });

      // Food & Dining (multiple entries per month)
      transactionsToInsert.push(
        {
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Food & Dining'],
          title: 'Swiggy Dinner Order',
          amount: (480 + m * 35).toFixed(2),
          type: TransactionType.EXPENSE,
          description: 'North Indian meal delivery',
          transactionDate: makeDate(m, 4, 20),
          paymentMethod: PaymentMethod.UPI,
          merchantName: 'Swiggy',
          aiPredictedCategory: 'Food & Dining',
          aiConfidence: '0.9600',
        },
        {
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Food & Dining'],
          title: 'Zomato Weekend Brunch',
          amount: (820 + (5 - m) * 45).toFixed(2),
          type: TransactionType.EXPENSE,
          description: 'Weekend brunch order',
          transactionDate: makeDate(m, 11, 13),
          paymentMethod: PaymentMethod.CREDIT_CARD,
          merchantName: 'Zomato',
          aiPredictedCategory: 'Food & Dining',
          aiConfidence: '0.9550',
        },
        {
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Food & Dining'],
          title: 'BigBasket Weekly Groceries',
          amount: (3450 + (5 - m) * 180).toFixed(2),
          type: TransactionType.EXPENSE,
          description: 'Fresh vegetables, dairy, and pantry essentials',
          transactionDate: makeDate(m, 8, 17),
          paymentMethod: PaymentMethod.DEBIT_CARD,
          merchantName: 'BigBasket',
          aiPredictedCategory: 'Food & Dining',
          aiConfidence: '0.9300',
        },
      );

      // Transportation
      transactionsToInsert.push(
        {
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Transportation'],
          title: 'Uber Airport & Office Rides',
          amount: (1450 + (5 - m) * 220).toFixed(2),
          type: TransactionType.EXPENSE,
          description: 'Monthly cab rides',
          transactionDate: makeDate(m, 7, 18),
          paymentMethod: PaymentMethod.UPI,
          merchantName: 'Uber',
          aiPredictedCategory: 'Transportation',
          aiConfidence: '0.9700',
        },
        {
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Transportation'],
          title: 'Metro Smart Card Recharge',
          amount: '900.00',
          type: TransactionType.EXPENSE,
          description: 'Daily commute metro top-up',
          transactionDate: makeDate(m, 12, 9),
          paymentMethod: PaymentMethod.WALLET,
          merchantName: 'Namma Metro',
          aiPredictedCategory: 'Transportation',
          aiConfidence: '0.9400',
        },
      );

      // Subscriptions
      transactionsToInsert.push({
        userId: demoUser.id,
        categoryId: catMap['EXPENSE:Subscriptions'],
        title: 'Spotify & Netflix Bundle',
        amount: '848.00',
        type: TransactionType.EXPENSE,
        description: 'Monthly streaming subscriptions',
        transactionDate: makeDate(m, 5, 8),
        paymentMethod: PaymentMethod.CREDIT_CARD,
        merchantName: 'Netflix & Spotify',
        aiPredictedCategory: 'Subscriptions',
        aiConfidence: '0.9600',
      });

      // Shopping
      transactionsToInsert.push({
        userId: demoUser.id,
        categoryId: catMap['EXPENSE:Shopping'],
        title: m === 0 ? 'Amazon Ergonomic Chair & Desk Lamp' : 'Amazon Household Supplies',
        amount: m === 0 ? '11850.00' : (2900 + m * 250).toFixed(2),
        type: TransactionType.EXPENSE,
        description: m === 0 ? 'Home office upgrade purchase (anomaly spike)' : 'Monthly household shopping',
        transactionDate: makeDate(m, 14, 16),
        paymentMethod: PaymentMethod.CREDIT_CARD,
        merchantName: 'Amazon',
        aiPredictedCategory: 'Shopping',
        aiConfidence: '0.9650',
      });

      // Healthcare
      if (m === 0 || m === 2 || m === 4) {
        transactionsToInsert.push({
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Healthcare'],
          title: 'Apollo Pharmacy & Lab Checkup',
          amount: m === 0 ? '1850.00' : '1250.00',
          type: TransactionType.EXPENSE,
          description: 'Vitamins and routine health check',
          transactionDate: makeDate(m, 9, 11),
          paymentMethod: PaymentMethod.UPI,
          merchantName: 'Apollo Pharmacy',
          aiPredictedCategory: 'Healthcare',
          aiConfidence: '0.9500',
        });
      }

      // Entertainment
      transactionsToInsert.push({
        userId: demoUser.id,
        categoryId: catMap['EXPENSE:Entertainment'],
        title: 'BookMyShow IMAX Tickets',
        amount: (1100 + m * 100).toFixed(2),
        type: TransactionType.EXPENSE,
        description: 'Weekend movie night',
        transactionDate: makeDate(m, 15, 19),
        paymentMethod: PaymentMethod.UPI,
        merchantName: 'BookMyShow',
        aiPredictedCategory: 'Entertainment',
        aiConfidence: '0.9400',
      });

      // Education
      if (m === 1 || m === 3) {
        transactionsToInsert.push({
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Education'],
          title: 'Coursera & Technical Books',
          amount: '2499.00',
          type: TransactionType.EXPENSE,
          description: 'Cloud architecture course & OReilly book',
          transactionDate: makeDate(m, 16, 14),
          paymentMethod: PaymentMethod.CREDIT_CARD,
          merchantName: 'Coursera',
          aiPredictedCategory: 'Education',
          aiConfidence: '0.9500',
        });
      }

      // Personal Care
      transactionsToInsert.push({
        userId: demoUser.id,
        categoryId: catMap['EXPENSE:Personal Care'],
        title: 'Salon & Grooming',
        amount: '950.00',
        type: TransactionType.EXPENSE,
        description: 'Monthly haircut and grooming',
        transactionDate: makeDate(m, 13, 17),
        paymentMethod: PaymentMethod.CASH,
        merchantName: 'Urban Salon',
        aiPredictedCategory: 'Personal Care',
        aiConfidence: '0.9100',
      });
    }

    await prisma.transaction.createMany({ data: transactionsToInsert });
  }

  // Seed current month budgets demonstrating warning (80%+), reached (100%), and exceeded (>100%)
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const existingBudgets = await prisma.budget.count({
    where: { userId: demoUser.id, month: currentMonth, year: currentYear },
  });

  if (existingBudgets === 0) {
    await prisma.budget.createMany({
      data: [
        {
          userId: demoUser.id,
          categoryId: null, // Overall monthly budget
          month: currentMonth,
          year: currentYear,
          amount: '55000.00',
        },
        {
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Food & Dining'],
          month: currentMonth,
          year: currentYear,
          amount: '6500.00', // ~95% utilized -> Warning (>=80%)
        },
        {
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Transportation'],
          month: currentMonth,
          year: currentYear,
          amount: '3450.00', // 100% utilized -> Reached
        },
        {
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Shopping'],
          month: currentMonth,
          year: currentYear,
          amount: '8000.00', // >100% utilized -> Exceeded due to ergonomic chair
        },
        {
          userId: demoUser.id,
          categoryId: catMap['EXPENSE:Entertainment'],
          month: currentMonth,
          year: currentYear,
          amount: '2500.00', // Healthy <80%
        },
      ],
    });
  }

  console.log('Seed completed! Demo login: demo@finsight.app / DemoPass@123');
}

seed()
  .catch((err) => {
    console.error('Error seeding database:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
