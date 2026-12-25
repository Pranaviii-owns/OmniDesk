import mongoose from 'mongoose';

const knowledgeBaseSchema = new mongoose.Schema(
  {
    ownerType: {
      type: String,
      enum: ['shared', 'user', 'organization'],
      required: true,
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    knowledgeBaseName: { type: String, required: true, trim: true, maxlength: 200 },
    sourceType: {
      type: String,
      enum: ['url', 'document', 'faq', 'mixed'],
      default: 'mixed',
    },
    status: {
      type: String,
      enum: ['empty', 'processing', 'ready', 'failed'],
      default: 'empty',
    },
    statusMessage: { type: String, default: '' },
    vectorCollectionName: { type: String, required: true, unique: true },
    version: { type: Number, default: 1 },
    isTemporary: { type: Boolean, default: false, index: true },
    expiresAt: { type: Date, default: null, index: true },
    lastProcessedAt: { type: Date, default: null },
    totalChunks: { type: Number, default: 0 },
  },
  {
    collection: 'KnowledgeBases',
    timestamps: true,
  }
);

export const KnowledgeBase = mongoose.model('KnowledgeBase', knowledgeBaseSchema);
