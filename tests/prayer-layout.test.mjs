import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyPrayers, managePrayers, todayPrayerStatus } from '../src/prayers.ts';

const day = '2026-12-06';
const items = ['2026-12-05', day, '2026-12-07'].map(until => ({id:until, title:`事项 ${until}`, until, frequency:'当天', days:[], archived:false}));
test('home prayer status follows the checklist when an item is added after completion', () => {
  const added = {...items[1], id:'new'};
  const checked = Array.from({length:5}, (_, i) => ({...added, id:String(i), days:[day]}));
  assert.equal(todayPrayerStatus([], day).title, '开始祷告');
  assert.equal(todayPrayerStatus([added], day).title, '开始祷告');
  assert.equal(todayPrayerStatus([...checked, items[2]], day).title, '祷告完成 · 5/5');
  assert.equal(todayPrayerStatus([...checked, added], day).title, '继续祷告 · 5/6');
  assert.equal(todayPrayerStatus([...checked, {...added, days:[day]}], day).title, '祷告完成 · 6/6');
});
test('today checklist precedes creation and management; other dates appear only in management', () => {
  const daily = dailyPrayers(items, day);
  assert.match(daily, /input type="checkbox" data-prayer-mark=[\s\S]*data-prayer-form=""[\s\S]*管理全部事项/);
  assert.doesNotMatch(daily, /事项 2026-12-05|事项 2026-12-07|编辑事项/);
  const all = managePrayers(items, day);
  for (const item of items) assert.ok(all.includes(item.title));
  assert.doesNotMatch(all, /data-prayer-form=""/);
  assert.match(dailyPrayers([], day), /这一天还没有祷告事项[\s\S]*添加祷告事项/);
});
