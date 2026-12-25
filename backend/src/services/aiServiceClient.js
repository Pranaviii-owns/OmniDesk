import axios from 'axios';
import FormData from 'form-data';
import { env } from '../config/env.js';

const aiClient = axios.create({
  baseURL: env.aiServiceUrl,
  timeout: 120000,
});

function buildHeaders(extra = {}) {
  const headers = { ...extra };
  if (env.internalApiSecret) {
    headers['X-Internal-API-Key'] = env.internalApiSecret;
  }
  return headers;
}

function normalizeAiError(err, fallbackMsg) {
  if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND' || err.code === 'ETIMEDOUT') {
    const out = new Error(
      'The AI RAG service is currently unreachable. Please ensure the FastAPI service is running and try again.'
    );
    out.statusCode = 503;
    return out;
  }
  const detail = err.response?.data?.detail || err.response?.data?.message || err.message || fallbackMsg;
  const out = new Error(typeof detail === 'string' ? detail : fallbackMsg);
  out.statusCode = err.response?.status || 502;
  return out;
}

export const aiServiceClient = {
  async checkHealth() {
    try {
      const { data } = await aiClient.get('/ready', { timeout: 5000 });
      return data;
    } catch {
      return { status: 'unreachable', chromadb: false, gemini_configured: false };
    }
  },

  async ingestUrl(payload) {
    try {
      const { data } = await aiClient.post('/ingest/url', payload, {
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        timeout: 120000,
      });
      return data;
    } catch (err) {
      throw normalizeAiError(err, 'Failed to ingest website URL.');
    }
  },

  async ingestDocument({ fileBuffer, filename, mimeType, metadata }) {
    try {
      const form = new FormData();
      form.append('file', fileBuffer, { filename, contentType: mimeType });
      Object.entries(metadata).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          form.append(key, String(value));
        }
      });

      const { data } = await aiClient.post('/ingest/document', form, {
        headers: buildHeaders(form.getHeaders()),
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        timeout: 120000,
      });
      return data;
    } catch (err) {
      throw normalizeAiError(err, 'Failed to process uploaded document.');
    }
  },

  async ingestFaq(payload) {
    try {
      const { data } = await aiClient.post('/ingest/faq', payload, {
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        timeout: 60000,
      });
      return data;
    } catch (err) {
      throw normalizeAiError(err, 'Failed to ingest FAQ entries.');
    }
  },

  async query(payload) {
    try {
      const { data } = await aiClient.post('/query', payload, {
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        timeout: 60000,
      });
      return data;
    } catch (err) {
      throw normalizeAiError(err, 'Failed to generate RAG response.');
    }
  },

  async deleteSource(collectionName, sourceDocumentId) {
    try {
      const { data } = await aiClient.delete(
        `/ingest/collections/${encodeURIComponent(collectionName)}/sources/${encodeURIComponent(sourceDocumentId)}`,
        { headers: buildHeaders(), timeout: 30000 }
      );
      return data;
    } catch (err) {
      console.warn(`[ai] Could not delete source ${sourceDocumentId} from ${collectionName}:`, err.message);
      return { success: false, deleted_chunks: 0 };
    }
  },

  async deleteCollection(collectionName) {
    try {
      const { data } = await aiClient.delete(
        `/ingest/collections/${encodeURIComponent(collectionName)}`,
        { headers: buildHeaders(), timeout: 30000 }
      );
      return data;
    } catch (err) {
      console.warn(`[ai] Could not delete collection ${collectionName}:`, err.message);
      return { success: false };
    }
  },
};
