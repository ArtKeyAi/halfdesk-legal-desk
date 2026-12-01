// Bundles the vendored libraries into suite/scripts/lib/*.mjs: one file each, minified, licences kept at the end.
// Run: npm install --ignore-scripts && node build.mjs
import { build } from 'esbuild';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = (name) => fileURLToPath(new URL(`../suite/scripts/lib/${name}.mjs`, import.meta.url));
const banner = "import { createRequire as __legalDeskRequire } from 'node:module'; const require = __legalDeskRequire(import.meta.url);";
for (const name of ['docx', 'pdf', 'mail']) {
  // One at a time: this machine runs several builds at once.
  await build({
    entryPoints: [fileURLToPath(new URL(`entry-${name}.mjs`, import.meta.url))],
    bundle: true,
    minify: true,
    legalComments: 'eof',
    platform: 'node',
    format: 'esm',
    target: 'node20',
    outfile: out(name),
    banner: { js: banner },
    logLevel: 'warning',
  });
  console.log(`${name}.mjs: ${(statSync(out(name)).size / 1e6).toFixed(2)} MB`);
}
