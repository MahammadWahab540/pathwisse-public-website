import { build } from 'esbuild';
import { stat } from 'node:fs/promises';
// Bundles the content studio (src/admin) into one file.
await build({ entryPoints: ['src/admin/main.jsx'], outfile: 'public/admin/admin.js', bundle: true, minify: true, format: 'esm', target: 'es2022', jsx: 'automatic', jsxImportSource: 'preact', legalComments: 'none', define: { 'process.env.NODE_ENV': '"production"' } });
console.log(`Content studio built: ${Math.round((await stat('public/admin/admin.js')).size / 1024)} KB.`);
