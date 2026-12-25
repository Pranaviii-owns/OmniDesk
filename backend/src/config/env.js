import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(backendRoot, '.env') });

function resolveBackendPath(rawPath) {
  if (!rawPath) return '';
  return path.isAbsolute(rawPath) ? rawPath : path.resolve(backendRoot, rawPath);
}

function normalizeAiUrl(rawUrl) {
  if (!rawUrl) return 'http://localhost:8000';
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `http://${trimmed}`;
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/omniai',
  frontendUrls: (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean),
  aiServiceUrl: normalizeAiUrl(process.env.AI_SERVICE_URL),
  internalApiSecret: process.env.INTERNAL_API_SECRET || '',
  maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB || 10),
  get maxUploadSizeBytes() {
    return this.maxUploadSizeMb * 1024 * 1024;
  },
  storageProvider: (process.env.STORAGE_PROVIDER || 'local').toLowerCase(),
  localStorageDir: process.env.LOCAL_STORAGE_DIR || './uploads',
  tempKbRetentionHours: Number(process.env.TEMP_KB_RETENTION_HOURS || 24),
  staleSourceDays: Number(process.env.STALE_SOURCE_DAYS || 30),
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    serviceAccountPath: resolveBackendPath(process.env.FIREBASE_SERVICE_ACCOUNT_PATH || ''),
  },
  gcsBucketName: process.env.GCS_BUCKET_NAME || '',
  awsS3Bucket: process.env.AWS_S3_BUCKET || '',
  awsRegion: process.env.AWS_REGION || '',
};
