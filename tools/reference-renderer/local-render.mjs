import { randomBytes } from 'node:crypto';
import { Readable } from 'node:stream';
import { chromium } from 'playwright-core';
import { createChromiumLauncher, createReferenceWorker } from './worker.mjs';

async function render() {
  if (!(process.getuid?.() > 0)) throw new Error('The renderer requires a non-root user');
  const token = randomBytes(32).toString('hex');
  const worker = createReferenceWorker({ token, launchBrowser: createChromiumLauncher(chromium) });
  try {
    const request = new Request('http://renderer.internal/render', { method: 'POST', duplex: 'half',
      headers: { authorization: `Bearer ${token}`, 'x-serverless-authorization': 'Bearer local-stdio',
        'content-type': 'application/json' }, body: Readable.toWeb(process.stdin) });
    const response = await worker.handle(request);
    if (!response.ok) throw new Error('The reference render failed');
    const output = Buffer.from(await response.arrayBuffer());
    await new Promise((resolve, reject) => process.stdout.write(output, error => error ? reject(error) : resolve()));
  } finally {
    await worker.stop();
  }
}

render().catch(() => {
  process.stderr.write('The offline reference renderer could not complete the job.\n');
  process.exitCode = 1;
});
