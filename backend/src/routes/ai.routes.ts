import { Router } from 'express';
import { askAI, getAIHistory, getKnowledgeBase } from '../controllers/ai.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.post('/chat', askAI);
router.get('/history', getAIHistory);
router.get('/knowledge-base', getKnowledgeBase);

export default router;
