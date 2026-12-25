import mongoose from 'mongoose';

const websiteCatalogueSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true, maxlength: 160 },
    sectorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SectorCatalogue',
      required: true,
      index: true,
    },
    officialWebsiteUrl: { type: String, required: true, trim: true },
    normalizedDomain: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: '', trim: true, maxlength: 400 },
    verifiedPolicySources: {
      type: [
        {
          label: { type: String, required: true, trim: true },
          url: { type: String, required: true, trim: true },
        },
      ],
      default: [],
    },
    sharedKnowledgeBaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeBase',
      default: null,
    },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  {
    collection: 'WebsiteCatalogue',
    timestamps: true,
  }
);

websiteCatalogueSchema.index({ sectorId: 1, normalizedDomain: 1 }, { unique: true });

export const WebsiteCatalogue = mongoose.model('WebsiteCatalogue', websiteCatalogueSchema);
