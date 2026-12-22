import test from 'node:test';
import assert from 'node:assert/strict';
import { unlicensed, licensed, UNLICENSED, WRITING_ACTIONS } from '../src/engine/licence.js';
import { ACTION_NEEDS } from '../src/engine/access.js';

test('only an inactive licence blocks; the copy without licensing is never blocked', () => {
  assert.equal(unlicensed({ license: { active: false } }), true);
  assert.equal(unlicensed({ license: { active: true } }), false);
  assert.equal(unlicensed({}), false);
  assert.equal(unlicensed(undefined), false);
});

test('a writing resolver answers with the reason instead of running', async () => {
  let ran = 0;
  const fn = licensed(async () => { ran += 1; return { ok: true }; });
  assert.deepEqual(await fn({ context: { license: { active: false } } }), { error: UNLICENSED });
  assert.equal(ran, 0);
  assert.deepEqual(await fn({ context: {} }), { ok: true });
});

test('every action that needs edit access is a writing action, and no other', () => {
  const edits = Object.keys(ACTION_NEEDS).filter((k) => ACTION_NEEDS[k].startsWith('edit'));
  assert.deepEqual([...WRITING_ACTIONS].sort(), edits.sort());
});
