import crypto from 'node:crypto';
import {
  KnowledgeBase,
  KnowledgeBaseSource,
  Organization,
  UserSavedWebsite,
} from '../models/index.js';
import { env } from '../config/env.js';
import { aiServiceClient } from './aiServiceClient.js';
import { storageService } from './storageService.js';

export function generateCollectionName(ownerType, ownerId) {
  const short = crypto.randomBytes(5).toString('hex');
  const prefix = ownerType === 'organization' ? 'org' : ownerType === 'shared' ? 'pub' : 'usr';
  const idPart = ownerId ? String(ownerId).slice(-8) : 'global';
  return `omni_${prefix}_${idPart}_${short}`;
}

export function getTempExpiryDate() {
  return new Date(Date.now() + env.tempKbRetentionHours * 60 * 60 * 1000);
}

export async function createKnowledgeBase({
  ownerType,
  ownerId = null,
  knowledgeBaseName,
  sourceType = 'mixed',
  isTemporary = false,
}) {
  return KnowledgeBase.create({
    ownerType,
    ownerId,
    knowledgeBaseName,
    sourceType,
    status: 'empty',
    vectorCollectionName: generateCollectionName(ownerType, ownerId),
    version: 1,
    isTemporary,
    expiresAt: isTemporary ? getTempExpiryDate() : null,
  });
}

/**
 * Strict ownership check for any KnowledgeBase operation.
 */
export async function authorizeKnowledgeBaseAccess(kbId, userId, { allowSharedRead = false } = {}) {
  const kb = await KnowledgeBase.findById(kbId);
  if (!kb) {
    const err = new Error('Knowledge base not found.');
    err.statusCode = 404;
    throw err;
  }

  if (kb.ownerType === 'shared') {
    if (allowSharedRead) return kb;
    const err = new Error('Shared knowledge bases cannot be modified directly.');
    err.statusCode = 403;
    throw err;
  }

  if (kb.ownerType === 'user') {
    if (String(kb.ownerId) !== String(userId)) {
      const err = new Error('You do not have permission to access this knowledge base.');
      err.statusCode = 403;
      throw err;
    }
    return kb;
  }

  if (kb.ownerType === 'organization') {
    const org = await Organization.findOne({ _id: kb.ownerId, ownerUserId: userId });
    if (!org) {
      const err = new Error('You do not have permission to access this organization knowledge base.');
      err.statusCode = 403;
      throw err;
    }
    return kb;
  }

  const err = new Error('Unauthorized knowledge base access.');
  err.statusCode = 403;
  throw err;
}

export async function recalculateKnowledgeBaseStatus(kbId) {
  const sources = await KnowledgeBaseSource.find({ knowledgeBaseId: kbId });
  const ready = sources.filter((s) => s.processingStatus === 'ready');
  const processing = sources.filter((s) => s.processingStatus === 'processing' || s.processingStatus === 'pending');
  const failed = sources.filter((s) => s.processingStatus === 'failed');
  const totalChunks = ready.reduce((sum, s) => sum + (s.chunkCount || 0), 0);

  let status = 'empty';
  let statusMessage = 'No sources added yet.';
  if (processing.length > 0) {
    status = 'processing';
    statusMessage = `Processing ${processing.length} source(s)...`;
  } else if (ready.length > 0) {
    status = 'ready';
    statusMessage = `${ready.length} source(s) indexed (${totalChunks} chunks).`;
  } else if (failed.length > 0) {
    status = 'failed';
    statusMessage = failed[0].errorMessage || 'Source processing failed.';
  }

  return KnowledgeBase.findByIdAndUpdate(
    kbId,
    {
      status,
      statusMessage,
      totalChunks,
      lastProcessedAt: ready.length > 0 ? new Date() : undefined,
    },
    { new: true }
  );
}

/**
 * Deletes a knowledge base along with all source files, MongoDB records, and Chroma vectors.
 */
export async function deleteKnowledgeBaseCompletely(kbId) {
  const kb = await KnowledgeBase.findById(kbId);
  if (!kb) return false;

  const sources = await KnowledgeBaseSource.find({ knowledgeBaseId: kb._id });
  for (const src of sources) {
    if (src.storagePath) {
      await storageService.deleteFile(src.storagePath);
    }
  }

  await aiServiceClient.deleteCollection(kb.vectorCollectionName);
  await KnowledgeBaseSource.deleteMany({ knowledgeBaseId: kb._id });
  await UserSavedWebsite.deleteMany({ knowledgeBaseId: kb._id });
  await KnowledgeBase.findByIdAndDelete(kb._id);
  return true;
}

export function isSourceStale(source) {
  if (!source.lastProcessedAt) return false;
  const ageMs = Date.now() - new Date(source.lastProcessedAt).getTime();
  const maxAgeMs = env.staleSourceDays * 24 * 60 * 60 * 1000;
  return ageMs > maxAgeMs;
}
