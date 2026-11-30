// OA5 (owner Q500 a): which built chunks are the real app. Walks the Vite manifest (build.manifest) from index.html
// through static and dynamic imports, never entering src/mocks/* (the MSW chunks load only with VITE_API_MOCKING).
// Returns the asset file names (without `assets/`) the app can load.
export function appFiles(manifest) {
  const files = new Set();
  const seen = new Set();
  const walk = (key) => {
    if (seen.has(key) || key.startsWith('src/mocks/')) return;
    seen.add(key);
    const chunk = manifest[key];
    if (!chunk) return;
    files.add(chunk.file.replace(/^assets\//, ''));
    for (const next of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) walk(next);
  };
  walk('index.html');
  return files;
}
