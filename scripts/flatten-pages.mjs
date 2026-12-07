import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const slugs = ['fmd', 'indices', 'temporal', 'rainfall', 'field-documentation', 'interview', 'methodology'];

for (const slug of slugs) {
  const source = path.join(dist, 'src', 'pages', slug, 'index.html');
  const targetDir = path.join(dist, slug);
  const target = path.join(targetDir, 'index.html');
  if (!fs.existsSync(source)) continue;
  fs.mkdirSync(targetDir, { recursive: true });
  fs.copyFileSync(source, target);
}

console.log('Flattened page URLs for static hosting.');