import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/auth.validator';
import * as authService from '../services/auth.service';
import { asyncHandler } from '../utils/errors';

const router = Router();

router.post(
  '/register',
  validate({ body: registerSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.registerUser(req.body);
    res.status(201).json({ success: true, data: result });
  }),
);

router.post(
  '/login',
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.loginUser(req.body);
    res.json({ success: true, data: result });
  }),
);

router.post(
  '/refresh',
  validate({ body: refreshSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.rotateRefreshToken(req.body.refreshToken);
    res.json({ success: true, data: result });
  }),
);

router.post(
  '/logout',
  authenticate,
  validate({ body: logoutSchema }),
  asyncHandler(async (req, res) => {
    await authService.logoutUser(req.user!.id, req.body.refreshToken);
    res.json({ success: true, message: 'Logged out successfully.' });
  }),
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await authService.getUserProfile(req.user!.id);
    res.json({ success: true, data: { user } });
  }),
);

router.put(
  '/profile',
  authenticate,
  validate({ body: updateProfileSchema }),
  asyncHandler(async (req, res) => {
    const user = await authService.updateUserProfile(req.user!.id, req.body);
    res.json({ success: true, data: { user } });
  }),
);

router.put(
  '/change-password',
  authenticate,
  validate({ body: changePasswordSchema }),
  asyncHandler(async (req, res) => {
    await authService.changeUserPassword(
      req.user!.id,
      req.body.currentPassword,
      req.body.newPassword,
    );
    res.json({ success: true, message: 'Password updated successfully. Please log in again.' });
  }),
);

router.post(
  '/forgot-password',
  validate({ body: forgotPasswordSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.initiatePasswordReset(req.body.email);
    res.json({ success: true, data: result });
  }),
);

router.post(
  '/reset-password',
  validate({ body: resetPasswordSchema }),
  asyncHandler(async (req, res) => {
    await authService.completePasswordReset(req.body.token, req.body.newPassword);
    res.json({ success: true, message: 'Password has been reset successfully.' });
  }),
);

export default router;
