const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveProviderConfig } = require('../config/modelProviders');

test('uses a stable Gemini model by default', () => {
  const config = resolveProviderConfig('gemini', {});
  assert.equal(config.model, 'gemini-1.5-flash');
  assert.equal(config.displayName, 'Gemini 1.5 Flash');
});

test('uses a custom Gemini model when provided in env', () => {
  const config = resolveProviderConfig('gemini', { GEMINI_MODEL: 'gemini-2.0-flash' });
  assert.equal(config.model, 'gemini-2.0-flash');
});

test('returns Groq config with the expected model', () => {
  const config = resolveProviderConfig('groq', {});
  assert.equal(config.model, 'llama-3.1-8b-instant');
  assert.equal(config.displayName, 'Groq (Llama 3.1)');
});
