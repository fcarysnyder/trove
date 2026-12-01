import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';
import { attachCommand } from './types';

/** The arguments a shell hands the agent. */
const argv = (command: string) => execFileSync('sh', ['-c', command.replace(/&& exec (claude|codex)/, "&& printf '%s\\0'")], { encoding: 'utf8' }).split('\0').slice(0, -1);
const plugin = "/Applications/My Apps/Trove's.app/plugin";

test('the bundled plugin reaches each agent whole', () => {
  const claude = argv(attachCommand('claude', '/tmp', 4824, true, 'bypass', '', plugin));
  expect(claude.slice(0, 3)).toEqual(['--dangerously-skip-permissions', '--plugin-dir', plugin]);
  expect(claude[3]).toContain('port 4824');
  const codex = argv(attachCommand('codex', '/tmp', 4824, true, 'bypass', '', plugin));
  expect(codex).toHaveLength(2);
  expect(codex[1]).toContain(`${plugin}/skills/markdown-editor/SKILL.md`);
  expect(codex[1]).toContain(`\${CLAUDE_PLUGIN_ROOT}, use ${plugin}.`);
});
