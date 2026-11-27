import { Router } from 'express';
import { uploadFile, getAttachmentFile } from '../controllers/attachment.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { uploadMiddleware } from '../middleware/upload.middleware.js';

const router = Router();

// File upload requires authentication
router.post('/upload', authenticate, uploadMiddleware.single('file'), uploadFile);

// File download / view
router.get('/:filename', getAttachmentFile);

export default router;
