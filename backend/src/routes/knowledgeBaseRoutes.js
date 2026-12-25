import { Router } from 'express';
import {
  createOrInitKnowledgeBase,
  deleteKnowledgeBase,
  deleteSource,
  getKnowledgeBaseStatus,
  ingestFaq,
  ingestFaqSchema,
  ingestUrl,
  ingestUrlSchema,
  listSources,
  persistKnowledgeBase,
  refreshKnowledgeBase,
  uploadDocument,
} from '../controllers/knowledgeBaseController.js';
import { requireUser } from '../middleware/auth.js';
import { ingestLimiter } from '../middleware/rateLimit.js';
import { documentUpload } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireUser);

router.post('/', createOrInitKnowledgeBase);
router.post('/ingest-url', ingestLimiter, validateBody(ingestUrlSchema), ingestUrl);
router.post('/upload', ingestLimiter, documentUpload.single('file'), uploadDocument);
router.post('/:id/faq', ingestLimiter, validateBody(ingestFaqSchema), ingestFaq);
router.post('/:id/persist', persistKnowledgeBase);
router.get('/:id/status', getKnowledgeBaseStatus);
router.get('/:id/sources', listSources);
router.post('/:id/refresh', ingestLimiter, refreshKnowledgeBase);
router.delete('/:id/sources/:sourceId', deleteSource);
router.delete('/:id', deleteKnowledgeBase);

export default router;
