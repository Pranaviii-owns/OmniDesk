import { z } from 'zod';
import { AgentConfiguration, Organization } from '../models/index.js';
import { aiServiceClient } from '../services/aiServiceClient.js';
import { authorizeKnowledgeBaseAccess } from '../services/knowledgeBaseService.js';

export const chatQuerySchema = z.object({
  knowledgeBaseId: z.string().min(1, 'Knowledge base ID is required.'),
  query: z.string().trim().min(1, 'Please enter a question.').max(2000),
  language: z.string().trim().min(2).max(60).optional(),
  companyName: z.string().trim().max(160).optional(),
  organizationId: z.string().optional(),
  // Temporary in-memory context from client session ONLY — NEVER persisted to MongoDB
  conversationContext: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(10)
    .optional()
    .default([]),
});

export async function queryChat(req, res, next) {
  try {
    const { knowledgeBaseId, query, language, companyName, organizationId, conversationContext } =
      req.validatedBody;

    // Enforce strict user / organization isolation
    const kb = await authorizeKnowledgeBaseAccess(knowledgeBaseId, req.user._id, {
      allowSharedRead: true,
    });

    if (kb.status !== 'ready') {
      return res.status(409).json({
        error:
          kb.status === 'processing'
            ? 'This knowledge base is still being processed. Please wait until indexing completes.'
            : 'This knowledge base is not ready yet. Please add a policy URL or upload a document first.',
        status: kb.status,
      });
    }

    let agentName = 'OmniAI Support Assistant';
    let responseTone = 'professional and helpful';
    let fallbackMessage = undefined;
    let resolvedLanguage = language || req.user.preferredLanguage || 'English';
    let resolvedCompany = companyName || kb.knowledgeBaseName;

    if (kb.ownerType === 'organization' || organizationId) {
      const orgId = kb.ownerType === 'organization' ? kb.ownerId : organizationId;
      const org = await Organization.findOne({ _id: orgId, ownerUserId: req.user._id }).lean();
      if (!org) {
        return res.status(403).json({ error: 'Access to this organization agent is denied.' });
      }
      resolvedCompany = org.organizationName;
      const agent = await AgentConfiguration.findOne({ organizationId: org._id }).lean();
      if (agent) {
        agentName = agent.agentName;
        responseTone = agent.responseTone;
        fallbackMessage = agent.fallbackMessage;
        if (!language) resolvedLanguage = agent.responseLanguage;
      }
    }

    const aiResponse = await aiServiceClient.query({
      knowledge_base_id: String(kb._id),
      collection_name: kb.vectorCollectionName,
      query,
      language: resolvedLanguage,
      user_id: kb.ownerType === 'user' ? String(req.user._id) : undefined,
      organization_id: kb.ownerType === 'organization' ? String(kb.ownerId) : undefined,
      agent_name: agentName,
      response_tone: responseTone,
      fallback_message: fallbackMessage,
      company_name: resolvedCompany,
      conversation_context: conversationContext,
    });

    // Return grounded answer and citations directly — do NOT persist conversation content!
    return res.json({
      answer: aiResponse.answer,
      foundInSources: aiResponse.found_in_sources,
      confidence: aiResponse.confidence,
      language: aiResponse.language,
      sources: aiResponse.sources || [],
      retrievedChunks: aiResponse.retrieved_chunks,
      clarificationNeeded: aiResponse.clarification_needed,
      warnings: aiResponse.warnings || [],
    });
  } catch (err) {
    return next(err);
  }
}
