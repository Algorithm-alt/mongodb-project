import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';

const remote = 'https://github.com/Algorithm-alt/mongodb-project.git';
const [base, expected, mode] = process.argv.slice(2);
if (!/^[a-f0-9]{7,40}$/.test(base) || !/^[a-f0-9]{64}$/.test(expected) || !['check','push'].includes(mode)) {
  throw new Error('Usage: node scripts/sync-committed.mjs <local-base> <expected-remote-main> check|push');
}
const run = (cwd, ...args) => execFileSync('git', args, {cwd, maxBuffer:64*1024*1024});
const git = (cwd,...args) => run(cwd,...args).toString().trim();
const root = process.cwd();
if (git(root,'remote','get-url','origin') !== remote || git(root,'branch','--show-current') !== 'main') throw new Error('Unexpected origin or branch');
if (mode === 'push' && git(root,'status','--porcelain')) throw new Error('Commit and review the workspace first');
git(root, 'merge-base', '--is-ancestor', base, 'HEAD');
const tmp = mkdtempSync(join(process.env.SYNC_TEMP || tmpdir(), 'inventra-sync-'));
const tree = (cwd, rev) => new Map(git(cwd,'ls-tree','-r',rev).split('\n').map(row => {
  const [metadata, file] = row.split('\t');
  return [file,metadata.split(' ')[2]];
}));
const digest = data => createHash('sha256').update(`blob ${data.length}\0`).update(data).digest('hex');
try {
  git(root, 'clone', '--single-branch', '--branch', 'main', remote, tmp);
  if (git(tmp,'rev-parse','HEAD') !== expected || git(tmp,'rev-parse','--show-object-format') !== 'sha256') throw new Error('Remote changed; review before syncing');
  const previous = tree(root,base), current = tree(root,'HEAD'), upstream = tree(tmp,'HEAD');
  const changed = [];
  for (const file of new Set([...previous.keys(), ...current.keys()])) {
    if (previous.get(file) === current.get(file)) continue;
    if (!/^[\w./-]+$/.test(file) || file.startsWith('/') || file.includes('..') || /(^|\/)(\.git|\.env(?!\.example$|\.atlas\.example$)[^/]*|node_modules|dist|secrets)(\/|$)/.test(file)) throw new Error(`Unexpected path: ${file}`);
    const before = previous.has(file) ? digest(run(root,'cat-file','blob',previous.get(file))) : undefined;
    const data = current.has(file) ? run(root,'cat-file','blob',current.get(file)) : undefined;
    const after = data && digest(data);
    if (upstream.get(file) === after) continue;
    if (upstream.get(file) !== before) throw new Error(`Remote divergence: ${file}`);
    const target = join(tmp,file);
    if (data) {
      mkdirSync(dirname(target), {recursive:true});
      writeFileSync(target,data);
    } else rmSync(target);
    changed.push([file,after]);
  }
  if (!changed.length) console.log('No changed paths to publish');
  else {
    git(tmp,'add','--', ...changed.map(([file])=>file));
    console.log(git(tmp,'status','--short'), git(tmp,'diff','--cached','--stat'), git(tmp,'log','--oneline','-10'));
    git(tmp,'diff','--cached','--check');
    const staged = tree(tmp,git(tmp,'write-tree'));
    for (const [file,hash] of changed) if (staged.get(file) !== hash) throw new Error(`Content mismatch: ${file}`);
    if (mode === 'push') {
      const source = git(root,'rev-parse','HEAD');
      git(tmp,'commit','-m',git(root,'log','-1','--format=%s'),'-m',`Inventra source: ${source}`);
      git(tmp,'push','origin','HEAD:refs/heads/main');
      const head = git(tmp,'rev-parse','HEAD');
      if (git(tmp,'ls-remote','origin','refs/heads/main').split('\t')[0] !== head) throw new Error('Remote verification failed');
      console.log('Verified remote main:',head);
    }
  }
} finally {
  rmSync(tmp,{recursive:true,force:true,maxRetries:3});
}
