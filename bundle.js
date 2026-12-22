// Build a Node-only starter for computers where npm cannot reach the registry.
import { build } from 'esbuild';
import { readFile, writeFile, readdir, rm } from 'node:fs/promises';
export async function bundleRuntime(...clientMetas) {
  await rm('runtime', { recursive: true, force: true });
  const result = await build({
    entryPoints: ['server/index.js'],
    platform: 'node',
    target: 'node22',
    format: 'esm',
    outdir: 'runtime',
    bundle: true,
    splitting: true,
    outExtension: { '.js': '.mjs' },
    legalComments: 'eof',
    minify: true,
    metafile: true,
    banner: {
      js: "import { createRequire as makeRequire } from 'node:module';const require=makeRequire(import.meta.url);",
    },
  });
  const deps = new Set(
    [
      ...Object.keys(result.metafile.inputs),
      ...clientMetas.flatMap((m) => Object.keys(m?.inputs || {})),
    ]
      .map((f) => f.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0])
      .filter(Boolean),
  );
  const texts = [];
  for (const root of [...deps].sort()) {
    const pkg = JSON.parse(await readFile(root + '/package.json', 'utf8'));
    const files = (await readdir(root)).filter((f) =>
      /^licen[sc]e(\.|$)|^notice(\.|$)|^copying(\.|$)/i.test(f),
    );
    const licenses = await Promise.all(files.map((file) => readFile(root + '/' + file, 'utf8')));
    texts.push([pkg.name + ' ' + pkg.version, String(pkg.license || ''), ...licenses].join('\n'));
  }
  await writeFile('runtime/THIRD-PARTY.txt', texts.join('\n\n---------------------\n\n'));
}
