import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';

const repository = 'https://github.com/hslcrb/sha1-edu-renew-kiosk.git';
const sha1 = /^[a-f0-9]{40}$/;

// Paths are repository-relative. Only history reachable from the built commit
// belongs in the static reader. No author names, addresses or commit bodies.
export function documentHistory(paths, {root = process.cwd(), complete = false} = {}) {
  const byPath = Object.fromEntries(Array.from(paths, path => [path, []]));
  const files = Object.keys(byPath);
  const result = {commit: null, complete: false, byPath};
  if (!existsSync(join(root, '.git'))) return result;
  const git = (args, timeout = 10000) => execFileSync('git', args, {
    cwd: root, timeout, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {...process.env, GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1'}
  });
  try {
    const sha = git(['rev-parse', '--verify', 'HEAD']).trim();
    if (!sha1.test(sha)) return result;
    result.commit = sha;
    const shallow = resolve(root, git(['rev-parse', '--git-path', 'shallow']).trim());
    if (complete && process.env.CF_PAGES === '1' && process.env.CF_PAGES_COMMIT_SHA === sha &&
        existsSync(shallow) && files.length) {
      try {
        // Public, pinned and read-only. Avoid fetching historical file contents,
        // tags or branch tips. A network failure must not block publication.
        git(['-c', 'credential.helper=', '-c', 'core.askPass=', '-c', 'http.extraHeader=',
          'fetch', '--quiet', '--unshallow', '--filter=blob:none', '--no-tags',
          '--no-recurse-submodules', '--no-write-fetch-head', '--no-auto-maintenance',
          repository, sha], 30000);
      } catch { /* The repository's shallow file below is authoritative. */ }
    }
    // Git presents a shallow boundary as an initial addition of every file.
    // Suppress these guesses rather than dating unrelated documents to HEAD.
    const boundary = new Set(existsSync(shallow)
      ? readFileSync(shallow, 'utf8').trim().split(/\s+/).filter(Boolean) : []);
    if (files.length) {
      // One traversal for every path. Include merged changes, but count a
      // merge itself only for paths that differ from all its parents.
      const fields = git(['--literal-pathspecs', 'log', '--full-history', '--date-order',
        '--no-show-signature', '--no-renames', '--cc', '--diff-filter=AMT', '--name-only',
        '-z', '--format=%x00%H%x00%cI%x00%s', sha, '--', ...files]).split('\0');
      let change;
      for (let i = 0; i < fields.length;) {
        const field = fields[i++];
        if (!field && sha1.test(fields[i])) {
          const hash = fields[i++], date = fields[i++], subject = fields[i++];
          change = boundary.has(hash) ? null : {sha: hash, date, subject};
        } else if (field && change) {
          const path = field.replace(/^\n/, '');
          if (Object.hasOwn(byPath, path)) byPath[path].push(change);
        }
      }
    }
    result.complete = boundary.size === 0;
  } catch {
    // Do not surface Git's stderr or environment-specific details on the site.
    console.warn('Document history unavailable. Publishing without complete revision data.');
  }
  return result;
}
