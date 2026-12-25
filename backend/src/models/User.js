import mongoose from 'mongoose';

const recentSelectionSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true, maxlength: 160 },
    sectorName: { type: String, default: '', trim: true, maxlength: 100 },
    websiteId: { type: mongoose.Schema.Types.ObjectId, ref: 'WebsiteCatalogue', default: null },
    savedWebsiteId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserSavedWebsite', default: null },
    selectedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    firebaseUid: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    preferredLanguage: { type: String, default: 'English', trim: true, maxlength: 60 },
    // Metadata only — never stores prompts or conversation content
    recentSelections: { type: [recentSelectionSchema], default: [] },
  },
  {
    collection: 'Users',
    timestamps: true,
  }
);

export const User = mongoose.model('User', userSchema);
