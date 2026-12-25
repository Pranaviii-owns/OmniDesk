import { z } from 'zod';
import { AgentConfiguration, Organization } from '../models/index.js';
import { validateUrlSyntax } from '../services/urlSecurity.js';
import {
  createKnowledgeBase,
  deleteKnowledgeBaseCompletely,
} from '../services/knowledgeBaseService.js';

export const createOrgSchema = z.object({
  organizationName: z.string().trim().min(2, 'Organization name must be at least 2 characters.').max(160),
  websiteUrl: z.string().trim().max(2048).optional().default(''),
  industry: z.string().trim().min(2, 'Industry is required.').max(100),
  description: z.string().trim().max(1000).optional().default(''),
  preferredLanguage: z.string().trim().min(2).max(60).optional().default('English'),
  logo: z.string().max(400000).optional().default(''),
  saveKnowledgeBase: z.boolean().optional().default(true),
});

export const updateOrgSchema = z.object({
  organizationName: z.string().trim().min(2).max(160).optional(),
  websiteUrl: z.string().trim().max(2048).optional(),
  industry: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(1000).optional(),
  preferredLanguage: z.string().trim().min(2).max(60).optional(),
  logo: z.string().max(400000).optional(),
});

export async function createOrganization(req, res, next) {
  try {
    const data = req.validatedBody;
    let normalizedUrl = '';
    if (data.websiteUrl) {
      normalizedUrl = validateUrlSyntax(data.websiteUrl).normalizedUrl;
    }

    const org = await Organization.create({
      ownerUserId: req.user._id,
      organizationName: data.organizationName,
      websiteUrl: normalizedUrl,
      industry: data.industry,
      description: data.description,
      preferredLanguage: data.preferredLanguage,
      logo: data.logo,
    });

    const kb = await createKnowledgeBase({
      ownerType: 'organization',
      ownerId: org._id,
      knowledgeBaseName: `${org.organizationName} Knowledge Base`,
      sourceType: 'mixed',
      isTemporary: !data.saveKnowledgeBase,
    });

    org.knowledgeBaseId = kb._id;
    await org.save();

    const agent = await AgentConfiguration.create({
      organizationId: org._id,
      agentName: `${org.organizationName} Support AI`,
      welcomeMessage: `Hello! I'm the ${org.organizationName} support assistant. Ask me anything based on our official documentation.`,
      responseLanguage: org.preferredLanguage || 'English',
      responseTone: 'professional and helpful',
      fallbackMessage: `I could not find that in ${org.organizationName}'s knowledge base. Please reach out to our support team directly.`,
      knowledgeBaseId: kb._id,
    });

    return res.status(201).json({
      organization: org,
      knowledgeBase: kb,
      agentConfiguration: agent,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listOrganizations(req, res, next) {
  try {
    const organizations = await Organization.find({ ownerUserId: req.user._id })
      .sort({ updatedAt: -1 })
      .populate('knowledgeBaseId', 'status totalChunks lastProcessedAt isTemporary statusMessage version')
      .lean();

    return res.json({ organizations });
  } catch (err) {
    return next(err);
  }
}

export async function getOrganization(req, res, next) {
  try {
    const org = await Organization.findOne({
      _id: req.params.id,
      ownerUserId: req.user._id,
    })
      .populate('knowledgeBaseId', 'status totalChunks lastProcessedAt isTemporary statusMessage version vectorCollectionName')
      .lean();

    if (!org) {
      return res.status(404).json({ error: 'Organization not found or access denied.' });
    }

    const agentConfiguration = await AgentConfiguration.findOne({ organizationId: org._id }).lean();
    return res.json({ organization: org, agentConfiguration });
  } catch (err) {
    return next(err);
  }
}

export async function updateOrganization(req, res, next) {
  try {
    const org = await Organization.findOne({ _id: req.params.id, ownerUserId: req.user._id });
    if (!org) {
      return res.status(404).json({ error: 'Organization not found or access denied.' });
    }

    const updates = req.validatedBody;
    if (updates.websiteUrl) {
      org.websiteUrl = validateUrlSyntax(updates.websiteUrl).normalizedUrl;
    } else if (updates.websiteUrl === '') {
      org.websiteUrl = '';
    }
    if (updates.organizationName !== undefined) org.organizationName = updates.organizationName;
    if (updates.industry !== undefined) org.industry = updates.industry;
    if (updates.description !== undefined) org.description = updates.description;
    if (updates.preferredLanguage !== undefined) org.preferredLanguage = updates.preferredLanguage;
    if (updates.logo !== undefined) org.logo = updates.logo;

    await org.save();
    return res.json({ organization: org });
  } catch (err) {
    return next(err);
  }
}

export async function deleteOrganization(req, res, next) {
  try {
    const org = await Organization.findOne({ _id: req.params.id, ownerUserId: req.user._id });
    if (!org) {
      return res.status(404).json({ error: 'Organization not found or access denied.' });
    }

    if (org.knowledgeBaseId) {
      await deleteKnowledgeBaseCompletely(org.knowledgeBaseId);
    }
    await AgentConfiguration.deleteMany({ organizationId: org._id });
    await Organization.findByIdAndDelete(org._id);

    return res.json({ success: true, message: 'Organization workspace and all associated data deleted.' });
  } catch (err) {
    return next(err);
  }
}
