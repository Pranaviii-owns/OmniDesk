import { Router } from 'express';
import {
  deleteMe,
  getMe,
  recordRecentSelection,
  updateMe,
  updateProfileSchema,
} from '../controllers/userController.js';
import { requireFirebaseAuth, requireUser } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.get('/me', requireUser, getMe);
router.put('/me', requireFirebaseAuth, validateBody(updateProfileSchema), updateMe);
router.post('/me/recent-selections', requireUser, recordRecentSelection);
router.delete('/me', requireUser, deleteMe);

export default router;
