import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';

// Mock Prisma Client before importing app
const mockUsers: any[] = [];
const mockRefreshTokens: any[] = [];
const mockCategories: any[] = [
  { id: '11111111-1111-4111-8111-111111111111', userId: null, name: 'Food & Dining', type: 'EXPENSE', color: '#EF4444', icon: 'utensils', isDefault: true },
  { id: '22222222-2222-4222-8222-222222222222', userId: null, name: 'Salary', type: 'INCOME', color: '#10B981', icon: 'briefcase', isDefault: true },
];
const mockTransactions: any[] = [];
const mockBudgets: any[] = [];
const mockFeedbacks: any[] = [];

vi.mock('../src/config/prisma', () => ({
  prisma: {
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    $transaction: vi.fn(async (ops: any[]) => Promise.all(ops)),
    user: {
      findUnique: vi.fn(async ({ where }: any) => {
        if (where.email) return mockUsers.find((u) => u.email === where.email) ?? null;
        if (where.id) return mockUsers.find((u) => u.id === where.id) ?? null;
        return null;
      }),
      findFirst: vi.fn(async ({ where }: any) => {
        return mockUsers.find((u) => u.resetTokenHash === where.resetTokenHash) ?? null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const user = {
          id: `user-${mockUsers.length + 1}`,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        mockUsers.push(user);
        return user;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = mockUsers.findIndex((u) => u.id === where.id);
        mockUsers[idx] = { ...mockUsers[idx], ...data };
        return mockUsers[idx];
      }),
    },
    refreshToken: {
      create: vi.fn(async ({ data }: any) => {
        const rt = { id: `rt-${mockRefreshTokens.length + 1}`, revokedAt: null, ...data };
        mockRefreshTokens.push(rt);
        return rt;
      }),
      findUnique: vi.fn(async ({ where, include }: any) => {
        const rt = mockRefreshTokens.find((t) => t.tokenHash === where.tokenHash);
        if (!rt) return null;
        if (include?.user) {
          return { ...rt, user: mockUsers.find((u) => u.id === rt.userId) };
        }
        return rt;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = mockRefreshTokens.findIndex((t) => t.id === where.id);
        mockRefreshTokens[idx] = { ...mockRefreshTokens[idx], ...data };
        return mockRefreshTokens[idx];
      }),
      updateMany: vi.fn(async ({ where, data }: any) => {
        let count = 0;
        for (const rt of mockRefreshTokens) {
          const matchFamily = !where.familyId || rt.familyId === where.familyId;
          const matchUser = !where.userId || rt.userId === where.userId;
          const matchRevoked = where.revokedAt === undefined || rt.revokedAt === where.revokedAt;
          if (matchFamily && matchUser && matchRevoked) {
            Object.assign(rt, data);
            count++;
          }
        }
        return { count };
      }),
    },
    category: {
      findMany: vi.fn(async ({ where }: any) =>
        mockCategories.filter((c) => c.userId === null || c.userId === where?.OR?.[1]?.userId),
      ),
      findFirst: vi.fn(async ({ where }: any) => {
        if (where.id) return mockCategories.find((c) => c.id === where.id) ?? null;
        if (where.name?.equals) {
          return mockCategories.find((c) => c.name.toLowerCase() === where.name.equals.toLowerCase()) ?? null;
        }
        return null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const cat = { id: `cat-${mockCategories.length + 1}`, ...data };
        mockCategories.push(cat);
        return cat;
      }),
      findUnique: vi.fn(async ({ where }: any) => mockCategories.find((c) => c.id === where.id) ?? null),
    },
    transaction: {
      count: vi.fn(async ({ where }: any) => mockTransactions.filter((t) => t.userId === where.userId).length),
      findMany: vi.fn(async ({ where }: any) =>
        mockTransactions
          .filter((t) => t.userId === where.userId)
          .map((t) => ({ ...t, category: mockCategories.find((c) => c.id === t.categoryId) })),
      ),
      findUnique: vi.fn(async ({ where }: any) => mockTransactions.find((t) => t.id === where.id) ?? null),
      create: vi.fn(async ({ data }: any) => {
        const tx = {
          id: '33333333-3333-4333-8333-333333333333',
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        mockTransactions.push(tx);
        return { ...tx, category: mockCategories.find((c) => c.id === tx.categoryId) };
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = mockTransactions.findIndex((t) => t.id === where.id);
        mockTransactions[idx] = { ...mockTransactions[idx], ...data };
        return {
          ...mockTransactions[idx],
          category: mockCategories.find((c) => c.id === mockTransactions[idx].categoryId),
        };
      }),
      delete: vi.fn(async ({ where }: any) => {
        const idx = mockTransactions.findIndex((t) => t.id === where.id);
        if (idx >= 0) mockTransactions.splice(idx, 1);
      }),
      groupBy: vi.fn(async ({ where }: any) => {
        const userTxs = mockTransactions.filter(
          (t) => t.userId === where.userId && (!where.type || t.type === where.type),
        );
        const grouped = new Map<string, number>();
        for (const t of userTxs) {
          grouped.set(t.categoryId, (grouped.get(t.categoryId) ?? 0) + Number(t.amount));
        }
        return Array.from(grouped.entries()).map(([categoryId, sum]) => ({
          categoryId,
          _sum: { amount: sum },
        }));
      }),
    },
    budget: {
      findMany: vi.fn(async ({ where }: any) =>
        mockBudgets
          .filter((b) => b.userId === where.userId && b.month === where.month && b.year === where.year)
          .map((b) => ({
            ...b,
            category: b.categoryId ? mockCategories.find((c) => c.id === b.categoryId) : null,
          })),
      ),
      findFirst: vi.fn(async ({ where }: any) =>
        mockBudgets.find(
          (b) =>
            b.userId === where.userId &&
            b.categoryId === where.categoryId &&
            b.month === where.month &&
            b.year === where.year,
        ) ?? null,
      ),
      findUnique: vi.fn(async ({ where }: any) => mockBudgets.find((b) => b.id === where.id) ?? null),
      create: vi.fn(async ({ data }: any) => {
        const b = {
          id: '44444444-4444-4444-8444-444444444444',
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        mockBudgets.push(b);
        return b;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = mockBudgets.findIndex((b) => b.id === where.id);
        mockBudgets[idx] = { ...mockBudgets[idx], ...data };
        return mockBudgets[idx];
      }),
      delete: vi.fn(async ({ where }: any) => {
        const idx = mockBudgets.findIndex((b) => b.id === where.id);
        if (idx >= 0) mockBudgets.splice(idx, 1);
      }),
    },
    categorizationFeedback: {
      findMany: vi.fn(async () => mockFeedbacks),
      create: vi.fn(async ({ data }: any) => {
        const fb = { id: `fb-${mockFeedbacks.length + 1}`, ...data };
        mockFeedbacks.push(fb);
        return fb;
      }),
    },
  },
}));

import { createApp } from '../src/app';
import { evaluateBudgetStatus } from '../src/services/budget.service';

const app = createApp();

describe('FinSight Backend API Integration Tests', () => {
  beforeEach(() => {
    mockUsers.length = 0;
    mockRefreshTokens.length = 0;
    mockTransactions.length = 0;
    mockBudgets.length = 0;
    mockFeedbacks.length = 0;
  });

  it('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database).toBe('connected');
  });

  it('rejects unauthenticated requests to protected routes', async () => {
    const res = await request(app).get('/api/transactions');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('registers, logs in, rotates refresh token, and blocks token reuse', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      email: 'alice@example.com',
      password: 'Password123',
      fullName: 'Alice Test',
      currency: 'INR',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.accessToken).toBeTruthy();
    expect(reg.body.data.refreshToken).toBeTruthy();

    const firstRefresh = reg.body.data.refreshToken;

    // Login
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);

    // Rotate refresh token
    const rotated = await request(app).post('/api/auth/refresh').send({
      refreshToken: firstRefresh,
    });
    expect(rotated.status).toBe(200);
    expect(rotated.body.data.refreshToken).not.toBe(firstRefresh);

    // Replay old refresh token -> must fail with reuse detection
    const replay = await request(app).post('/api/auth/refresh').send({
      refreshToken: firstRefresh,
    });
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe('REFRESH_TOKEN_REUSE');
  });

  it('validates transaction input and enforces user isolation on update/delete', async () => {
    const u1 = await request(app).post('/api/auth/register').send({
      email: 'u1@example.com',
      password: 'Password123',
      fullName: 'User One',
    });
    const u2 = await request(app).post('/api/auth/register').send({
      email: 'u2@example.com',
      password: 'Password123',
      fullName: 'User Two',
    });

    // Invalid amount -> 400
    const badTx = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${u1.body.data.accessToken}`)
      .send({
        title: 'Swiggy',
        amount: -50,
        type: 'EXPENSE',
        categoryId: '11111111-1111-4111-8111-111111111111',
        transactionDate: new Date().toISOString(),
      });
    expect(badTx.status).toBe(400);

    // Valid transaction creation by u1
    const created = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${u1.body.data.accessToken}`)
      .send({
        title: 'Swiggy Dinner',
        amount: 450,
        type: 'EXPENSE',
        categoryId: '11111111-1111-4111-8111-111111111111',
        transactionDate: new Date().toISOString(),
        paymentMethod: 'UPI',
        merchantName: 'Swiggy',
      });
    expect(created.status).toBe(201);
    expect(created.body.data.amount).toBe(450);

    // User 2 cannot delete User 1's transaction
    const hijack = await request(app)
      .delete(`/api/transactions/${created.body.data.id}`)
      .set('Authorization', `Bearer ${u2.body.data.accessToken}`);
    expect(hijack.status).toBe(404);
  });

  it('calculates budget utilization and triggers 80%, 100%, and exceeded statuses', async () => {
    expect(evaluateBudgetStatus(3500, 5000)).toMatchObject({
      remaining: 1500,
      utilizationPercent: 70,
      status: 'HEALTHY',
    });
    expect(evaluateBudgetStatus(4200, 5000)).toMatchObject({
      remaining: 800,
      utilizationPercent: 84,
      status: 'WARNING',
    });
    expect(evaluateBudgetStatus(5000, 5000)).toMatchObject({
      remaining: 0,
      utilizationPercent: 100,
      status: 'REACHED',
    });
    expect(evaluateBudgetStatus(5600, 5000)).toMatchObject({
      remaining: -600,
      utilizationPercent: 112,
      status: 'EXCEEDED',
    });

    const userRes = await request(app).post('/api/auth/register').send({
      email: 'budget@example.com',
      password: 'Password123',
      fullName: 'Budget User',
    });
    const token = userRes.body.data.accessToken;
    const now = new Date();

    await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Dinner',
        amount: 4500,
        type: 'EXPENSE',
        categoryId: '11111111-1111-4111-8111-111111111111',
        transactionDate: now.toISOString(),
      });

    const budgetRes = await request(app)
      .post('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoryId: '11111111-1111-4111-8111-111111111111',
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        amount: 5000,
      });

    expect(budgetRes.status).toBe(201);
    expect(budgetRes.body.data.utilizationPercent).toBe(90);
    expect(budgetRes.body.data.status).toBe('WARNING');
  });

  it('hashes passwords securely with bcrypt', async () => {
    const hash = await bcrypt.hash('MySecret123', 10);
    expect(hash).not.toBe('MySecret123');
    expect(await bcrypt.compare('MySecret123', hash)).toBe(true);
  });
});
