import { Router } from 'express';
import {
  createSavedWebsite,
  createSavedWebsiteSchema,
  deleteSavedWebsite,
  listSavedWebsites,
  updateSavedWebsite,
  updateSavedWebsiteSchema,
} from '../controllers/savedWebsiteController.js';
import { requireUser } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireUser);
router.post('/', validateBody(createSavedWebsiteSchema), createSavedWebsite);
router.get('/', listSavedWebsites);
router.put('/:id', validateBody(updateSavedWebsiteSchema), updateSavedWebsite);
router.delete('/:id', deleteSavedWebsite);

export default router;
