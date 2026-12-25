import crypto from 'node:crypto';
import path from 'node:path';
import { z } from 'zod';
import {
  KnowledgeBase,
  KnowledgeBaseSource,
  Organization,
  SectorCatalogue,
  UserSavedWebsite,
} from '../models/index.js';
import { aiServiceClient } from '../services/aiServiceClient.js';
import { storageService } from '../services/storageService.js';
import { validatePublicUrlWithDns } from '../services/urlSecurity.js';
import { verifyFileMagicBytes } from '../middleware/upload.js';
import {
  authorizeKnowledgeBaseAccess,
  createKnowledgeBase,
  deleteKnowledgeBaseCompletely,
  isSourceStale,
  recalculateKnowledgeBaseStatus,
} from '../services/knowledgeBaseService.js';

export const ingestUrlSchema = z.object({
  url: z.string().trim().min(4, 'Website URL is required.').max(2048),
  knowledgeBaseId: z.string().optional(),
  organizationId: z.string().optional(),
  displayName: z.string().trim().max(160).optional(),
  sectorId: z.string().optional(),
  isTemporary: z.boolean().optional().default(true),
  maxPages: z.number().int().min(1).max(20).optional(),
});

export const ingestFaqSchema = z.object({
  sourceName: z.string().trim().min(1).max(160).default('Manual FAQ'),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(2, 'Question is required.').max(1000),
        answer: z.string().trim().min(2, 'Answer is required.').max(5000),
        category: z.string().trim().max(120).default('General'),
      })
    )
    .min(1, 'At least one FAQ item is required.')
    .max(100),
});

export async function createOrInitKnowledgeBase(req, res, next) {
  try {
    const { knowledgeBaseName, organizationId, isTemporary = true } = req.body || {};

    let ownerType = 'user';
    let ownerId = req.user._id;
    if (organizationId) {
      const org = await Organization.findOne({ _id: organizationId, ownerUserId: req.user._id });
      if (!org) {
        return res.status(404).json({ error: 'Organization not found or access denied.' });
      }
      ownerType = 'organization';
      ownerId = org._id;
    }

    const kb = await createKnowledgeBase({
      ownerType,
      ownerId,
      knowledgeBaseName: knowledgeBaseName || 'Custom Knowledge Base',
      sourceType: 'mixed',
      isTemporary: Boolean(isTemporary),
    });

    if (organizationId) {
      await Organization.findByIdAndUpdate(organizationId, { knowledgeBaseId: kb._id });
    }

    return res.status(201).json({ knowledgeBase: kb });
  } catch (err) {
    return next(err);
  }
}

export async function persistKnowledgeBase(req, res, next) {
  try {
    const kb = await authorizeKnowledgeBaseAccess(req.params.id, req.user._id);
    kb.isTemporary = false;
    kb.expiresAt = null;
    await kb.save();
    return res.json({ knowledgeBase: kb, message: 'Knowledge base saved for future use.' });
  } catch (err) {
    return next(err);
  }
}

