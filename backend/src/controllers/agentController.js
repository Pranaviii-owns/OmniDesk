import { z } from 'zod';
import { AgentConfiguration, Organization } from '../models/index.js';

export const agentConfigSchema = z.object({
  agentName: z.string().trim().min(2, 'Agent name is required.').max(120),
  welcomeMessage: z.string().trim().min(2).max(600).optional(),
  responseLanguage: z.string().trim().min(2).max(60).optional(),
  responseTone: z
    .enum(['professional and helpful', 'friendly and warm', 'concise and direct', 'formal and empathetic'])
    .optional(),
  fallbackMessage: z.string().trim().min(2).max(500).optional(),
});

async function requireOwnedOrg(orgId, userId) {
  const org = await Organization.findOne({ _id: orgId, ownerUserId: userId });
  if (!org) {
    const err = new Error('Organization not found or access denied.');
    err.statusCode = 404;
    throw err;
  }
  return org;
}

export async function createOrReplaceAgent(req, res, next) {
  try {
    const org = await requireOwnedOrg(req.params.id, req.user._id);
    const body = req.validatedBody;

    const agent = await AgentConfiguration.findOneAndUpdate(
      { organizationId: org._id },
      {
        $set: {
          agentName: body.agentName,
          welcomeMessage:
            body.welcomeMessage || `Hello! I'm ${body.agentName}. Ask me anything from our knowledge base.`,
          responseLanguage: body.responseLanguage || org.preferredLanguage || 'English',
          responseTone: body.responseTone || 'professional and helpful',
          fallbackMessage:
            body.fallbackMessage ||
            `I could not find this information in ${org.organizationName}'s documentation.`,
          knowledgeBaseId: org.knowledgeBaseId,
        },
      },
      { upsert: true, new: true }
    );

    return res.status(201).json({ agentConfiguration: agent });
  } catch (err) {
    return next(err);
  }
}

export async function getAgent(req, res, next) {
  try {
    const org = await requireOwnedOrg(req.params.id, req.user._id);
    const agent = await AgentConfiguration.findOne({ organizationId: org._id }).lean();
    if (!agent) {
      return res.status(404).json({ error: 'Agent configuration not found.' });
    }
    return res.json({ agentConfiguration: agent });
  } catch (err) {
    return next(err);
  }
}

export async function updateAgent(req, res, next) {
  try {
    const org = await requireOwnedOrg(req.params.id, req.user._id);
    const updates = req.validatedBody;

    const agent = await AgentConfiguration.findOneAndUpdate(
      { organizationId: org._id },
      { $set: { ...updates, knowledgeBaseId: org.knowledgeBaseId } },
      { new: true, upsert: true }
    );

    return res.json({ agentConfiguration: agent });
  } catch (err) {
    return next(err);
  }
}
