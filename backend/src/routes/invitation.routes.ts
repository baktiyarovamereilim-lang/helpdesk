import { Router } from 'express';
import {
  createOrRegenerateCode,
  revokeCode,
  listInvitations,
} from '../controllers/invitation.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';

const router = Router();

router.use(authenticate);
router.use(requireRole(['OWNER', 'ADMIN']));

router.get('/', listInvitations);
router.post('/generate', createOrRegenerateCode);
router.post('/:invitationId/revoke', revokeCode);

export default router;
