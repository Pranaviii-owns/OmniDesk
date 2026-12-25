import { Router } from 'express';
import { getSectorWebsites, listSectors } from '../controllers/sectorController.js';
import { requireUser } from '../middleware/auth.js';

const router = Router();

router.get('/', requireUser, listSectors);
router.get('/:sectorId/websites', requireUser, getSectorWebsites);

export default router;
