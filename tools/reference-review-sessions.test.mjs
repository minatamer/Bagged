import assert from 'node:assert/strict';
import test from 'node:test';
import { createReferenceReviewSessions } from './reference-review-sessions.mjs';

test('continuation requires the owning workspace and can only be used once', () => {
  const reviews = createReferenceReviewSessions();
  const capability = Object.freeze({});
  const fetchPage = () => {};
  const handle = reviews.add('owner', { capability, fetchPage, expiresAt: Date.now() + 2000 });
  assert.match(handle, /^[\w-]{24}$/);
  assert.equal(reviews.take('other', handle), null);
  assert.deepEqual(reviews.take('owner', handle), { capability, fetchPage });
  assert.equal(reviews.take('owner', handle), null);
});

test('continuations expire and two admitted workspaces bound retained job memory', () => {
  let now = 12_000;
  let handle = 0;
  const reviews = createReferenceReviewSessions({ now: () => now, nonce: () => String(++handle) });
  const payload = { capability: {}, expiresAt: 14_000 };
  const first = reviews.add('first', payload);
  const next = reviews.add('second', payload);
  assert.equal(reviews.add('third', payload), null);
  const refreshed = reviews.add('first', payload);
  assert.equal(reviews.take('first', first), null);
  now = 14_000;
  assert.equal(reviews.take('first', refreshed), null);
  assert.equal(reviews.take('second', next), null);
  assert.ok(reviews.add('third', { ...payload, expiresAt: 15_000 }));
});
