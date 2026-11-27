import { Router } from 'express';
import { getTicketMessages, sendTicketMessage } from '../controllers/message.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/:ticketId', getTicketMessages);
router.post('/:ticketId', sendTicketMessage);

export default router;
