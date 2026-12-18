import test from 'node:test';
import assert from 'node:assert/strict';
import { addCalendarDays, applyMemoryTimeouts, archiveMemory, contiguousIndexGroups, dueMemories, gradeMemory, memoryContentKey, memoryDailyPresentation, memoryPresentation, monthlyReviewIsComplete, reactivateMemory, scheduledCompletionsToday, scheduledTaskStatus, startMemory } from '../src/memory.ts';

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

test('presentation collapses scheduler phases into four user-facing states and selects state-aware actions',()=>{
  const pending={...item,state:'pending'};
  const learning={...item,state:'learning',cycleId:'learn-1',nextReviewDate:'2026-12-18'};
  const reviewing={...item,state:'reviewing',cycleId:'review-1',nextReviewDate:'2026-12-19'};
  const mastered={...item,state:'archived',archiveReason:'mastered_auto'};
  const paused={...item,state:'archived',archiveReason:'paused_manual'};
  const context={today:'2026-12-18',activeCount:1};
  assert.equal(memoryPresentation(pending,context).stateLabel,'待背诵');
  assert.equal(memoryPresentation(pending,context).primaryAction.label,'开始背诵');
  assert.equal(memoryPresentation(learning,context).stateLabel,'背诵中');
  assert.equal(memoryPresentation(learning,context).primaryAction.label,'复习');
  assert.equal(memoryPresentation(learning,context).nextReviewLabel,'今日复习');
  assert.equal(memoryPresentation(reviewing,context).stateLabel,'背诵中');
  assert.equal(memoryPresentation(reviewing,context).primaryAction.label,'自由练习');
  assert.equal(memoryPresentation(reviewing,context).nextReviewLabel,'明日复习');
  assert.equal(memoryPresentation(mastered,context).stateLabel,'已掌握');
  assert.equal(memoryPresentation(mastered,context).primaryAction.label,'重温');
  assert.equal(memoryPresentation(paused,context).stateLabel,'暂不背诵');
  assert.equal(memoryPresentation(paused,context).primaryAction.label,'重新背诵');
});

test('capacity keeps pending starts explicit and queues archived items without falsely activating them',()=>{
  const pendingPresentation=memoryPresentation(item,{today:'2026-12-18',activeCount:5});
  assert.equal(pendingPresentation.primaryAction.label,'开始背诵');
  assert.equal(pendingPresentation.primaryAction.disabled,true);
  const paused={...item,state:'archived',archiveReason:'inactive_timeout'};
  const fullPresentation=memoryPresentation(paused,{today:'2026-12-18',activeCount:5});
  assert.equal(fullPresentation.primaryAction.kind,'queue');
  assert.equal(fullPresentation.primaryAction.label,'加入待背诵');
  const queued=reactivateMemory(paused,'2026-12-18',5,'2026-12-18T12:00:00.000Z','new-cycle');
  assert.equal(queued.state,'pending');
  assert.equal(queued.cycleId,undefined);
});

test('management actions use 暂不背诵 and manual mastery while active restart is absent',()=>{
  const active={...item,state:'reviewing',cycleId:'active',nextReviewDate:'2026-12-20'};
  const actions=memoryPresentation(active,{today:'2026-12-18',activeCount:1}).managementActions;
  assert.deepEqual(actions.map(action=>action.label),['暂不背诵','标记为已掌握','删除']);
  const paused=archiveMemory(active,'paused_manual','2026-12-18T12:00:00.000Z');
  assert.equal(memoryPresentation(paused,{today:'2026-12-18',activeCount:0}).stateLabel,'暂不背诵');
  assert.equal(memoryPresentation(archiveMemory(active,'mastered_manual','2026-12-18T12:00:00.000Z'),{today:'2026-12-18',activeCount:0}).stateLabel,'已掌握');
});

test('presentation headings follow explicit scheduled, free, and monthly practice kinds',()=>{
  const active={...item,state:'learning',cycleId:'explicit-kind',nextReviewDate:'2026-12-18'};
  assert.equal(memoryPresentation(active,{today:'2026-12-18',activeCount:1,practiceKind:'scheduled'}).practiceHeading,'今日复习');
  assert.equal(memoryPresentation(active,{today:'2026-12-18',activeCount:1,practiceKind:'practice'}).practiceHeading,'自由练习');
  assert.equal(memoryPresentation(active,{today:'2026-12-18',activeCount:1,practiceKind:'monthly'}).practiceHeading,'每月重温');
});