export async function ingestUrl(req, res, next) {
  let source = null;
  try {
    const { url, knowledgeBaseId, organizationId, displayName, sectorId, isTemporary, maxPages } =
      req.validatedBody;

    // 1. Validate URL + DNS against SSRF rules
    const { normalizedUrl, normalizedDomain } = await validatePublicUrlWithDns(url);

    // 2. Determine or create the target KnowledgeBase with strict ownership
    let kb;
    let sectorName = '';
    if (sectorId) {
      const sector = await SectorCatalogue.findById(sectorId).lean();
      if (sector) sectorName = sector.sectorName;
    }

    if (knowledgeBaseId) {
      kb = await authorizeKnowledgeBaseAccess(knowledgeBaseId, req.user._id);
    } else if (organizationId) {
      const org = await Organization.findOne({ _id: organizationId, ownerUserId: req.user._id });
      if (!org) {
        return res.status(404).json({ error: 'Organization not found or access denied.' });
      }
      if (org.knowledgeBaseId) {
        kb = await KnowledgeBase.findById(org.knowledgeBaseId);
      }
      if (!kb) {
        kb = await createKnowledgeBase({
          ownerType: 'organization',
          ownerId: org._id,
          knowledgeBaseName: `${org.organizationName} Knowledge Base`,
          sourceType: 'mixed',
          isTemporary: Boolean(isTemporary),
        });
        org.knowledgeBaseId = kb._id;
        await org.save();
      }
    } else {
      kb = await createKnowledgeBase({
        ownerType: 'user',
        ownerId: req.user._id,
        knowledgeBaseName: displayName || normalizedDomain,
        sourceType: 'url',
        isTemporary: Boolean(isTemporary),
      });
    }

    // 3. Duplicate URL check inside the same KB
    const duplicate = await KnowledgeBaseSource.findOne({
      knowledgeBaseId: kb._id,
      sourceType: 'url',
      sourceURL: normalizedUrl,
      processingStatus: 'ready',
    });

    const sourceName = displayName || normalizedDomain;
    source = duplicate
      ? duplicate
      : await KnowledgeBaseSource.create({
          knowledgeBaseId: kb._id,
          sourceType: 'url',
          sourceName,
          sourceURL: normalizedUrl,
          processingStatus: 'processing',
        });

    if (duplicate) {
      source.processingStatus = 'processing';
      source.errorMessage = '';
      await source.save();
    }

    kb.status = 'processing';
    kb.statusMessage = `Retrieving permitted policy pages from ${normalizedDomain}...`;
    await kb.save();

    // 4. Call FastAPI RAG service
    const aiResult = await aiServiceClient.ingestUrl({
      knowledge_base_id: String(kb._id),
      collection_name: kb.vectorCollectionName,
      url: normalizedUrl,
      source_document_id: String(source._id),
      source_name: sourceName,
      user_id: kb.ownerType === 'user' ? String(req.user._id) : undefined,
      organization_id: kb.ownerType === 'organization' ? String(kb.ownerId) : undefined,
      sector: sectorName || undefined,
      max_pages: maxPages,
      replace_source_id: duplicate ? String(source._id) : undefined,
    });

    source.contentHash = aiResult.content_hash || '';
    source.chunkCount = aiResult.chunks_created || 0;
    source.pagesProcessed = aiResult.pages_processed || 1;
    source.warnings = aiResult.warnings || [];
    source.processingStatus = 'ready';
    source.errorMessage = '';
    source.lastProcessedAt = new Date();
    await source.save();

    const updatedKb = await recalculateKnowledgeBaseStatus(kb._id);

    // Check if this normalized domain already exists in user's saved websites
    const alreadySaved =
      kb.ownerType === 'user'
        ? Boolean(
            await UserSavedWebsite.exists({
              userId: req.user._id,
              normalizedDomain,
            })
          )
        : false;

    return res.status(201).json({
      knowledgeBase: updatedKb,
      source,
      normalizedUrl,
      normalizedDomain,
      alreadySaved,
      ingestionSummary: {
        pagesProcessed: aiResult.pages_processed,
        chunksCreated: aiResult.chunks_created,
        duplicatesSkipped: aiResult.duplicates_skipped,
        ingestedSources: aiResult.ingested_sources || [],
        warnings: aiResult.warnings || [],
      },
    });
  } catch (err) {
    if (source) {
      source.processingStatus = 'failed';
      source.errorMessage = err.message || 'URL ingestion failed.';
      await source.save().catch(() => {});
      await recalculateKnowledgeBaseStatus(source.knowledgeBaseId).catch(() => {});
    }
    return next(err);
  }
}

