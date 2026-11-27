import { runtimeConfig } from './runtime-config.mjs';

try {
  const { summary } = runtimeConfig({ args: [...process.argv, '--local'] });
  console.log(JSON.stringify(summary, null, 2));
  process.exitCode = summary.problems.length ? 1 : 0;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
