import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { call, running, serve } from '../src/app.js';

test('a second server on a repository refuses until the first closes; a stale server.json is overwritten', async () => {
  const root = mkdtempSync(join(tmpdir(), 'trove-one-'));
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: root });
  const state = join(root, '.git', 'trove', 'server.json');
  const opts = { root, port: 0, uiDir: null, agent: null, log: () => {} };
  try {
    const first = await serve({ ...opts, by: 'desktop' });
    expect(await running(root)).toMatchObject({ port: first.port, pid: process.pid, by: 'desktop' });
    await expect(serve(opts)).rejects.toThrow(`Trove is already serving this repository at http://127.0.0.1:${first.port} (desktop app).\n`
      + `Attach with: trove attach --port ${first.port} --agent claude. Pass --force to start another.`);
    await first.app.close();
    expect(await running(root)).toBe(null);
    const second = await serve(opts);
    await second.app.close();

    writeFileSync(state, JSON.stringify({ port: second.port, pid: 2 ** 22 + 1, startedAt: '', by: 'cli' })); // no such pid
    const third = await serve(opts);
    expect(await running(root)).toMatchObject({ port: third.port, by: 'cli' });
    await third.app.close();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 30_000);

test('a folder server is found from the folder, a file in it or a folder below it, and refuses a second one', async () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'trove-one-folder-')));
  mkdirSync(join(root, 'sub'));
  writeFileSync(join(root, 'a.md'), '# A\n');
  const opts = { root: join(root, 'a.md'), port: 0, uiDir: null, agent: null, log: () => {} };
  const first = await serve({ ...opts, by: 'desktop' });
  try {
    for (const at of [root, join(root, 'a.md'), join(root, 'sub')]) expect(await running(at)).toMatchObject({ port: first.port, by: 'desktop' });
    await expect(serve({ ...opts, root })).rejects.toThrow(`Trove is already serving this folder at http://127.0.0.1:${first.port} (desktop app).`);
  } finally {
    await first.app.close();
    rmSync(first.app.info().stateDir, { recursive: true, force: true });
  }
  expect(await running(root)).toBe(null);
  rmSync(root, { recursive: true, force: true });
}, 30_000);

test('POST /api/create makes name.md / name.mdx in a folder under the root, and refuses a taken name, a bad name or a folder outside', async () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'trove-create-')));
  mkdirSync(join(root, 'sub'));
  writeFileSync(join(root, 'a.md'), '# A\n');
  const s = await serve({ root, port: 0, uiDir: null, agent: null, log: () => {} });
  try {
    const make = (body: object) => call(s.port, 'POST', '/api/create', body);
    expect((await make({ ext: 'md', name: 'b' })).body.path).toBe('b.md');
    expect((await make({ ext: 'mdx', name: 'c.mdx', dir: 'sub' })).body.path).toBe('sub/c.mdx');
    expect((await make({ ext: 'md', name: 'a' })).status).toBe(409);
    for (const bad of [{ ext: 'txt', name: 'x' }, { ext: 'md', name: '' }, { ext: 'md', name: '../x' }, { ext: 'md', name: 'x', dir: '..' }])
      expect((await make(bad)).status).toBeGreaterThanOrEqual(400);
    const files = (await call(s.port, 'GET', '/api/files')).body.files.map((f: { path: string }) => f.path);
    expect(files).toEqual(expect.arrayContaining(['b.md', 'sub/c.mdx']));
  } finally {
    await s.app.close();
    rmSync(s.app.info().stateDir, { recursive: true, force: true });
    rmSync(root, { recursive: true, force: true });
  }
}, 30_000);
