import { z } from 'zod';
import { Feedback } from '../models/index.js';
import { authorizeKnowledgeBaseAccess } from '../services/knowledgeBaseService.js';

export const feedbackSchema = z.object({
  knowledgeBaseId: z.string().min(1),
  sourceReference: z.string().trim().max(400).optional().default(''),
  rating: z.enum(['helpful', 'not_helpful']),
});

export async function submitFeedback(req, res, next) {
  try {
    const { knowledgeBaseId, sourceReference, rating } = req.validatedBody;
    await authorizeKnowledgeBaseAccess(knowledgeBaseId, req.user._id, { allowSharedRead: true });

    const feedback = await Feedback.create({
      userId: req.user._id,
      knowledgeBaseId,
      sourceReference,
      rating,
    });

    return res.status(201).json({
      feedback: {
        _id: feedback._id,
        rating: feedback.rating,
        createdAt: feedback.createdAt,
      },
      message: 'Thank you for your feedback!',
    });
  } catch (err) {
    return next(err);
  }
}
