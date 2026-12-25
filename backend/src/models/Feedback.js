import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    knowledgeBaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeBase',
      required: true,
      index: true,
    },
    // Stores only a non-sensitive source reference (URL/doc name), NEVER user prompts or answers
    sourceReference: { type: String, default: '', trim: true, maxlength: 400 },
    rating: { type: String, enum: ['helpful', 'not_helpful'], required: true },
  },
  {
    collection: 'Feedback',
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const Feedback = mongoose.model('Feedback', feedbackSchema);
