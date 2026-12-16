import test from 'node:test';
import assert from 'node:assert/strict';
import { homeDevotion, renderAfterSync } from '../src/devotion.ts';

const yesterday = {id:'old', createdAt:'2026-12-06T23:59:00', status:'draft', profileTitle:'路德'};
const today = {...yesterday, id:'new', createdAt:'2026-12-07T00:01:00', profileTitle:'自由灵修'};
const day = '2026-12-07';
test('home resumes only a draft belonging to the current local day', () => {
  const resumed = homeDevotion([yesterday, today], day);
  assert.equal(resumed.action, 'data-open="new"');
  assert.equal(resumed.detail, '自由灵修');
  assert.doesNotMatch(resumed.detail, /\d+\s*\/\s*\d+/);
  assert.deepEqual([resumed.completed, resumed.total, resumed.open], [0, 1, 1]);
  for (const [sessions, expectedCounts] of [[[], [0,0,0]], [[yesterday], [0,0,0]], [[yesterday, {...today,status:'saved'}], [1,1,0]]]) {
    const result = homeDevotion(sessions, day);
    assert.equal(result.action, 'data-view="practices"');
    assert.deepEqual([result.completed, result.total, result.open], expectedCounts);
    if (!result.total) assert.equal(result.detail, '选择一个方法开始');
    else assert.equal(result.detail, '今天的灵修已完成 · 可再选方法');
  }
});

test('background snapshots never replace the open editor, but still refresh the journal', () => {
  let renders = 0;
  for (const view of ['session','session','session']) renderAfterSync(view, () => renders++);
  assert.equal(renders, 0);
  renderAfterSync('journal', () => renders++);
  assert.equal(renders, 1);
});
