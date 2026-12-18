import test from 'node:test';
import assert from 'node:assert/strict';
import { addCalendarDays, applyMemoryTimeouts, contiguousIndexGroups, dueMemories, gradeMemory, memoryContentKey, reactivateMemory, startMemory } from '../src/memory.ts';

const range={start:{book:44,chapter:8,verse:28},end:{book:44,chapter:8,verse:28}};
const item={id:'memory-1',contentKey:memoryContentKey(range),translationId:'cuvs',range,reference:'罗马书 8:28',state:'pending',sources:[],stage:0,createdAt:'2026-12-18T08:00:00.000Z',updatedAt:'2026-12-18T08:00:00.000Z',schedulerVersion:1};

test('calendar intervals use local date strings and normalized singleton keys',()=>{
  assert.equal(addCalendarDays('2026-12-31',1),'2027-01-01');
  assert.equal(memoryContentKey(range),memoryContentKey({...range,end:{...range.start}}));
});

test('non-contiguous verse selection becomes separate ranges without filling gaps',()=>{
  assert.deepEqual(contiguousIndexGroups([0,1,4,6,7,7]),[{start:0,end:1},{start:4,end:4},{start:6,end:7}]);
});

test('a newly started item is due today and the successful path schedules 1, 2, 4, 7, and 14 days',()=>{
  let active=startMemory(item,'2026-12-18',0,'2026-12-18T12:00:00.000Z','cycle-1');
  assert.equal(dueMemories([active],'2026-12-18').length,1);
  let day='2026-12-18';
  const offsets=[1,2,4,7,14];
  for(const offset of offsets){
    const next=gradeMemory(active,'good',day,`${day}T12:00:00.000Z`,`${active.id}:${active.cycleId}:${day}`);
    active=next.item;
    if(active.state==='archived')break;
    day=active.nextReviewDate;
    assert.equal(day,addCalendarDays(next.review.localDate,offset));
  }
  const final=gradeMemory(active,'good',day,`${day}T12:00:00.000Z`,`${active.id}:${active.cycleId}:${day}`);
  assert.equal(final.item.archiveReason,'mastered_auto');
});

test('hard and again do not advance, duplicate same-day review is rejected, and delays count from completion',()=>{
  let active=startMemory(item,'2026-12-18',0,'2026-12-18T12:00:00.000Z','cycle-2');
  active=gradeMemory(active,'hard','2026-12-18','2026-12-18T13:00:00.000Z','r1').item;
  assert.equal(active.stage,0);
  assert.equal(active.nextReviewDate,'2026-12-19');
  assert.throws(()=>gradeMemory(active,'again','2026-12-18','2026-12-18T14:00:00.000Z','r2'),/not-due/);
  active=gradeMemory(active,'again','2026-12-21','2026-12-21T13:00:00.000Z','r3').item;
  assert.equal(active.stage,0);
  assert.equal(active.nextReviewDate,'2026-12-22');
});

test('timeout archives are idempotent, preserve pending items, and use separate reasons',()=>{
  const started=startMemory(item,'2026-10-01',0,'2026-10-01T12:00:00.000Z','cycle-3');
  const archived=applyMemoryTimeouts([started,item],'2026-11-01','2026-11-01T12:00:00.000Z');
  assert.equal(archived[0].archiveReason,'inactive_timeout');
  assert.equal(archived[1].state,'pending');
  assert.equal(applyMemoryTimeouts(archived,'2026-11-02','2026-11-02T12:00:00.000Z')[0],archived[0]);
});

test('reactivating at capacity returns the item to the pending pool without evicting an active item',()=>{
  const archived={...item,state:'archived',archiveReason:'paused_manual',archivedAt:'2026-12-01T00:00:00.000Z'};
  const restored=reactivateMemory(archived,'2026-12-18',5,'2026-12-18T12:00:00.000Z','new-cycle');
  assert.equal(restored.state,'pending');
  assert.equal(restored.nextReviewDate,undefined);
  assert.equal(restored.cycleId,undefined);
});

test('cycle timeout applies after 60 days when recent practice prevents inactivity timeout',()=>{
  const active={...item,state:'reviewing',stage:4,cycleId:'cycle-4',cycleStartedDate:'2026-10-01',nextReviewDate:'2026-11-30',lastPracticeDate:'2026-11-01'};
  const [archived]=applyMemoryTimeouts([active],'2026-11-30','2026-11-30T12:00:00.000Z');
  assert.equal(archived.archiveReason,'cycle_timeout');
});
