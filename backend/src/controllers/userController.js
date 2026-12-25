import { z } from 'zod';
import {
  AgentConfiguration,
  Feedback,
  KnowledgeBase,
  Organization,
  User,
  UserSavedWebsite,
} from '../models/index.js';
import { deleteFirebaseUser } from '../config/firebase.js';
import { deleteKnowledgeBaseCompletely } from '../services/knowledgeBaseService.js';

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120).optional(),
  preferredLanguage: z.string().trim().min(2).max(60).optional(),
});

export async function getMe(req, res, next) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(404).json({ error: 'User profile not found.' });
    }
    const [savedWebsitesCount, organizationsCount] = await Promise.all([
      UserSavedWebsite.countDocuments({ userId: user._id }),
      Organization.countDocuments({ ownerUserId: user._id }),
    ]);

    return res.json({
      user: {
        _id: user._id,
        firebaseUid: user.firebaseUid,
        fullName: user.fullName,
        email: user.email,
        preferredLanguage: user.preferredLanguage,
        recentSelections: user.recentSelections || [],
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      stats: {
        savedWebsitesCount,
        organizationsCount,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const { fullName, preferredLanguage } = req.validatedBody;
    const updates = {};
    if (fullName !== undefined) updates.fullName = fullName;
    if (preferredLanguage !== undefined) updates.preferredLanguage = preferredLanguage;

    const user = await User.findOneAndUpdate(
      { firebaseUid: req.auth.firebaseUid },
      {
        $set: updates,
        $setOnInsert: {
          firebaseUid: req.auth.firebaseUid,
          email: req.auth.email || `${req.auth.firebaseUid}@unknown.local`,
          fullName: fullName || req.auth.name || 'OmniAI User',
        },
      },
      { upsert: true, new: true }
    );

    return res.json({
      user: {
        _id: user._id,
        firebaseUid: user.firebaseUid,
        fullName: user.fullName,
        email: user.email,
        preferredLanguage: user.preferredLanguage,
        recentSelections: user.recentSelections || [],
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function recordRecentSelection(req, res, next) {
  try {
    const { companyName, sectorName = '', websiteId = null, savedWebsiteId = null } = req.body || {};
    if (!companyName || typeof companyName !== 'string') {
      return res.status(400).json({ error: 'companyName is required.' });
    }

    const user = req.user;
    const filtered = (user.recentSelections || []).filter(
      (item) => item.companyName.toLowerCase() !== companyName.trim().toLowerCase()
    );
    const updated = [
      {
        companyName: companyName.trim().slice(0, 160),
        sectorName: String(sectorName).trim().slice(0, 100),
        websiteId: websiteId || null,
        savedWebsiteId: savedWebsiteId || null,
        selectedAt: new Date(),
      },
      ...filtered,
    ].slice(0, 6);

    user.recentSelections = updated;
    await user.save();
    return res.json({ recentSelections: user.recentSelections });
  } catch (err) {
    return next(err);
  }
}

export async function deleteMe(req, res, next) {
  try {
    const userId = req.user._id;
    const firebaseUid = req.user.firebaseUid;

    // Delete all private user KBs
    const userKbs = await KnowledgeBase.find({ ownerType: 'user', ownerId: userId }).select('_id');
    for (const kb of userKbs) {
      await deleteKnowledgeBaseCompletely(kb._id);
    }

    // Delete all owned organizations, their KBs, and agent configs
    const orgs = await Organization.find({ ownerUserId: userId }).select('_id knowledgeBaseId');
    for (const org of orgs) {
      if (org.knowledgeBaseId) {
        await deleteKnowledgeBaseCompletely(org.knowledgeBaseId);
      }
      await AgentConfiguration.deleteMany({ organizationId: org._id });
    }

    await Organization.deleteMany({ ownerUserId: userId });
    await UserSavedWebsite.deleteMany({ userId });
    await Feedback.deleteMany({ userId });
    await User.findByIdAndDelete(userId);
    await deleteFirebaseUser(firebaseUid);

    return res.json({ success: true, message: 'Your account and associated private data have been deleted.' });
  } catch (err) {
    return next(err);
  }
}
