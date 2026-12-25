import { Router } from 'express';
import {
  createOrgSchema,
  createOrganization,
  deleteOrganization,
  getOrganization,
  listOrganizations,
  updateOrgSchema,
  updateOrganization,
} from '../controllers/organizationController.js';
import {
  agentConfigSchema,
  createOrReplaceAgent,
  getAgent,
  updateAgent,
} from '../controllers/agentController.js';
import { requireUser } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireUser);

router.post('/', validateBody(createOrgSchema), createOrganization);
router.get('/', listOrganizations);
router.get('/:id', getOrganization);
router.put('/:id', validateBody(updateOrgSchema), updateOrganization);
router.delete('/:id', deleteOrganization);

router.post('/:id/agent', validateBody(agentConfigSchema), createOrReplaceAgent);
router.get('/:id/agent', getAgent);
router.put('/:id/agent', validateBody(agentConfigSchema.partial()), updateAgent);

export default router;
