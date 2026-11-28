import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const out = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', write: false, minify: false, target: 'es2019' });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('src/template.html', 'utf8').replace('<!--SCRIPT-->', () => js);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/tet-2027.html', html);
console.log(`dist/tet-2027.html ${Buffer.byteLength(html)} bytes`);
