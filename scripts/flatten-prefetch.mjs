// Runs after `next build`.
//
// With `output: 'export'`, Next.js writes route prefetch data in nested folders,
// e.g. out/admin/dashboard/__next.admin/dashboard/__PAGE__.txt
// but the browser requests one flat file name,
// e.g. /admin/dashboard/__next.admin.dashboard.__PAGE__.txt
// Static hosts (Cloudflare included) then answer 404 and every menu click falls
// back to a full page load. This copies each nested file to the flat name.

import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('out');
let copied = 0;

function walk(dir, visit) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, visit);
    else visit(full);
  }
}

function flattenUnder(segmentDir) {
  // segmentDir: .../<route>/__next.<name>  (a folder)
  const routeDir = path.dirname(segmentDir);
  walk(segmentDir, (file) => {
    const rel = path.relative(routeDir, file).split(path.sep).join('.');
    const target = path.join(routeDir, rel);
    if (!fs.existsSync(target)) {
      fs.copyFileSync(file, target);
      copied += 1;
    }
  });
}

function findSegmentDirs(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === '_next') continue;
    const full = path.join(dir, entry.name);
    if (entry.name.startsWith('__next.')) flattenUnder(full);
    else findSegmentDirs(full);
  }
}

if (!fs.existsSync(OUT)) {
  console.error('flatten-prefetch: no out/ folder. Run `next build` first.');
  process.exit(1);
}
findSegmentDirs(OUT);
console.log(`flatten-prefetch: added ${copied} flat prefetch file(s) to out/`);
