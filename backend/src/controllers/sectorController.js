import { KnowledgeBase, SectorCatalogue, UserSavedWebsite, WebsiteCatalogue } from '../models/index.js';

export async function listSectors(req, res, next) {
  try {
    const sectors = await SectorCatalogue.find({ status: 'active' }).sort({ displayOrder: 1, sectorName: 1 }).lean();

    const catalogueCounts = await WebsiteCatalogue.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$sectorId', count: { $sum: 1 } } },
    ]);
    const catMap = new Map(catalogueCounts.map((c) => [String(c._id), c.count]));

    let savedMap = new Map();
    if (req.user) {
      const savedCounts = await UserSavedWebsite.aggregate([
        { $match: { userId: req.user._id } },
        { $group: { _id: '$sectorId', count: { $sum: 1 } } },
      ]);
      savedMap = new Map(savedCounts.map((s) => [String(s._id), s.count]));
    }

    const enriched = sectors.map((sector) => {
      const id = String(sector._id);
      const predefinedCount = catMap.get(id) || 0;
      const savedCount = savedMap.get(id) || 0;
      return {
        ...sector,
        predefinedCount,
        savedCount,
        availableWebsitesCount: predefinedCount + savedCount,
      };
    });

    return res.json({ sectors: enriched });
  } catch (err) {
    return next(err);
  }
}

export async function getSectorWebsites(req, res, next) {
  try {
    const { sectorId } = req.params;
    const sector = await SectorCatalogue.findById(sectorId).lean();
    if (!sector) {
      return res.status(404).json({ error: 'Sector not found.' });
    }

    const predefined = await WebsiteCatalogue.find({ sectorId: sector._id, status: 'active' })
      .sort({ companyName: 1 })
      .populate('sharedKnowledgeBaseId', 'status totalChunks lastProcessedAt statusMessage')
      .lean();

    const savedRaw = req.user
      ? await UserSavedWebsite.find({ userId: req.user._id, sectorId: sector._id })
          .sort({ updatedAt: -1 })
          .populate('knowledgeBaseId', 'status totalChunks lastProcessedAt statusMessage version')
          .lean()
      : [];

    // Check if the user already has a private KB matching any predefined company domain? No — keep separate clearly.
    const savedWebsites = savedRaw.map((item) => ({
      ...item,
      isCustom: true,
      knowledgeBase: item.knowledgeBaseId || null,
    }));

    const websites = predefined.map((site) => ({
      ...site,
      isCustom: false,
      hasVerifiedSharedKB: Boolean(
        site.sharedKnowledgeBaseId && site.sharedKnowledgeBaseId.status === 'ready'
      ),
      knowledgeBase: site.sharedKnowledgeBaseId || null,
    }));

    // Include ready check summary
    const readySharedCount = await KnowledgeBase.countDocuments({
      _id: { $in: predefined.map((p) => p.sharedKnowledgeBaseId?._id).filter(Boolean) },
      status: 'ready',
    });

    return res.json({
      sector,
      websites,
      savedWebsites,
      readySharedCount,
    });
  } catch (err) {
    return next(err);
  }
}
