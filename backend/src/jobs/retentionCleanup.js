import { KnowledgeBase } from '../models/index.js';
import { deleteKnowledgeBaseCompletely } from '../services/knowledgeBaseService.js';

/**
 * Deletes expired temporary knowledge bases (files, vectors, and Mongo metadata).
 */
export async function cleanupExpiredTemporaryKnowledgeBases() {
  try {
    const now = new Date();
    const expired = await KnowledgeBase.find({
      isTemporary: true,
      expiresAt: { $ne: null, $lte: now },
    }).select('_id knowledgeBaseName');

    if (expired.length === 0) return 0;

    for (const kb of expired) {
      await deleteKnowledgeBaseCompletely(kb._id);
      console.log(`[cleanup] Deleted expired temporary KB: ${kb.knowledgeBaseName} (${kb._id})`);
    }
    return expired.length;
  } catch (err) {
    console.error('[cleanup] Error cleaning expired temporary KBs:', err.message);
    return 0;
  }
}

export function startRetentionCleanupJob(intervalMinutes = 60) {
  const ms = intervalMinutes * 60 * 1000;
  const timer = setInterval(cleanupExpiredTemporaryKnowledgeBases, ms);
  if (timer.unref) timer.unref();
  return timer;
}