export async function uploadDocument(req, res, next) {
  let source = null;
  let storedPath = '';
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please attach a PDF, DOCX, TXT, or MD file.' });
    }

    const { originalname, buffer, mimetype, size } = req.file;
    const magicCheck = verifyFileMagicBytes(buffer, originalname);
    if (!magicCheck.valid) {
      return res.status(400).json({ error: magicCheck.error });
    }

    const { knowledgeBaseId, organizationId, displayName, isTemporary = 'true' } = req.body || {};

    let kb;
    if (knowledgeBaseId) {
      kb = await authorizeKnowledgeBaseAccess(knowledgeBaseId, req.user._id);
    } else if (organizationId) {
      const org = await Organization.findOne({ _id: organizationId, ownerUserId: req.user._id });
      if (!org) {
        return res.status(404).json({ error: 'Organization not found or access denied.' });
      }
      if (org.knowledgeBaseId) {
        kb = await KnowledgeBase.findById(org.knowledgeBaseId);
      }
      if (!kb) {
        kb = await createKnowledgeBase({
          ownerType: 'organization',
          ownerId: org._id,
          knowledgeBaseName: `${org.organizationName} Knowledge Base`,
          sourceType: 'mixed',
          isTemporary: isTemporary === 'true' || isTemporary === true,
        });
        org.knowledgeBaseId = kb._id;
        await org.save();
      }
    } else {
      kb = await createKnowledgeBase({
        ownerType: 'user',
        ownerId: req.user._id,
        knowledgeBaseName: displayName || originalname,
        sourceType: 'document',
        isTemporary: isTemporary === 'true' || isTemporary === true,
      });
    }

    // Duplicate file detection via SHA-256 of raw buffer
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');
    const existingDup = await KnowledgeBaseSource.findOne({
      knowledgeBaseId: kb._id,
      contentHash: fileHash,
      processingStatus: 'ready',
    });
    if (existingDup) {
      return res.status(409).json({
        error: `This document appears identical to "${existingDup.sourceName}", which is already indexed in this knowledge base.`,
      });
    }

    const ext = path.extname(originalname).toLowerCase().replace('.', '');
    const sourceType = ['pdf', 'docx', 'txt'].includes(ext) ? ext : 'txt';

    const savedFile = await storageService.saveFile(buffer, originalname, String(kb._id));
    storedPath = savedFile.storagePath;

    source = await KnowledgeBaseSource.create({
      knowledgeBaseId: kb._id,
      sourceType,
      sourceName: displayName || originalname,
      storagePath: storedPath,
      fileSizeBytes: size,
      mimeType: mimetype,
      contentHash: fileHash,
      processingStatus: 'processing',
    });

    kb.status = 'processing';
    kb.statusMessage = `Processing document "${originalname}"...`;
    await kb.save();

    const aiResult = await aiServiceClient.ingestDocument({
      fileBuffer: buffer,
      filename: originalname,
      mimeType: mimetype || 'application/octet-stream',
      metadata: {
        knowledge_base_id: String(kb._id),
        collection_name: kb.vectorCollectionName,
        source_document_id: String(source._id),
        source_name: source.sourceName,
        user_id: kb.ownerType === 'user' ? String(req.user._id) : undefined,
        organization_id: kb.ownerType === 'organization' ? String(kb.ownerId) : undefined,
      },
    });

    source.chunkCount = aiResult.chunks_created || 0;
    source.pagesProcessed = aiResult.pages_processed || 1;
    source.warnings = aiResult.warnings || [];
    source.processingStatus = 'ready';
    source.lastProcessedAt = new Date();
    await source.save();

    const updatedKb = await recalculateKnowledgeBaseStatus(kb._id);

    return res.status(201).json({
      knowledgeBase: updatedKb,
      source,
      ingestionSummary: {
        pagesProcessed: aiResult.pages_processed,
        chunksCreated: aiResult.chunks_created,
        duplicatesSkipped: aiResult.duplicates_skipped,
        warnings: aiResult.warnings || [],
      },
    });
  } catch (err) {
    if (source) {
      source.processingStatus = 'failed';
      source.errorMessage = err.message || 'Document processing failed.';
      await source.save().catch(() => {});
      await recalculateKnowledgeBaseStatus(source.knowledgeBaseId).catch(() => {});
    } else if (storedPath) {
      await storageService.deleteFile(storedPath).catch(() => {});
    }
    return next(err);
  }
}

export async function ingestFaq(req, res, next) {
  let source = null;
  try {
    const kb = await authorizeKnowledgeBaseAccess(req.params.id, req.user._id);
    const { sourceName, faqs } = req.validatedBody;

    source = await KnowledgeBaseSource.create({
      knowledgeBaseId: kb._id,
      sourceType: 'faq',
      sourceName,
      faqItems: faqs,
      processingStatus: 'processing',
    });

    kb.status = 'processing';
    kb.statusMessage = `Indexing ${faqs.length} FAQ entry/entries...`;
    await kb.save();

    const aiResult = await aiServiceClient.ingestFaq({
      knowledge_base_id: String(kb._id),
      collection_name: kb.vectorCollectionName,
      source_document_id: String(source._id),
      source_name: sourceName,
      user_id: kb.ownerType === 'user' ? String(req.user._id) : undefined,
      organization_id: kb.ownerType === 'organization' ? String(kb.ownerId) : undefined,
      faqs,
    });

    source.contentHash = aiResult.content_hash || '';
    source.chunkCount = aiResult.chunks_created || faqs.length;
    source.pagesProcessed = faqs.length;
    source.processingStatus = 'ready';
    source.lastProcessedAt = new Date();
    await source.save();

    const updatedKb = await recalculateKnowledgeBaseStatus(kb._id);
    return res.status(201).json({ knowledgeBase: updatedKb, source });
  } catch (err) {
    if (source) {
      source.processingStatus = 'failed';
      source.errorMessage = err.message || 'FAQ indexing failed.';
      await source.save().catch(() => {});
      await recalculateKnowledgeBaseStatus(source.knowledgeBaseId).catch(() => {});
    }
    return next(err);
  }
}

