import mongoose from 'mongoose';

const knowledgeBaseSourceSchema = new mongoose.Schema(
  {
    knowledgeBaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeBase',
      required: true,
      index: true,
    },
    sourceType: {
      type: String,
      enum: ['url', 'pdf', 'txt', 'docx', 'faq'],
      required: true,
    },
    sourceName: { type: String, required: true, trim: true, maxlength: 240 },
    sourceURL: { type: String, default: '', trim: true },
    storagePath: { type: String, default: '' },
    fileSizeBytes: { type: Number, default: 0 },
    mimeType: { type: String, default: '' },
    contentHash: { type: String, default: '' },
    chunkCount: { type: Number, default: 0 },
    pagesProcessed: { type: Number, default: 0 },
    // Structured FAQ entries stored when sourceType === 'faq'
    faqItems: {
      type: [
        {
          question: { type: String, required: true, trim: true },
          answer: { type: String, required: true, trim: true },
          category: { type: String, default: 'General', trim: true },
        },
      ],
      default: [],
    },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'ready', 'failed'],
      default: 'pending',
    },
    errorMessage: { type: String, default: '' },
    warnings: { type: [String], default: [] },
    lastProcessedAt: { type: Date, default: null },
  },
  {
    collection: 'KnowledgeBaseSources',
    timestamps: true,
  }
);

knowledgeBaseSourceSchema.index({ knowledgeBaseId: 1, contentHash: 1 });

export const KnowledgeBaseSource = mongoose.model('KnowledgeBaseSource', knowledgeBaseSourceSchema);
