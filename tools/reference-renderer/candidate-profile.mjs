import { referenceImportFixtureOrigin } from '../reference-import-fixture.mjs';
import { createCloudRunRendererIdentity, createRemoteReferenceRenderer } from '../reference-import-renderer.mjs';
import { createCandidateIapVerifier } from './candidate-iap.mjs';

const profileName = 'workspace-v1';
const fixturePaths = new Set(['/', '/archive']);

export function createHostedReferenceCandidate({ env = process.env, fetchKeys, fetchMetadata, fetchRenderer } = {}) {
  const origin = URL.parse(env.FRONTEND_ORIGIN || '');
  const service = env.K_SERVICE;
  const audience = env.BAGGED_REFERENCE_CANDIDATE_IAP_AUDIENCE;
  const worker = URL.parse(env.BAGGED_REFERENCE_RENDERER_URL || '');
  if (env.BAGGED_REFERENCE_CANDIDATE !== profileName || env.BAGGED_CONTAINER !== '1' ||
      !/^[a-z][a-z0-9-]{0,48}$/.test(service || '') || !env.K_REVISION?.startsWith(service + '-') ||
      env.PAID_DEMO_ENABLED !== 'false' || env.FAKE_MODE === 'true' || env.OPENAI_API_KEY ||
      env.TURNSTILE_SECRET_KEY || env.BAGGED_TURNSTILE_SECRET ||
      !origin || origin.origin !== env.FRONTEND_ORIGIN || !/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+){0,2}\.run\.app$/.test(origin.origin) ||
      !audience?.endsWith('/services/' + service) || !worker || worker.origin === origin.origin) {
    throw new Error('Invalid private import candidate profile');
  }
  const verify = createCandidateIapVerifier({ audience, fetchKeys });
  const getIdentityToken = createCloudRunRendererIdentity({ endpoint: worker.href, env, fetchMetadata });
  const render = createRemoteReferenceRenderer({ endpoint: worker.href, token: env.BAGGED_REFERENCE_RENDERER_TOKEN,
    getIdentityToken, fetch: fetchRenderer });

  return Object.freeze({
    async authenticate(headers) {
      const host = typeof headers?.get === 'function' ? headers.get('host') : headers?.host;
      return host === origin.host ? verify(headers) : null;
    },
    allowsSource(url) {
      return url?.origin === referenceImportFixtureOrigin && fixturePaths.has(url.pathname) && !url.search && !url.hash;
    },
    render,
  });
}
