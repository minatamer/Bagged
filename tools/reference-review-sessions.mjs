import { randomBytes } from 'node:crypto';

const maxPending = 2;
const maxLifetime = 120_000;

/** Retain only the server's bounded continuation capability, transport and owning workspace token. */
export function createReferenceReviewSessions({ now = Date.now, nonce = () => randomBytes(18).toString('base64url') } = {}) {
  const pending = new Map();

  function remove(handle) {
    const review = pending.get(handle);
    if (!review) return;
    clearTimeout(review.timer);
    pending.delete(handle);
  }

  return {
    add(owner, { capability, expiresAt, fetchPage }) {
      const lifetime = Math.min(maxLifetime, expiresAt - now());
      if (!Number.isFinite(lifetime) || lifetime <= 0) return null;
      for (const [handle, review] of pending) {
        if (review.owner === owner || review.expiresAt <= now()) remove(handle);
      }
      if (pending.size >= maxPending) return null;
      const handle = nonce();
      const timer = setTimeout(() => remove(handle), lifetime);
      timer.unref?.();
      pending.set(handle, { owner, capability, fetchPage, expiresAt: now() + lifetime, timer });
      return handle;
    },

    take(owner, handle) {
      const review = pending.get(handle);
      if (!review || review.owner !== owner) return null;
      remove(handle);
      if (review.expiresAt <= now()) return null;
      return { capability: review.capability, fetchPage: review.fetchPage };
    },
  };
}