test('every scripture state and due/capacity case exposes the specified primary action',()=>{
  const cases=[
    [{...item,state:'pending'},0,'待背诵','start','开始背诵'],
    [{...item,state:'learning',nextReviewDate:'2026-12-18'},1,'背诵中','review','复习'],
    [{...item,state:'reviewing',nextReviewDate:'2026-12-19'},1,'背诵中','practice','自由练习'],
    [{...item,state:'archived',archiveReason:'mastered_auto'},1,'已掌握','practice','重温'],
    [{...item,state:'archived',archiveReason:'mastered_manual'},1,'已掌握','practice','重温'],
    [{...item,state:'archived',archiveReason:'paused_manual'},1,'暂不背诵','reactivate','重新背诵'],
    [{...item,state:'archived',archiveReason:'inactive_timeout'},1,'暂不背诵','reactivate','重新背诵'],
    [{...item,state:'archived',archiveReason:'cycle_timeout'},1,'暂不背诵','reactivate','重新背诵'],
    [{...item,state:'archived',archiveReason:'paused_manual'},5,'暂不背诵','queue','加入待背诵'],
  ];
  for(const [memory,activeCount,state,kind,label] of cases){
    const result=memoryPresentation(memory,{today:'2026-12-18',activeCount});
    assert.equal(result.stateLabel,state,`${memory.state}/${memory.archiveReason??''} state`);
    assert.equal(result.primaryAction.kind,kind,`${state} action kind`);
    assert.equal(result.primaryAction.label,label,`${state} action label`);
  }
});

test('daily task completion counts scheduled submissions at every grade and excludes voluntary practice',()=>{
  const reviews=[
    {id:'scheduled-again',itemId:'a',localDate:'2026-12-18',kind:'scheduled',grade:'again'},
    {id:'scheduled-hard',itemId:'b',localDate:'2026-12-18',kind:'scheduled',grade:'hard'},
    {id:'free',itemId:'c',localDate:'2026-12-18',kind:'practice'},
    {id:'monthly',itemId:'d',localDate:'2026-12-18',kind:'monthly'},
  ];
  const dueItems=[{...item,id:'a',state:'learning',nextReviewDate:'2026-12-18'},{...item,id:'b',state:'reviewing',nextReviewDate:'2026-12-18'},{...item,id:'e',state:'learning',nextReviewDate:'2026-12-18'}];
  assert.deepEqual(scheduledTaskStatus(reviews,'2026-12-18',dueItems,dueItems),{dueCount:1,completedCount:2,state:'pending'});
  assert.deepEqual(scheduledTaskStatus(reviews,'2026-12-18',[],dueItems),{dueCount:0,completedCount:2,state:'complete'});
  assert.equal(scheduledTaskStatus(reviews,'2026-12-19',[],dueItems).state,'empty');
  assert.deepEqual(scheduledTaskStatus([...reviews,reviews[0]],'2026-12-18',[],dueItems),{dueCount:0,completedCount:2,state:'complete'});
});

test('daily scripture status comes from today scheduled records, regardless of grade or current archive state',()=>{
  const active={...item,state:'reviewing',nextReviewDate:'2026-12-18'};
  assert.deepEqual(memoryDailyPresentation(active,[],'2026-12-18'),{state:'due',label:'今日待复习',nextReviewLabel:''});
  const records=['again','hard','good'].map((grade,index)=>({id:`grade-${index}`,itemId:`item-${index}`,localDate:'2026-12-18',kind:'scheduled',grade}));
  for(const review of records){
    const reviewed={...active,id:review.itemId,state:review.grade==='good'?'archived':'reviewing',archiveReason:review.grade==='good'?'mastered_auto':undefined,nextReviewDate:'2026-12-19'};
    assert.deepEqual(memoryDailyPresentation(reviewed,[review],'2026-12-18'),{state:'completed',label:'今日已完成',nextReviewLabel:'明日复习'});
  }
  const free={id:'free',itemId:active.id,localDate:'2026-12-18',kind:'practice'};
  assert.deepEqual(memoryDailyPresentation({...active,nextReviewDate:'2026-12-19'},[free],'2026-12-18'),{state:'upcoming',label:'',nextReviewLabel:'明日复习'});
  const archived={...active,state:'archived',archiveReason:'mastered_auto',nextReviewDate:undefined};
  assert.deepEqual(memoryDailyPresentation(archived,[{id:'mastered-today',itemId:active.id,localDate:'2026-12-18',kind:'scheduled',grade:'good'}],'2026-12-18'),{state:'completed',label:'今日已完成',nextReviewLabel:''});
  const paused={...active,state:'archived',archiveReason:'paused_manual',nextReviewDate:undefined};
  const pausedRecord={id:'paused-today',itemId:active.id,localDate:'2026-12-18',kind:'scheduled',grade:'hard'};
  assert.deepEqual(memoryDailyPresentation(paused,[pausedRecord],'2026-12-18'),{state:'none',label:'',nextReviewLabel:''});
  assert.deepEqual(scheduledTaskStatus([pausedRecord],'2026-12-18',[],[paused]),{dueCount:0,completedCount:0,state:'empty'});
  const masteredRecord={...pausedRecord,id:'mastered-record',grade:'good'};
  assert.deepEqual(scheduledTaskStatus([masteredRecord],'2026-12-18',[],[archived]),{dueCount:0,completedCount:1,state:'complete'});
});

