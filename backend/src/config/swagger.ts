import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'FinSight Financial Analytics API',
    version: '1.0.0',
    description:
      'REST API for FinSight – Smart Expense & Financial Analytics Platform with JWT authentication, PostgreSQL/Prisma persistence, Python ML analytics, forecasting, and AI assistant.',
  },
  servers: [{ url: '/api', description: 'API Base Path' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Health check',
        security: [],
        responses: { 200: { description: 'Service is healthy' } },
      },
    },
    '/auth/register': {
      post: { tags: ['Auth'], summary: 'Register a new user', security: [], responses: { 201: { description: 'User registered' } } },
    },
    '/auth/login': {
      post: { tags: ['Auth'], summary: 'Login with email and password', security: [], responses: { 200: { description: 'Authenticated' } } },
    },
    '/auth/refresh': {
      post: { tags: ['Auth'], summary: 'Rotate refresh token', security: [], responses: { 200: { description: 'Tokens rotated' } } },
    },
    '/auth/logout': {
      post: { tags: ['Auth'], summary: 'Logout and revoke refresh token family', responses: { 200: { description: 'Logged out' } } },
    },
    '/auth/me': {
      get: { tags: ['Auth'], summary: 'Get authenticated user profile', responses: { 200: { description: 'User profile' } } },
    },
    '/auth/profile': {
      put: { tags: ['Auth'], summary: 'Update user profile', responses: { 200: { description: 'Profile updated' } } },
    },
    '/auth/change-password': {
      put: { tags: ['Auth'], summary: 'Change account password', responses: { 200: { description: 'Password updated' } } },
    },
    '/auth/forgot-password': {
      post: { tags: ['Auth'], summary: 'Request password reset token', security: [], responses: { 200: { description: 'Reset initiated' } } },
    },
    '/auth/reset-password': {
      post: { tags: ['Auth'], summary: 'Reset password using token', security: [], responses: { 200: { description: 'Password reset' } } },
    },
    '/transactions': {
      get: { tags: ['Transactions'], summary: 'List filtered, sorted, paginated transactions', responses: { 200: { description: 'Transaction list' } } },
      post: { tags: ['Transactions'], summary: 'Create transaction', responses: { 201: { description: 'Transaction created' } } },
    },
    '/transactions/{id}': {
      put: { tags: ['Transactions'], summary: 'Update transaction', responses: { 200: { description: 'Transaction updated' } } },
      delete: { tags: ['Transactions'], summary: 'Delete transaction', responses: { 200: { description: 'Transaction deleted' } } },
    },
    '/transactions/categorize': {
      post: { tags: ['Transactions'], summary: 'Predict expense category via ML service', responses: { 200: { description: 'Predicted category & confidence' } } },
    },
    '/transactions/categorize/feedback': {
      post: { tags: ['Transactions'], summary: 'Submit categorization correction feedback', responses: { 201: { description: 'Feedback saved & retrain triggered' } } },
    },
    '/categories': {
      get: { tags: ['Categories'], summary: 'List default and custom user categories', responses: { 200: { description: 'Category list' } } },
      post: { tags: ['Categories'], summary: 'Create custom category', responses: { 201: { description: 'Category created' } } },
    },
    '/categories/{id}': {
      put: { tags: ['Categories'], summary: 'Update custom category', responses: { 200: { description: 'Category updated' } } },
      delete: { tags: ['Categories'], summary: 'Delete custom category', responses: { 200: { description: 'Category deleted' } } },
    },
    '/budgets': {
      get: { tags: ['Budgets'], summary: 'List monthly budgets with live utilization', responses: { 200: { description: 'Budget list' } } },
      post: { tags: ['Budgets'], summary: 'Create monthly or category budget', responses: { 201: { description: 'Budget created' } } },
    },
    '/budgets/{id}': {
      put: { tags: ['Budgets'], summary: 'Update budget', responses: { 200: { description: 'Budget updated' } } },
      delete: { tags: ['Budgets'], summary: 'Delete budget', responses: { 200: { description: 'Budget deleted' } } },
    },
    '/analytics/overview': {
      get: { tags: ['Analytics'], summary: 'Dashboard KPIs, charts & recent transactions', responses: { 200: { description: 'Overview data' } } },
    },
    '/analytics/monthly': {
      get: { tags: ['Analytics'], summary: 'Monthly income, expense and savings trends', responses: { 200: { description: 'Monthly analytics' } } },
    },
    '/analytics/categories': {
      get: { tags: ['Analytics'], summary: 'Category, payment method & top merchants breakdown', responses: { 200: { description: 'Category analytics' } } },
    },
    '/analytics/trends': {
      get: { tags: ['Analytics'], summary: 'Full Python Pandas/Scikit-learn analytics & anomalies', responses: { 200: { description: 'Full analytics' } } },
    },
    '/analytics/forecast': {
      get: { tags: ['Analytics'], summary: 'Next month expense forecast & category projections', responses: { 200: { description: 'Forecast data' } } },
    },
    '/ai/summary': {
      post: { tags: ['AI Assistant'], summary: 'Generate monthly financial summary & insights', responses: { 200: { description: 'AI summary with calculated facts' } } },
    },
    '/ai/ask': {
      post: { tags: ['AI Assistant'], summary: 'Ask natural language question about personal expenses', responses: { 200: { description: 'AI answer' } } },
    },
    '/reports/monthly': {
      get: { tags: ['Reports'], summary: 'Get structured monthly or yearly financial report', responses: { 200: { description: 'Structured report JSON' } } },
    },
    '/reports/export': {
      get: { tags: ['Reports'], summary: 'Export financial report as PDF, CSV, or JSON', responses: { 200: { description: 'File download' } } },
    },
  },
};

export function setupSwagger(app: Express): void {
  app.get('/api/docs.json', (_req, res) => {
    res.json(openApiSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
}
