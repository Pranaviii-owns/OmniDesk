import { Router } from 'express';
import { feedbackSchema, submitFeedback } from '../controllers/feedbackController.js';
import { requireUser } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.post('/', requireUser, validateBody(feedbackSchema), submitFeedback);

export default router;