test('today completion list includes active and mastered scriptures, excludes paused and future items',()=>{
  const items=[
    {...item,id:'active',state:'reviewing',nextReviewDate:'2026-12-19'},
    {...item,id:'mastered',state:'archived',archiveReason:'mastered_auto'},
    {...item,id:'paused',state:'archived',archiveReason:'paused_manual'},
    {...item,id:'future',state:'reviewing',nextReviewDate:'2026-12-19'},
  ];
  const reviews=[
    {id:'active-today',itemId:'active',localDate:'2026-12-18',reviewedAt:'2026-12-18T09:00:00.000Z',kind:'scheduled',grade:'again'},
    {id:'mastered-today',itemId:'mastered',localDate:'2026-12-18',reviewedAt:'2026-12-18T10:00:00.000Z',kind:'scheduled',grade:'good'},
    {id:'paused-today',itemId:'paused',localDate:'2026-12-18',reviewedAt:'2026-12-18T11:00:00.000Z',kind:'scheduled',grade:'hard'},
    {id:'free-today',itemId:'future',localDate:'2026-12-18',reviewedAt:'2026-12-18T12:00:00.000Z',kind:'practice'},
  ];
  assert.deepEqual(scheduledCompletionsToday(items,reviews,'2026-12-18').map(({item,review})=>[item.id,review.grade]),[['active','again'],['mastered','good']]);
});

test('monthly review completes only after each selected item has a monthly record',()=>{
  const reviews=[
    {id:'m-a',itemId:'a',localDate:'2026-12-03',kind:'monthly'},
    {id:'s-b',itemId:'b',localDate:'2026-12-04',kind:'scheduled',grade:'good'},
    {id:'m-c',itemId:'c',localDate:'2026-12-05',kind:'monthly'},
  ];
  assert.equal(monthlyReviewIsComplete(['a','b'],reviews,'2026-12'),false);
  assert.equal(monthlyReviewIsComplete(['a','c'],reviews,'2026-12'),true);
  assert.equal(monthlyReviewIsComplete([],reviews,'2026-12'),false);
  assert.equal(monthlyReviewIsComplete(['a','c'],reviews,'2027-01'),false);
});

test('archiving and reactivation preserve source associations and review history references',()=>{
  const source={id:'source-1',kind:'session',sessionId:'session-1',range,addedAt:'2026-12-18T08:00:00.000Z'};
  const active={...item,state:'reviewing',sources:[source],cycleId:'preserve-cycle',nextReviewDate:'2026-12-20'};
  const archived=archiveMemory(active,'paused_manual','2026-12-18T12:00:00.000Z');
  assert.deepEqual(archived.sources,[source]);
  assert.equal(archived.cycleId,'preserve-cycle');
  const restored=reactivateMemory(archived,'2026-12-18',0,'2026-12-18T13:00:00.000Z','new-cycle');
  assert.deepEqual(restored.sources,[source]);
  assert.equal(restored.cycleId,'new-cycle');
});

test('pending items cannot silently start when all active slots are occupied',()=>{
  assert.throws(()=>startMemory(item,'2026-12-18',5,'2026-12-18T12:00:00.000Z','over-capacity'),/active-limit/);
  const pendingPresentation=memoryPresentation(item,{today:'2026-12-18',activeCount:5});
  assert.equal(pendingPresentation.primaryAction.disabled,true);
  assert.match(pendingPresentation.primaryAction.reason,/名额已满/);
});

test('each state exposes only its intended management actions',()=>{
  const context={today:'2026-12-18',activeCount:2};
  assert.deepEqual(memoryPresentation({...item,state:'pending'},context).managementActions.map(action=>action.kind),['pause','master','delete']);
  assert.deepEqual(memoryPresentation({...item,state:'learning',nextReviewDate:'2026-12-19'},context).managementActions.map(action=>action.kind),['pause','master','delete']);
  assert.deepEqual(memoryPresentation({...item,state:'archived',archiveReason:'mastered_manual'},context).managementActions.map(action=>action.kind),['reactivate','delete']);
  assert.deepEqual(memoryPresentation({...item,state:'archived',archiveReason:'cycle_timeout'},context).managementActions.map(action=>action.kind),['master','delete']);
});

test('timeout-archived items present as paused rather than mastered',()=>{
  const stale={...item,state:'learning',cycleId:'stale',cycleStartedDate:'2026-10-01',nextReviewDate:'2026-10-02'};
  const [timedOut]=applyMemoryTimeouts([stale],'2026-11-01','2026-11-01T12:00:00.000Z');
  const presentation=memoryPresentation(timedOut,{today:'2026-11-01',activeCount:0});
  assert.equal(presentation.stateLabel,'暂不背诵');
  assert.equal(presentation.isMastered,false);
  assert.equal(presentation.primaryAction.label,'重新背诵');
});
