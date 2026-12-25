import { z } from 'zod';
import { KnowledgeBase, SectorCatalogue, UserSavedWebsite } from '../models/index.js';
import { validateUrlSyntax } from '../services/urlSecurity.js';
import {
  authorizeKnowledgeBaseAccess,
  deleteKnowledgeBaseCompletely,
} from '../services/knowledgeBaseService.js';

export const createSavedWebsiteSchema = z.object({
  companyName: z.string().trim().min(1, 'Website display name is required.').max(160),
  websiteUrl: z.string().trim().min(4, 'Website URL is required.').max(2048),
  sectorId: z.string().min(1, 'Sector is required.'),
  knowledgeBaseId: z.string().min(1, 'Knowledge base reference is required.'),
});

export const updateSavedWebsiteSchema = z.object({
  companyName: z.string().trim().min(1).max(160).optional(),
  sectorId: z.string().min(1).optional(),
});

export async function createSavedWebsite(req, res, next) {
  try {
    const { companyName, websiteUrl, sectorId, knowledgeBaseId } = req.validatedBody;
    const { normalizedUrl, normalizedDomain } = validateUrlSyntax(websiteUrl);

    const sector = await SectorCatalogue.findById(sectorId);
    if (!sector) {
      return res.status(404).json({ error: 'Selected sector does not exist.' });
    }

    const kb = await authorizeKnowledgeBaseAccess(knowledgeBaseId, req.user._id);
    if (kb.ownerType !== 'user') {
      return res.status(400).json({ error: 'Only personal knowledge bases can be saved here.' });
    }

    const duplicate = await UserSavedWebsite.findOne({
      userId: req.user._id,
      normalizedDomain,
    });
    if (duplicate) {
      return res.status(409).json({
        error: `You have already saved "${duplicate.companyName}" (${normalizedDomain}) under your catalogue.`,
        existingId: duplicate._id,
      });
    }

    // Promote temporary KB to persistent
    kb.isTemporary = false;
    kb.expiresAt = null;
    kb.knowledgeBaseName = `${companyName} — Personal KB`;
    await kb.save();

    const saved = await UserSavedWebsite.create({
      userId: req.user._id,
      companyName,
      websiteUrl: normalizedUrl,
      normalizedDomain,
      sectorId: sector._id,
      knowledgeBaseId: kb._id,
    });

    const populated = await UserSavedWebsite.findById(saved._id)
      .populate('sectorId', 'sectorName slug icon')
      .populate('knowledgeBaseId', 'status totalChunks lastProcessedAt statusMessage version')
      .lean();

    return res.status(201).json({ savedWebsite: populated });
  } catch (err) {
    return next(err);
  }
}

export async function listSavedWebsites(req, res, next) {
  try {
    const filter = { userId: req.user._id };
    if (req.query.sectorId) {
      filter.sectorId = req.query.sectorId;
    }

    const savedWebsites = await UserSavedWebsite.find(filter)
      .sort({ updatedAt: -1 })
      .populate('sectorId', 'sectorName slug icon')
      .populate('knowledgeBaseId', 'status totalChunks lastProcessedAt statusMessage version')
      .lean();

    return res.json({ savedWebsites });
  } catch (err) {
    return next(err);
  }
}

export async function updateSavedWebsite(req, res, next) {
  try {
    const { companyName, sectorId } = req.validatedBody;
    const saved = await UserSavedWebsite.findOne({ _id: req.params.id, userId: req.user._id });
    if (!saved) {
      return res.status(404).json({ error: 'Saved website not found.' });
    }

    if (sectorId) {
      const sector = await SectorCatalogue.findById(sectorId);
      if (!sector) return res.status(404).json({ error: 'Target sector not found.' });
      saved.sectorId = sector._id;
    }
    if (companyName) {
      saved.companyName = companyName;
      await KnowledgeBase.findByIdAndUpdate(saved.knowledgeBaseId, {
        knowledgeBaseName: `${companyName} — Personal KB`,
      });
    }

    await saved.save();
    const populated = await UserSavedWebsite.findById(saved._id)
      .populate('sectorId', 'sectorName slug icon')
      .populate('knowledgeBaseId', 'status totalChunks lastProcessedAt statusMessage version')
      .lean();

    return res.json({ savedWebsite: populated });
  } catch (err) {
    return next(err);
  }
}

export async function deleteSavedWebsite(req, res, next) {
  try {
    const saved = await UserSavedWebsite.findOne({ _id: req.params.id, userId: req.user._id });
    if (!saved) {
      return res.status(404).json({ error: 'Saved website not found.' });
    }

    const kbId = saved.knowledgeBaseId;
    await UserSavedWebsite.findByIdAndDelete(saved._id);

    // Safely delete associated private KB, files, and vectors
    const kb = await KnowledgeBase.findById(kbId);
    if (kb && kb.ownerType === 'user' && String(kb.ownerId) === String(req.user._id)) {
      await deleteKnowledgeBaseCompletely(kb._id);
    }

    return res.json({ success: true, message: 'Saved website and its private knowledge base were removed.' });
  } catch (err) {
    return next(err);
  }
}
