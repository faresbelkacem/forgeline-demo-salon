// Copies the static site into dist/, ready to serve.
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const root = process.cwd();
const dist = joinPath(root, 'dist');

function joinPath(...parts) {
  return parts.join('/').replace(/\/+/g, '/');
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

// Files and folders that make up the site.
const siteItems = ['index.html', 'styles.css', 'src'];

for (const item of siteItems) {
  const source = joinPath(root, item);
  const target = joinPath(dist, item);
  cpSync(source, target, { recursive: true });
}
