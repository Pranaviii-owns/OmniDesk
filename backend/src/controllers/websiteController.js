import { WebsiteCatalogue } from '../models/index.js';

export async function listWebsites(req, res, next) {
  try {
    const { sectorId, search } = req.query;
    const filter = { status: 'active' };
    if (sectorId) filter.sectorId = sectorId;
    if (search && typeof search === 'string') {
      filter.companyName = { $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }

    const websites = await WebsiteCatalogue.find(filter)
      .sort({ companyName: 1 })
      .populate('sectorId', 'sectorName slug icon')
      .populate('sharedKnowledgeBaseId', 'status totalChunks lastProcessedAt statusMessage')
      .lean();

    return res.json({
      websites: websites.map((w) => ({
        ...w,
        hasVerifiedSharedKB: Boolean(w.sharedKnowledgeBaseId && w.sharedKnowledgeBaseId.status === 'ready'),
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getWebsite(req, res, next) {
  try {
    const website = await WebsiteCatalogue.findById(req.params.websiteId)
      .populate('sectorId', 'sectorName slug icon')
      .populate('sharedKnowledgeBaseId', 'status totalChunks lastProcessedAt statusMessage version')
      .lean();

    if (!website) {
      return res.status(404).json({ error: 'Company website not found.' });
    }

    return res.json({
      website: {
        ...website,
        hasVerifiedSharedKB: Boolean(
          website.sharedKnowledgeBaseId && website.sharedKnowledgeBaseId.status === 'ready'
        ),
      },
    });
  } catch (err) {
    return next(err);
  }
}
