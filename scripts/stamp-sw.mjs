import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

// The app shell is served cache-first (see public/sw.js), so an installed
// PWA only picks up a new version when sw.js itself changes. This stamps the
// current commit into the built dist/sw.js so every deployed build ships a
// different service worker. Never rely on a hand-bumped version: forgetting
// the bump leaves installed PWAs serving the old shell forever.
export function stampSw(source, buildId) {
  const stamped = source.replace(/(\$\{CACHE_PREFIX\})v[0-9A-Za-z-]+/, `$1${buildId}`);
  if (stamped === source) throw new Error('stamp-sw: cache version token not found in sw.js');
  return stamped;
}

function buildId() {
  try {
    return `git-${execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim()}`;
  } catch {
    return `t-${Date.now().toString(36)}`;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const distSw = new URL('../dist/sw.js', import.meta.url);
  const source = readFileSync(distSw, 'utf8');
  // The same commit can ship different bundles when built from a working tree.
  const shellHash = createHash('sha256').update(readFileSync(new URL('../dist/index.html', import.meta.url))).digest('hex').slice(0, 12);
  writeFileSync(distSw, stampSw(source, `${buildId()}-${shellHash}`));
  console.log('stamp-sw: dist/sw.js stamped');
}