export async function getKnowledgeBaseStatus(req, res, next) {
  try {
    const kb = await authorizeKnowledgeBaseAccess(req.params.id, req.user._id, {
      allowSharedRead: true,
    });
    const sources = await KnowledgeBaseSource.find({ knowledgeBaseId: kb._id })
      .sort({ updatedAt: -1 })
      .lean();

    const staleCount = sources.filter(isSourceStale).length;
    return res.json({
      knowledgeBase: kb,
      sourcesCount: sources.length,
      readySourcesCount: sources.filter((s) => s.processingStatus === 'ready').length,
      staleSourcesCount: staleCount,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listSources(req, res, next) {
  try {
    const kb = await authorizeKnowledgeBaseAccess(req.params.id, req.user._id, {
      allowSharedRead: true,
    });
    const sources = await KnowledgeBaseSource.find({ knowledgeBaseId: kb._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      sources: sources.map((s) => ({
        ...s,
        isStale: isSourceStale(s),
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function refreshKnowledgeBase(req, res, next) {
  try {
    const kb = await authorizeKnowledgeBaseAccess(req.params.id, req.user._id);
    const urlSources = await KnowledgeBaseSource.find({
      knowledgeBaseId: kb._id,
      sourceType: 'url',
    });

    if (urlSources.length === 0) {
      return res.status(400).json({ error: 'No website URL sources found to refresh in this knowledge base.' });
    }

    kb.status = 'processing';
    kb.statusMessage = 'Refreshing website policy sources...';
    kb.version = (kb.version || 1) + 1;
    await kb.save();

    const results = [];
    for (const src of urlSources) {
      try {
        await validatePublicUrlWithDns(src.sourceURL);
        const aiResult = await aiServiceClient.ingestUrl({
          knowledge_base_id: String(kb._id),
          collection_name: kb.vectorCollectionName,
          url: src.sourceURL,
          source_document_id: String(src._id),
          source_name: src.sourceName,
          user_id: kb.ownerType === 'user' ? String(req.user._id) : undefined,
          organization_id: kb.ownerType === 'organization' ? String(kb.ownerId) : undefined,
          replace_source_id: String(src._id),
        });
        src.contentHash = aiResult.content_hash || src.contentHash;
        src.chunkCount = aiResult.chunks_created || 0;
        src.pagesProcessed = aiResult.pages_processed || 1;
        src.warnings = aiResult.warnings || [];
        src.processingStatus = 'ready';
        src.errorMessage = '';
        src.lastProcessedAt = new Date();
        await src.save();
        results.push({ sourceId: src._id, status: 'ready', chunks: src.chunkCount });
      } catch (err) {
        src.processingStatus = 'failed';
        src.errorMessage = err.message;
        await src.save();
        results.push({ sourceId: src._id, status: 'failed', error: err.message });
      }
    }

    const updatedKb = await recalculateKnowledgeBaseStatus(kb._id);
    return res.json({ knowledgeBase: updatedKb, refreshed: results });
  } catch (err) {
    return next(err);
  }
}

export async function deleteSource(req, res, next) {
  try {
    const kb = await authorizeKnowledgeBaseAccess(req.params.id, req.user._id);
    const source = await KnowledgeBaseSource.findOne({
      _id: req.params.sourceId,
      knowledgeBaseId: kb._id,
    });
    if (!source) {
      return res.status(404).json({ error: 'Source document not found.' });
    }

    await aiServiceClient.deleteSource(kb.vectorCollectionName, String(source._id));
    if (source.storagePath) {
      await storageService.deleteFile(source.storagePath);
    }
    await KnowledgeBaseSource.findByIdAndDelete(source._id);
    const updatedKb = await recalculateKnowledgeBaseStatus(kb._id);

    return res.json({ success: true, knowledgeBase: updatedKb });
  } catch (err) {
    return next(err);
  }
}

export async function deleteKnowledgeBase(req, res, next) {
  try {
    const kb = await authorizeKnowledgeBaseAccess(req.params.id, req.user._id);
    if (kb.ownerType === 'organization') {
      await Organization.findByIdAndUpdate(kb.ownerId, { knowledgeBaseId: null });
    }
    await deleteKnowledgeBaseCompletely(kb._id);
    return res.json({ success: true, message: 'Knowledge base and associated vectors deleted.' });
  } catch (err) {
    return next(err);
  }
}
