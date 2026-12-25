import mongoose from 'mongoose';

const sectorCatalogueSchema = new mongoose.Schema(
  {
    sectorName: { type: String, required: true, unique: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 400 },
    icon: { type: String, default: 'Globe', trim: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    displayOrder: { type: Number, default: 0 },
  },
  {
    collection: 'SectorCatalogue',
    timestamps: true,
  }
);

export const SectorCatalogue = mongoose.model('SectorCatalogue', sectorCatalogueSchema);
