import test from 'node:test';
import assert from 'node:assert/strict';
import { todayItems, mergePrayers, isPrayer, toggleDay } from '../src/prayers.ts';
const day='2026-06-01', tomorrow='2026-06-02';
const base={id:'a',title:'A',days:[],archived:false,frequency:'每天'};
test('inclusive deadline, archive and legacy recurring items',()=>{
  const recent={...base,frequency:'近期',until:day};
  const items=[base,recent,{...base,archived:true}];
  assert.deepEqual(todayItems(items,day),[recent,base]);
  assert.deepEqual(todayItems(items,tomorrow),[base]);
});
test('长期和近期事项按有效期自动列入每日祷告清单',()=>{
  const longTerm={...base,frequency:'每天'};
  const recent={...base,id:'recent',frequency:'近期',until:'2026-12-07'};
  assert.deepEqual(todayItems([longTerm,recent],'2026-12-06'),[recent,longTerm]);
  assert.deepEqual(todayItems([longTerm,recent],'2026-12-07'),[recent,longTerm]);
  assert.deepEqual(todayItems([longTerm,recent],'2026-12-08'),[longTerm]);
});
test('当天 appears only on its date, before recent and long-term even when checked',()=>{
  const single={...base,frequency:'当天',until:day,days:[day]};
  const recent={...base,frequency:'近期',until:tomorrow};
  assert.ok(isPrayer(single));
  assert.ok(!isPrayer({...single,until:undefined}));
  assert.deepEqual(todayItems([base,recent,single],day),[single,recent,base]);
  assert.deepEqual(todayItems([single],'2026-05-31'),[]);
  assert.deepEqual(todayItems([single],tomorrow),[]);
});
test('legacy on-demand selection and prayer history are independent',()=>{
  const p={...base,frequency:'按需',days:[day]};
  assert.deepEqual(todayItems([p],day),[]);
  const selected={...p,selectedDays:toggleDay([],day)};
  assert.deepEqual(todayItems([selected],day),[selected]);
  assert.deepEqual(todayItems([selected],tomorrow),[]);
  assert.deepEqual(toggleDay(selected.selectedDays,day),[]);
});
test('old backups deduplicate; new fields validate and preserve conflicts',()=>{
  assert.ok(isPrayer(base));
  assert.ok(!isPrayer({...base,until:'2026-02-31'}));
  assert.ok(!isPrayer({...base,selectedDays:[42]}));
  const incoming=[{...base,selectedDays:[]},{...base,until:day},{...base,selectedDays:[day]}];
  const merged=mergePrayers([base],incoming);
  assert.equal(merged.length,3);
  assert.deepEqual(mergePrayers(merged,incoming),merged);
});
