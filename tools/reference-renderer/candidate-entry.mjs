try {
  const { startBaggedServer } = await import('../serve.mjs?profile=hosted-reference');
  startBaggedServer();
} catch {
  process.stderr.write('The private Bagged import candidate could not start. Check its deployment profile.\n');
  process.exitCode = 1;
}
