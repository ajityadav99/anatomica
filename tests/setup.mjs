// Lets Node run the app's TypeScript as it is: finds files that are imported
// without their ending, and "@/…" inside src/. Used by `npm test`.
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const src = new URL('../src/', import.meta.url);

registerHooks({
  resolve(specifier, context, next) {
    const base = specifier.startsWith('@/')
      ? new URL(specifier.slice(2), src)
      : /^\.\.?\//.test(specifier) && context.parentURL
        ? new URL(specifier, context.parentURL)
        : null;
    const found = base && ['', '.ts', '.tsx'].map((end) => base.href + end)
      .find((url) => /\.\w+$/.test(url) && existsSync(fileURLToPath(url)));
    return found ? { url: found, shortCircuit: true } : next(specifier, context);
  },
  load(url, context, next) {
    if (!url.endsWith('.json')) return next(url, context);
    const source = `export default ${readFileSync(fileURLToPath(url), 'utf8')}`;
    return { format: 'module', source, shortCircuit: true };
  },
});
