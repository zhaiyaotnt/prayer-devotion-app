import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyPrayers, todayItems, isPrayer, mergePrayers, managePrayers } from '../src/prayers.ts';

const past = '2026-12-06', start = '2026-12-08', end = '2026-12-10';
const recorded = {id:'old', title:'旧事项', frequency:'当天', until:past, days:[past], archived:false};
const recent = {id:'recent', title:'新事项', frequency:'近期', startsOn:start, until:end, days:[], archived:false};

test('add and manage forms never ask for the creation date', () => {
  for (const html of [dailyPrayers([],start), managePrayers([recent],start)]) {
    assert.match(html, /name="until"/);
    assert.doesNotMatch(html, /name="startsOn"|起始日期/);
  }
});

test('new recurring prayers do not reopen a completed historical checklist', () => {
  const items = [recorded, recent, {...recent, id:'daily', frequency:'每天', until:undefined}];
  assert.match(dailyPrayers(items,start), /data-prayer-date="2026-12-06"/);
  const history = dailyPrayers(items,past);
  assert.match(history, /<b>1<\/b> \/ 1 项已记录/);
  assert.doesNotMatch(history, /新事项/);
  for (const day of [start,end]) assert.equal(todayItems(items,day).length,2);
  assert.deepEqual(todayItems(items,'2026-12-11').map(p=>p.id),['daily']);
});

test('correcting a legacy start date retains actual checkmarks outside the schedule', () => {
  const corrected = {...recent, days:[past]};
  assert.match(dailyPrayers([corrected],past), /<b>1<\/b> \/ 1 项已记录/);
  assert.match(dailyPrayers([corrected],'2026-12-07'), /这一天还没有祷告事项/);
  assert.ok(!isPrayer({...corrected,startsOn:'2026-02-31'}));
  const legacy = {...corrected, startsOn:undefined};
  assert.ok(isPrayer(legacy));
  const merged = mergePrayers([legacy],[corrected]);
  assert.equal(merged.length,2);
  assert.deepEqual(mergePrayers(merged,[corrected]), merged);
});
