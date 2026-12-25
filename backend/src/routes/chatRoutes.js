import { Router } from 'express';
import { chatQuerySchema, queryChat } from '../controllers/chatController.js';
import { requireUser } from '../middleware/auth.js';
import { chatLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.post('/query', requireUser, chatLimiter, validateBody(chatQuerySchema), queryChat);

export default router;
