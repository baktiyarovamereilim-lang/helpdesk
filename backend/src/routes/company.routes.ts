import { Router } from 'express';
import { getCompanies, createCompany } from '../controllers/company.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', getCompanies);
router.post('/', requireRole(['OWNER', 'ADMIN']), createCompany);

export default router;
