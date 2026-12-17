import test from 'node:test';
import assert from 'node:assert/strict';
import { todayDraftSessions, renderAfterSync } from '../src/devotion.ts';

const yesterday = {id:'old', createdAt:'2026-12-06T23:59:00', status:'draft', profileTitle:'路德'};
const today = {...yesterday, id:'new', createdAt:'2026-12-07T00:01:00', profileTitle:'自由灵修'};
const day = '2026-12-07';
test('home unfinished count includes only today drafts, ordered by latest activity', () => {
  const second = {...today, id:'second', updatedAt:'2026-12-07T01:00:00', profileTitle:'路德'};
  const saved = {...today, id:'saved', status:'saved'};
  assert.deepEqual(todayDraftSessions([yesterday, today, saved, second], day).map(session=>session.id),['second','new']);
  assert.deepEqual(todayDraftSessions([yesterday, saved], day),[]);
});

test('background snapshots never replace the open editor, but still refresh the journal', () => {
  let renders = 0;
  for (const view of ['session','session','session']) renderAfterSync(view, () => renders++);
  assert.equal(renders, 0);
  renderAfterSync('journal', () => renders++);
  assert.equal(renders, 1);
});
