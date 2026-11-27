import { Router } from 'express';
import { getOverviewStats } from '../controllers/analytics.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/overview', getOverviewStats);

export default router;
