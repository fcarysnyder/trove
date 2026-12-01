import { expect, test } from 'vitest';
import { alreadyServed } from './openError';

test("finds the other server in serve's message", () => {
  expect(alreadyServed('Trove is already serving this folder at http://127.0.0.1:56908 (desktop app).\nAttach with: trove attach --port 56908 --agent claude. Pass --force to start another.'))
    .toEqual({ kind: 'folder', url: 'http://127.0.0.1:56908' });
  expect(alreadyServed('No folder at /x')).toBeNull();
});
