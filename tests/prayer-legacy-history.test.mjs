import test from 'node:test';
import assert from 'node:assert/strict';
import { checklistItems } from '../src/prayers.ts';

test('12/8 legacy recurring items cannot retroactively reopen 12/6', () => {
  const past = '2026-12-06', today = '2026-12-08';
  const old = {id:'a', title:'a', frequency:'每天', archived:false, days:[past]};
  const recent = {...old, id:'b', frequency:'近期', until:'2026-12-12', days:[today]};
  const unmarked = {...old, id:'c', days:[]};
  const items = [old, recent, unmarked];
  assert.deepEqual(checklistItems(items, past, today), [old]);
  assert.deepEqual(checklistItems(items, today, today), [recent, old, unmarked]);
  assert.deepEqual(checklistItems([{...old,days:['2026-12-05']}], past, today).map(p=>p.id), ['a']);
});
