import { Router } from 'express';
import { getWebsite, listWebsites } from '../controllers/websiteController.js';
import { requireUser } from '../middleware/auth.js';

const router = Router();

router.get('/', requireUser, listWebsites);
router.get('/:websiteId', requireUser, getWebsite);

export default router;
