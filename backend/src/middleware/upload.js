import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.docx', '.md']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream', // fallback checked by extension + magic bytes
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

const memoryStorage = multer.memoryStorage();

export const documentUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: env.maxUploadSizeBytes,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      const err = new Error('Unsupported file type. Allowed formats: PDF, DOCX, TXT, MD.');
      err.statusCode = 400;
      return cb(err);
    }
    if (file.mimetype && !ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      const err = new Error(`Unsupported MIME type "${file.mimetype}".`);
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

export const logoUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2 MB
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      const err = new Error('Logo must be a PNG, JPG, JPEG, or WebP image.');
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

/**
 * Basic magic-byte signature validation to reject spoofed file extensions.
 */
export function verifyFileMagicBytes(buffer, filename) {
  const ext = path.extname(filename || '').toLowerCase();
  if (!buffer || buffer.length === 0) {
    return { valid: false, error: 'Uploaded file is empty.' };
  }
  if (ext === '.pdf') {
    const header = buffer.subarray(0, 8).toString('latin1');
    if (!header.includes('%PDF-')) {
      return { valid: false, error: 'File does not appear to be a valid PDF document.' };
    }
  } else if (ext === '.docx') {
    // DOCX files are ZIP archives starting with PK\x03\x04
    if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
      return { valid: false, error: 'File does not appear to be a valid DOCX archive.' };
    }
  }
  return { valid: true };
}
