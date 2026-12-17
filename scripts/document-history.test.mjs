import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {documentHistory} from './document-history.mjs';

function fixture(t) {
  mkdirSync('.tmp', {recursive: true});
  const base = mkdtempSync(resolve('.tmp/history-'));
  t.after(() => rmSync(base, {force: true, recursive: true}));
  const root = join(base, 'source');
  mkdirSync(root);
  const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=Test',
    '-c', 'user.email=hidden@example.invalid', '-c', 'commit.gpgSign=false', ...args],
    {cwd, encoding: 'utf8', stdio: 'pipe', env: {...process.env, GIT_ALLOW_PROTOCOL: 'file'}}).trim();
  const run = (...args) => git(root, ...args);
  const write = (name, body) => writeFileSync(join(root, name), body);
  const commit = subject => {
    run('add', '.');
    run('commit', '-qm', subject, '-m', 'hidden body');
    return run('rev-parse', 'HEAD');
  };
  run('init', '-q', '-b', 'main');
  return {base, root, run, write, commit, git};
}

test('one public revision per changed document, literal paths and merged branches', t => {
  const {root, run, write, commit} = fixture(t);
  const a = '한봄 수업.md', b = '[study].md';
  write(a, 'a');
  write(b, 'b');
  const first = commit('첫 번째 기록');
  run('checkout', '-qb', 'side');
  write(b, 'b2');
  const side = commit('기획서 수정');
  run('checkout', '-q', 'main');
  write(a, 'a2');
  const main = commit('수업 기록 수정');
  run('merge', '-q', '--no-ff', '-m', 'merge', 'side');
  write('s.md', 'unrelated');
  const head = commit('unrelated file');
  const history = documentHistory([a, b, a, 'new.md'], {root});
  assert.equal(history.complete, true);
  assert.equal(history.commit, head);
  assert.deepEqual(Object.keys(history.byPath), [a, b, 'new.md']);
  assert.deepEqual(history.byPath[a].map(c => c.sha), [main, first]);
  assert.deepEqual(history.byPath[b].map(c => c.sha), [side, first]);
  assert.deepEqual(history.byPath['new.md'], []);
  assert.equal(history.byPath[a][0].subject, '수업 기록 수정');
  assert(Number.isFinite(Date.parse(history.byPath[b][0].date)));
  assert.doesNotMatch(JSON.stringify(history), /hidden|unrelated|example.invalid/);
});

test('shallow boundary is not a change, Pages can complete a pinned local fixture', t => {
  const {root, base, run, git, write, commit} = fixture(t);
  write('a.md', '0');
  const first = commit('create');
  write('a.md', '1');
  const second = commit('edit');
  write('a.md', '2');
  const head = commit('finish');
  run('config', 'uploadpack.allowFilter', 'true');
  const dir = join(base, 'clone');
  const url = pathToFileURL(root).href;
  run('clone', '-q', '--depth=2', url, dir);
  const read = () => documentHistory(['a.md'], {root: dir, complete: true});
  const original = process.env;
  try {
    // Force the transport to a disposable file repository, even in CI.
    process.env = {...original, GIT_ALLOW_PROTOCOL: 'file', CF_PAGES: '1', CF_PAGES_COMMIT_SHA: head};
    const partial = read();
    assert.equal(partial.complete, false);
    assert.deepEqual(partial.byPath['a.md'].map(c => c.sha), [head]);
    git(dir, 'config', 'url.' + url + '.insteadOf', 'https://github.com/hslcrb/sha1-edu-renew-kiosk.git');
    process.env.CF_PAGES_COMMIT_SHA = second;
    assert.equal(read().complete, false);
    process.env.CF_PAGES_COMMIT_SHA = head;
    const full = read();
    assert.equal(full.complete, true);
    assert.deepEqual(full.byPath['a.md'].map(c => c.sha), [head, second, first]);
    assert.equal(git(dir, 'rev-parse', 'HEAD'), head);
  } finally {
    process.env = original;
  }
});

test('a source export without Git metadata stays usable', t => {
  const {base} = fixture(t);
  assert.deepEqual(documentHistory(['readme.md'], {root: base}), {
    complete: false, commit: null, byPath: {'readme.md': []}
  });
});
