import test from 'node:test';
import assert from 'node:assert/strict';
import { isPrivateIp, normalizeDomain, validateUrlSyntax } from '../services/urlSecurity.js';
import { verifyFileMagicBytes } from '../middleware/upload.js';

test('SSRF private IP checks block loopback, RFC1918, link-local, metadata', () => {
  assert.equal(isPrivateIp('127.0.0.1'), true);
  assert.equal(isPrivateIp('10.2.3.4'), true);
  assert.equal(isPrivateIp('172.16.0.1'), true);
  assert.equal(isPrivateIp('192.168.1.10'), true);
  assert.equal(isPrivateIp('169.254.169.254'), true);
  assert.equal(isPrivateIp('::1'), true);
  assert.equal(isPrivateIp('8.8.8.8'), false);
  assert.equal(isPrivateIp('93.184.216.34'), false);
});

test('validateUrlSyntax rejects non-http, localhost, and private hosts', () => {
  assert.throws(() => validateUrlSyntax('file:///etc/passwd'));
  assert.throws(() => validateUrlSyntax('http://localhost:5000/api'));
  assert.throws(() => validateUrlSyntax('http://169.254.169.254/latest/meta-data/'));
  assert.throws(() => validateUrlSyntax('https://user:pass@example.com'));

  const valid = validateUrlSyntax('https://www.myntra.com/faqs#top');
  assert.equal(valid.normalizedDomain, 'myntra.com');
  assert.equal(valid.normalizedUrl.includes('#'), false);
});

test('normalizeDomain strips www and lowercases', () => {
  assert.equal(normalizeDomain('HTTPS://WWW.Flipkart.COM/helpcentre'), 'flipkart.com');
});

test('verifyFileMagicBytes validates PDF and DOCX signatures', () => {
  assert.equal(verifyFileMagicBytes(Buffer.from('%PDF-1.7 sample'), 'policy.pdf').valid, true);
  assert.equal(verifyFileMagicBytes(Buffer.from('not a pdf'), 'policy.pdf').valid, false);
  assert.equal(verifyFileMagicBytes(Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00]), 'faq.docx').valid, true);
  assert.equal(verifyFileMagicBytes(Buffer.from('plain text'), 'faq.docx').valid, false);
  assert.equal(verifyFileMagicBytes(Buffer.alloc(0), 'empty.txt').valid, false);
});
