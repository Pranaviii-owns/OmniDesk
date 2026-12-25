import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import * as models from '../models/index.js';

test('MongoDB schemas match required collections and omit ChatHistory', () => {
  const collectionNames = Object.values(models).map((m) => m.collection.collectionName);
  assert.ok(collectionNames.includes('Users'));
  assert.ok(collectionNames.includes('SectorCatalogue'));
  assert.ok(collectionNames.includes('WebsiteCatalogue'));
  assert.ok(collectionNames.includes('UserSavedWebsites'));
  assert.ok(collectionNames.includes('Organizations'));
  assert.ok(collectionNames.includes('KnowledgeBases'));
  assert.ok(collectionNames.includes('KnowledgeBaseSources'));
  assert.ok(collectionNames.includes('AgentConfigurations'));
  assert.ok(collectionNames.includes('Feedback'));
  assert.equal(collectionNames.includes('ChatHistory'), false);
});

test('User schema does not include plaintext password field', () => {
  const paths = Object.keys(models.User.schema.paths);
  assert.equal(paths.includes('password'), false);
  assert.equal(paths.includes('firebaseUid'), true);
  assert.equal(paths.includes('preferredLanguage'), true);
});

test('UserSavedWebsite enforces unique index on userId + normalizedDomain', () => {
  const indexes = models.UserSavedWebsite.schema.indexes();
  const found = indexes.some(
    ([fields, opts]) => fields.userId === 1 && fields.normalizedDomain === 1 && opts?.unique === true
  );
  assert.equal(found, true);
  assert.equal(typeof mongoose.model, 'function');
});
