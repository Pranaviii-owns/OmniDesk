import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    ownerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    organizationName: { type: String, required: true, trim: true, maxlength: 160 },
    websiteUrl: { type: String, default: '', trim: true },
    industry: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', trim: true, maxlength: 1000 },
    preferredLanguage: { type: String, default: 'English', trim: true, maxlength: 60 },
    logo: { type: String, default: '' },
    knowledgeBaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeBase',
      default: null,
    },
  },
  {
    collection: 'Organizations',
    timestamps: true,
  }
);

export const Organization = mongoose.model('Organization', organizationSchema);
