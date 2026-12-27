import { build, context } from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
const watch = process.argv.includes('--watch');

console.log('Building SmartCRM...');

const distDir = process.env.VERCEL ? 'dist' : 'dist';
const distStoreDir = process.env.VERCEL ? 'dist-store' : 'dist-store';

await mkdir(distDir, { recursive: true });
await cp('public', distDir, { recursive: true });
await rm(`${distDir}/store.html`, { force: true });

await mkdir(distStoreDir, { recursive: true });
await cp('public/store.html', `${distStoreDir}/store.html`);
await cp('public/logo.png', `${distStoreDir}/logo.png`);
await cp('public/products', `${distStoreDir}/products`, { recursive: true });
const shared = {
  bundle: true,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': JSON.stringify(watch ? 'development' : 'production') },
  minify: !watch,
  sourcemap: watch,
  loader: { 
    '.woff2': 'file',
    '.jpg': 'file',
    '.png': 'file',
    '.gif': 'file',
    '.svg': 'file',
    '.webp': 'file'
  },
  logLevel: 'info',
  format: 'esm',
  entryNames: '[dir]/[name]',
  metafile: true,
  external: ['react', 'react-dom', 'lucide-react'],
};
const crmConfig = { ...shared, entryPoints: ['client/main.jsx'], outdir: distDir };
const storeConfig = { ...shared, entryPoints: ['client/store.jsx'], outdir: distStoreDir };
if (watch) {
  const [crmCtx, storeCtx] = await Promise.all([context(crmConfig), context(storeConfig)]);
  await Promise.all([crmCtx.watch(), storeCtx.watch()]);
  const server = spawn(process.execPath, ['--watch', 'server/index.js'], { stdio: 'inherit' });
  server.on('exit', async (code) => {
    await Promise.all([crmCtx.dispose(), storeCtx.dispose()]);
    process.exit(code || 0);
  });
  process.on('SIGINT', () => server.kill());
} else {
  const [crmResult, storeResult] = await Promise.all([
    build({ ...crmConfig }),
    build({ ...storeConfig }),
  ]);
  if (process.argv.includes('--bundle')) {
    const { bundleRuntime } = await import('./bundle.js');
    await bundleRuntime(crmResult.metafile, storeResult.metafile);
  }
  console.log('Build complete! Output in dist/ directory.');
  console.log('Admin portal: dist/');
  console.log('Store portal: dist-store/');
}

// Vercel export configuration
export const vercelConfig = {
  routes: [
    { src: '/api/(.*)', dest: '/api/$1' },
    { src: '/store-api/(.*)', dest: '/store-api/$1' },
    { handle: 'filesystem' },
  ],
};

