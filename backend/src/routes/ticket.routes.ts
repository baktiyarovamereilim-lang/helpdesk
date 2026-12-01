
import { Router } from 'express';
import {
  getTickets,
  getTicketById,
  createTicket,
  updateTicketStatus,
  assignDeveloper,
  deleteTicket,
} from '../controllers/ticket.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', getTickets);
router.get('/:ticketId', getTicketById);
router.post('/', createTicket);

router.patch('/:ticketId/status', updateTicketStatus);
router.patch(
  '/:ticketId/assign',
  requireRole(['OWNER', 'ADMIN']),
  assignDeveloper
);

router.delete('/:ticketId', deleteTicket);

export default router;
