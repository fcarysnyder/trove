import { expect, test } from 'vitest';
import { merge3 } from '../src/anchor.js';

const md = '# Title\n\nOne.\n\nTwo.\n\nThree.\n';

test('merge3: markdown edits in different blocks merge, adjacent ones too', () => {
  const mine = md.replace('One.', 'One, mine.');
  const theirs = md.replace('Two.', 'Two, theirs.').replace('Three.', 'Three.\n\nFour, theirs.');
  const m = merge3(md, mine, theirs, 'markdown');
  expect(m).toEqual({ mine: '# Title\n\nOne, mine.\n\nTwo, theirs.\n\nThree.\n\nFour, theirs.\n', theirs: m.mine, conflicts: 0 });
});

test('merge3: both changing one block is one conflict; everything else merges on both sides', () => {
  const mine = md.replace('Two.', 'Two, mine.').replace('One.', 'One, mine.');
  const theirs = md.replace('Two.', 'Two, theirs.').replace('Three.', 'Three, theirs.');
  expect(merge3(md, mine, theirs, 'markdown')).toEqual({
    mine: '# Title\n\nOne, mine.\n\nTwo, mine.\n\nThree, theirs.\n',
    theirs: '# Title\n\nOne, mine.\n\nTwo, theirs.\n\nThree, theirs.\n',
    conflicts: 1,
  });
});

test('merge3: the same change on both sides is no conflict; one side unchanged takes the other', () => {
  const same = md.replace('Two.', 'Two, agreed.');
  expect(merge3(md, same, same, 'markdown')).toEqual({ mine: same, theirs: same, conflicts: 0 });
  expect(merge3(md, md, same, 'markdown').mine).toBe(same);
  expect(merge3(md, same, md, 'markdown').mine).toBe(same);
  expect(merge3(md, md, md, 'markdown').mine).toBe(md);
});

test('merge3: a block added after the last one keeps its blank line when the other side edits the last one', () => {
  const base = '# A\n\nLast.';
  expect(merge3(base, `${base}\n\nAdded.\n`, '# A\n\nLast, theirs.', 'markdown').mine).toBe('# A\n\nLast, theirs.\n\nAdded.\n');
});

test('merge3: both inserting at one point conflicts; inserting next to a changed passage does not', () => {
  const base = '<p>a</p>\n<p>b</p>\n';
  const both = merge3(base, '<p>a</p>\n<p>mine</p>\n<p>b</p>\n', '<p>a</p>\n<p>theirs</p>\n<p>b</p>\n', 'html');
  expect(both).toEqual({ mine: '<p>a</p>\n<p>mine</p>\n<p>b</p>\n', theirs: '<p>a</p>\n<p>theirs</p>\n<p>b</p>\n', conflicts: 1 });
  const next = merge3(base, '<p>a</p>\n<p>new</p>\n<p>b</p>\n', '<p>a</p>\n<p>B</p>\n', 'html');
  expect(next).toEqual({ mine: '<p>a</p>\n<p>new</p>\n<p>B</p>\n', theirs: next.mine, conflicts: 0 });
});

test('merge3: one side blanking a line the other deleted is a conflict, not the same change', () => {
  const m = merge3('a\nx\nb\n', 'a\n\nb\n', 'a\nb\n', 'text');
  expect(m).toEqual({ mine: 'a\n\nb\n', theirs: 'a\nb\n', conflicts: 1 });
});

test('merge3: text and html merge by line', () => {
  const base = 'one\ntwo\nthree\nfour\n';
  const m = merge3(base, 'ONE\ntwo\nthree\nfour\n', 'one\ntwo\nthree\nFOUR\nfive', 'text');
  expect(m).toEqual({ mine: 'ONE\ntwo\nthree\nFOUR\nfive', theirs: m.mine, conflicts: 0 });
  const c = merge3(base, 'one\nTWO, mine\nthree\nfour\n', 'one\nTWO, theirs\nthree\nfour\n', 'html');
  expect([c.conflicts, c.mine, c.theirs]).toEqual([1, 'one\nTWO, mine\nthree\nfour\n', 'one\nTWO, theirs\nthree\nfour\n']);
});

test('merge3: random edits never lose text, and with one side unchanged the merge is the other, byte for byte', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  // One side's edit of the units: some rewritten, some dropped, some added, each marked with its tag.
  const edit = (units: string[], tag: string) => units.flatMap((u, i) => [...(rnd() < 0.15 ? [`${tag} added ${i}`] : []), ...(rnd() < 0.15 ? [`${tag} rewrote ${i}`] : rnd() < 0.15 ? [] : [u])]);
  for (const kind of ['markdown', 'text']) {
    const text = (units: string[], end: string) => units.join(kind === 'markdown' ? '\n\n' : '\n') + end;
    for (let run = 0; run < 300; run++) {
      const units = Array.from({ length: 1 + Math.floor(rnd() * 12) }, (_, i) => `Unit ${i}`);
      const mineUnits = edit(units, 'mine'), theirsUnits = edit(units, 'theirs');
      const [base, mine, theirs] = [text(units, rnd() < 0.5 ? '\n' : ''), text(mineUnits, rnd() < 0.5 ? '\n' : ''), text(theirsUnits, rnd() < 0.5 ? '\n' : '')];
      expect(merge3(base, base, theirs, kind)).toEqual({ mine: theirs, theirs, conflicts: 0 });
      expect(merge3(base, mine, base, kind)).toEqual({ mine, theirs: mine, conflicts: 0 });
      const m = merge3(base, mine, theirs, kind);
      for (const u of mineUnits) if (u.startsWith('mine')) expect(m.mine).toContain(u);
      for (const u of theirsUnits) if (u.startsWith('theirs')) expect(m.theirs).toContain(u);
      if (!m.conflicts) for (const u of [...mineUnits, ...theirsUnits]) if (!u.startsWith('Unit')) expect(m.mine).toContain(u);
      if (!m.conflicts) expect(m.mine).toBe(m.theirs);
    }
  }
});
