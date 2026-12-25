import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { env } from '../config/env.js';

const STORAGE_ROOT = path.resolve(env.localStorageDir);

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

function sanitizeFilename(name) {
  const ext = path.extname(name || '').toLowerCase();
  const base = path
    .basename(name || 'file', ext)
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .slice(0, 80);
  return `${Date.now()}_${crypto.randomBytes(6).toString('hex')}_${base}${ext}`;
}

/**
 * Storage service abstraction.
 * Uses safe local disk storage in development; swap/plug GCS or S3 adapter via STORAGE_PROVIDER in production.
 */
export const storageService = {
  async saveFile(buffer, originalName, subfolder = 'documents') {
    if (env.storageProvider !== 'local') {
      console.warn(
        `[storage] Provider "${env.storageProvider}" adapter is not installed; falling back to local storage. ` +
          'Configure @google-cloud/storage or @aws-sdk/client-s3 for cloud object storage.'
      );
    }

    const safeSub = subfolder.replace(/[^a-zA-Z0-9/_-]+/g, '');
    const targetDir = path.resolve(STORAGE_ROOT, safeSub);
    if (!targetDir.startsWith(STORAGE_ROOT)) {
      throw new Error('Invalid storage path.');
    }

    await ensureDir(targetDir);
    const filename = sanitizeFilename(originalName);
    const fullPath = path.join(targetDir, filename);
    await fs.writeFile(fullPath, buffer);

    return {
      storagePath: path.relative(STORAGE_ROOT, fullPath).replace(/\\/g, '/'),
      fullPath,
      filename,
    };
  },

  async readFile(relativePath) {
    if (!relativePath) return null;
    const resolved = path.resolve(STORAGE_ROOT, relativePath);
    if (!resolved.startsWith(STORAGE_ROOT)) {
      throw new Error('Invalid storage path traversal attempt.');
    }
    return fs.readFile(resolved);
  },

  async deleteFile(relativePath) {
    if (!relativePath) return;
    const resolved = path.resolve(STORAGE_ROOT, relativePath);
    if (!resolved.startsWith(STORAGE_ROOT)) return;
    try {
      await fs.unlink(resolved);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.warn(`[storage] Failed to delete ${relativePath}:`, err.message);
      }
    }
  },
};
