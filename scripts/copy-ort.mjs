// Copies the ONNX Runtime WebAssembly files into public/ort so the app never loads them from a third-party CDN.
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules', '@huggingface', 'transformers', 'dist');
const dest = join(root, 'public', 'ort');
const files = ['ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm'];

mkdirSync(dest, { recursive: true });
for (const f of files) {
  const from = join(src, f);
  if (!existsSync(from)) {
    console.error('copy-ort: missing ' + from + ' (run npm install first)');
    process.exit(1);
  }
  copyFileSync(from, join(dest, f));
}
console.log('copy-ort: copied ' + files.length + ' files to public/ort');
