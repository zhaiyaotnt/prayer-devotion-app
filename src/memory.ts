export type MemoryState = 'pending' | 'learning' | 'reviewing' | 'archived';
export type ArchiveReason = 'mastered_auto' | 'mastered_manual' | 'paused_manual' | 'inactive_timeout' | 'cycle_timeout';
export type Grade = 'again' | 'hard' | 'good';
export type MemoryPoint = {book:number;chapter:number;verse:number};
export type MemoryRange = {start:MemoryPoint;end:MemoryPoint};
export type MemorySource = {id:string;kind:'manual'|'session'|'daily';sessionId?:string;resourceId?:string;date?:string;range?:MemoryRange;addedAt:string};
export type MemoryItem = {
  id:string;contentKey:string;translationId:'cuvs';range:MemoryRange;reference:string;state:MemoryState;
  sources:MemorySource[];stage:number;cycleId?:string;cycleStartedDate?:string;nextReviewDate?:string;
  lastPracticeDate?:string;lastScheduledReviewDate?:string;archivedAt?:string;archiveReason?:ArchiveReason;
  createdAt:string;updatedAt:string;schedulerVersion:1;
};
export type MemoryReview = {id:string;itemId:string;cycleId?:string;localDate:string;reviewedAt:string;kind:'scheduled'|'practice'|'monthly';grade?:Grade};
export type MemoryPracticeKind='scheduled'|'practice'|'monthly';
export type MemoryDailyState='due'|'completed'|'upcoming'|'none';
export type MemoryPrimaryAction={kind:'start'|'review'|'practice'|'reactivate'|'queue';label:string;disabled?:boolean;reason?:string};
export type MemoryManagementAction={kind:'pause'|'master'|'delete'|'reactivate';label:string};
export type MemoryPresentationContext={today:string;activeCount:number;practiceKind?:MemoryPracticeKind};
export const MEMORY_CONFIG={activeLimit:5,intervalDays:[1,2,4,7,14],inactivityDays:30,maxCycleDays:60,monthlyReviewCount:3,schedulerVersion:1} as const;
const dayMs=86400000;
export function addCalendarDays(date:string,days:number){const [y,m,d]=date.split('-').map(Number);const value=new Date(Date.UTC(y,m-1,d+days));return `${value.getUTCFullYear()}-${String(value.getUTCMonth()+1).padStart(2,'0')}-${String(value.getUTCDate()).padStart(2,'0')}`;}
export function daysBetween(start:string,end:string){const [a,b]=[start,end].map(value=>{const [y,m,d]=value.split('-').map(Number);return Date.UTC(y,m-1,d);});return Math.floor((b-a)/dayMs);}
export function memoryContentKey(range:MemoryRange,translationId='cuvs',bookIds?:string[]){const p=(v:MemoryPoint)=>`${encodeURIComponent(bookIds?.[v.book]??String(v.book))}:${v.chapter}:${v.verse}`;return `scripture:${translationId}:${p(range.start)}-${p(range.end)}`;}
export function contiguousIndexGroups(indices:number[]){const ordered=[...new Set(indices.filter(index=>Number.isInteger(index)&&index>=0))].sort((a,b)=>a-b),groups:{start:number;end:number}[]=[];for(const index of ordered){const last=groups.at(-1);if(last&&index===last.end+1)last.end=index;else groups.push({start:index,end:index});}return groups;}
export function dueMemories(items:MemoryItem[],today:string){return items.filter(item=>(item.state==='learning'||item.state==='reviewing')&&!!item.nextReviewDate&&item.nextReviewDate<=today).sort((a,b)=>(a.nextReviewDate??'').localeCompare(b.nextReviewDate??'')||a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id));}
export function activeMemoryCount(items:MemoryItem[]){return items.filter(item=>item.state==='learning'||item.state==='reviewing').length;}
export function memoryPresentation(item:MemoryItem,context:MemoryPresentationContext){
  const mastered=item.state==='archived'&&(item.archiveReason==='mastered_auto'||item.archiveReason==='mastered_manual');
  const active=item.state==='learning'||item.state==='reviewing';
  const due=active&&!!item.nextReviewDate&&item.nextReviewDate<=context.today;
  const stateLabel=item.state==='pending'?'待背诵':active?'背诵中':mastered?'已掌握':'暂不背诵';
  let primaryAction:MemoryPrimaryAction;
  if(item.state==='pending')primaryAction={kind:'start',label:'开始背诵',disabled:context.activeCount>=MEMORY_CONFIG.activeLimit,reason:context.activeCount>=MEMORY_CONFIG.activeLimit?'活跃名额已满，请先暂不背诵一段经文。':undefined};
  else if(active)primaryAction=due?{kind:'review',label:'复习'}:{kind:'practice',label:'自由练习'};
  else if(mastered)primaryAction={kind:'practice',label:'重温'};
  else primaryAction=context.activeCount>=MEMORY_CONFIG.activeLimit?{kind:'queue',label:'加入待背诵'}:{kind:'reactivate',label:'重新背诵'};
  const managementActions:MemoryManagementAction[]=[];
  if(item.state==='pending'||active)managementActions.push({kind:'pause',label:'暂不背诵'});
  if(item.state==='pending'||active)managementActions.push({kind:'master',label:'标记为已掌握'});
  if(item.state==='archived'&&mastered)managementActions.push({kind:'reactivate',label:context.activeCount>=MEMORY_CONFIG.activeLimit?'加入待背诵':'重新背诵'});
  if(item.state==='archived'&&!mastered)managementActions.push({kind:'master',label:'标记为已掌握'});
  managementActions.push({kind:'delete',label:'删除'});
  const nextReviewLabel=item.nextReviewDate?relativeMemoryDate(context.today,item.nextReviewDate):'';
  const practiceHeading=context.practiceKind==='scheduled'?'今日复习':context.practiceKind==='monthly'?'每月重温':'自由练习';
  return {stateLabel,primaryAction,managementActions,nextReviewLabel,practiceHeading,isDue:due,isMastered:mastered};
}
function relativeMemoryDate(today:string,date:string){const offset=daysBetween(today,date);return offset<0?`逾期 ${Math.abs(offset)} 天`:offset===0?'今日复习':offset===1?'明日复习':`${offset} 天后复习`;}
export function scheduledReviewCompletedToday(reviews:MemoryReview[],itemId:string,today:string){return reviews.some(review=>review.kind==='scheduled'&&review.itemId===itemId&&review.localDate===today);}
export function scheduledCompletionsToday(items:MemoryItem[],reviews:MemoryReview[],today:string){
  const eligible=new Map(items.filter(item=>item.state==='learning'||item.state==='reviewing'||item.state==='archived'&&(item.archiveReason==='mastered_auto'||item.archiveReason==='mastered_manual')).map(item=>[item.id,item]));
  const latest=new Map<string,MemoryReview>();
  for(const review of reviews){if(review.kind!=='scheduled'||review.localDate!==today||!eligible.has(review.itemId))continue;const previous=latest.get(review.itemId);if(!previous||review.reviewedAt>previous.reviewedAt)latest.set(review.itemId,review);}
  return [...latest.values()].map(review=>({item:eligible.get(review.itemId)!,review}));
}
export function memoryDailyPresentation(item:MemoryItem,reviews:MemoryReview[],today:string){
  const active=item.state==='learning'||item.state==='reviewing';
  const masteredArchive=item.state==='archived'&&(item.archiveReason==='mastered_auto'||item.archiveReason==='mastered_manual');
  const completed=(active||masteredArchive)&&scheduledReviewCompletedToday(reviews,item.id,today);
  const due=active&&!!item.nextReviewDate&&item.nextReviewDate<=today;
  const state:MemoryDailyState=completed?'completed':due?'due':active&&item.nextReviewDate?'upcoming':'none';
  return {state,label:state==='completed'?'今日已完成':state==='due'?'今日待复习':'',nextReviewLabel:item.nextReviewDate&&(!due||completed)?relativeMemoryDate(today,item.nextReviewDate):''};
}
export function scheduledTaskStatus(reviews:MemoryReview[],today:string,dueItems:MemoryItem[],items:MemoryItem[]){
  const eligibleIds=new Set(items.filter(item=>item.state==='learning'||item.state==='reviewing'||item.state==='archived'&&(item.archiveReason==='mastered_auto'||item.archiveReason==='mastered_manual')).map(item=>item.id));
  const completedIds=new Set(reviews.filter(review=>review.kind==='scheduled'&&review.localDate===today&&eligibleIds.has(review.itemId)).map(review=>review.itemId));
  const completedCount=completedIds.size,dueCount=dueItems.filter(item=>!completedIds.has(item.id)).length;
  return {dueCount,completedCount,state:dueCount?'pending':completedCount?'complete':'empty' as 'pending'|'complete'|'empty'};
}
export function monthlyReviewIsComplete(selectedIds:string[],reviews:MemoryReview[],month:string){return selectedIds.length>0&&selectedIds.every(id=>reviews.some(review=>review.kind==='monthly'&&review.itemId===id&&review.localDate.startsWith(month)));}
export function startMemory(item:MemoryItem,today:string,activeCount:number,now:string,id:string):MemoryItem{
  if(item.state==='pending'&&activeCount>=MEMORY_CONFIG.activeLimit)throw new Error('active-limit');
  return {...item,state:'learning',stage:0,cycleId:id,cycleStartedDate:today,nextReviewDate:today,lastScheduledReviewDate:undefined,lastPracticeDate:undefined,archivedAt:undefined,archiveReason:undefined,updatedAt:now};
}
export function gradeMemory(item:MemoryItem,grade:Grade,today:string,now:string,reviewId:string):{item:MemoryItem;review:MemoryReview}{
  if(item.state!=='learning'&&item.state!=='reviewing')throw new Error('not-active');
  if(item.nextReviewDate&&item.nextReviewDate>today)throw new Error('not-due');
  if(item.lastScheduledReviewDate===today)throw new Error('already-reviewed-today');
  let stage=item.stage,state:MemoryState=item.state,nextReviewDate:string|undefined,archiveReason:ArchiveReason|undefined;
  if(grade==='good'){
    if(stage>=5){state='archived';archiveReason='mastered_auto';}
    else{stage=Math.max(1,stage+1);state=stage>=3?'reviewing':'learning';nextReviewDate=addCalendarDays(today,MEMORY_CONFIG.intervalDays[stage-1]);}
  }else if(grade==='hard')nextReviewDate=addCalendarDays(today,stage<=1?1:2);
  else{stage=0;state='learning';nextReviewDate=addCalendarDays(today,1);}
  const next:MemoryItem={...item,state,stage,nextReviewDate,lastScheduledReviewDate:today,lastPracticeDate:today,archivedAt:state==='archived'?now:undefined,archiveReason,updatedAt:now};
  return {item:next,review:{id:reviewId,itemId:item.id,cycleId:item.cycleId,localDate:today,reviewedAt:now,kind:'scheduled',grade}};
}
export function archiveMemory(item:MemoryItem,reason:'paused_manual'|'mastered_manual',now:string):MemoryItem{return {...item,state:'archived',nextReviewDate:undefined,archiveReason:reason,archivedAt:now,updatedAt:now};}
export function reactivateMemory(item:MemoryItem,today:string,activeCount:number,now:string,id:string):MemoryItem{
  if((item.state==='archived'||item.state==='pending')&&activeCount>=MEMORY_CONFIG.activeLimit)return {...item,state:'pending',stage:0,cycleId:undefined,cycleStartedDate:undefined,nextReviewDate:undefined,lastScheduledReviewDate:undefined,lastPracticeDate:undefined,archivedAt:undefined,archiveReason:undefined,updatedAt:now};
  return {...item,state:'learning',stage:0,cycleId:id,cycleStartedDate:today,nextReviewDate:today,lastScheduledReviewDate:undefined,lastPracticeDate:undefined,archivedAt:undefined,archiveReason:undefined,updatedAt:now};
}
export function applyMemoryTimeouts(items:MemoryItem[],today:string,now:string){return items.map(item=>{
  if(item.state!=='learning'&&item.state!=='reviewing')return item;
  const last=item.lastPracticeDate??item.cycleStartedDate;
  if(last&&daysBetween(last,today)>=MEMORY_CONFIG.inactivityDays)return timeoutArchive(item,'inactive_timeout',now);
  if(item.cycleStartedDate&&daysBetween(item.cycleStartedDate,today)>=MEMORY_CONFIG.maxCycleDays)return timeoutArchive(item,'cycle_timeout',now);
  return item;
});}
function timeoutArchive(item:MemoryItem,reason:'inactive_timeout'|'cycle_timeout',now:string):MemoryItem{return {...item,state:'archived',nextReviewDate:undefined,archiveReason:reason,archivedAt:now,updatedAt:now};}
