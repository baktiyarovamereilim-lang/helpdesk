import { Router } from 'express';
import {
  getUsers,
  createClientUser,
  createStaffUser,
  updateUser,
  updateUserRole,
} from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', getUsers);
router.post('/clients', requireRole(['OWNER', 'ADMIN']), createClientUser);
router.post('/staff', requireRole(['OWNER', 'ADMIN']), createStaffUser);
router.patch('/:userId', updateUser);
router.patch('/:userId/role', requireRole(['OWNER', 'ADMIN']), updateUserRole);

export default router;
