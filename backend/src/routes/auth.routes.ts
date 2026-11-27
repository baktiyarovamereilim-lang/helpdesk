import { Router } from 'express';
import {
  loginWithOneTimeCode,
  loginWithPassword,
  getMe,
  demoSwitchRole,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

// OTP login rate limited to prevent brute force
router.post('/login/code', authRateLimiter, loginWithOneTimeCode);
router.post('/login/password', authRateLimiter, loginWithPassword);
router.get('/me', authenticate, getMe);
router.post('/demo/switch-role', demoSwitchRole);

export default router;
