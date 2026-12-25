import mongoose from 'mongoose';

const userSavedWebsiteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyName: { type: String, required: true, trim: true, maxlength: 160 },
    websiteUrl: { type: String, required: true, trim: true },
    normalizedDomain: { type: String, required: true, lowercase: true, trim: true },
    sectorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SectorCatalogue',
      required: true,
      index: true,
    },
    knowledgeBaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeBase',
      required: true,
    },
  },
  {
    collection: 'UserSavedWebsites',
    timestamps: true,
  }
);

// Prevent duplicate saved websites for the same user and normalized domain
userSavedWebsiteSchema.index({ userId: 1, normalizedDomain: 1 }, { unique: true });

export const UserSavedWebsite = mongoose.model('UserSavedWebsite', userSavedWebsiteSchema);
