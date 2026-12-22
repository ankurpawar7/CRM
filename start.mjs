import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
if (Number(process.versions.node.split('.')[0]) < 20) {
  console.error('Please install Node.js 20 or newer.');
  process.exit(1);
}
if (
  ![
    'runtime/index.mjs',
    'dist/index.html',
    'dist/main.js',
    'dist/main.css',
    'dist-store/store.html',
    'dist-store/store.js',
    'dist-store/store.css',
  ].every((f) => existsSync(f))
) {
  console.error('Right-click the ZIP, select Extract All, then launch from the new folder.');
  process.exit(1);
}
await import('./runtime/index.mjs');
