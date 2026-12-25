import { Router } from 'express';
import mongoose from 'mongoose';
import { isFirebaseReady } from '../config/firebase.js';
import { aiServiceClient } from '../services/aiServiceClient.js';
import userRoutes from './userRoutes.js';
import sectorRoutes from './sectorRoutes.js';
import websiteRoutes from './websiteRoutes.js';
import savedWebsiteRoutes from './savedWebsiteRoutes.js';
import knowledgeBaseRoutes from './knowledgeBaseRoutes.js';
import organizationRoutes from './organizationRoutes.js';
import chatRoutes from './chatRoutes.js';
import feedbackRoutes from './feedbackRoutes.js';

const router = Router();

router.get('/health', async (req, res) => {
  const aiStatus = await aiServiceClient.checkHealth();
  res.json({
    status: 'ok',
    service: 'omniai-backend',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    firebaseConfigured: isFirebaseReady(),
    aiService: aiStatus,
  });
});

router.use('/users', userRoutes);
router.use('/sectors', sectorRoutes);
router.use('/websites', websiteRoutes);
router.use('/saved-websites', savedWebsiteRoutes);
router.use('/knowledge-bases', knowledgeBaseRoutes);
router.use('/organizations', organizationRoutes);
router.use('/chat', chatRoutes);
router.use('/feedback', feedbackRoutes);

export default router;
