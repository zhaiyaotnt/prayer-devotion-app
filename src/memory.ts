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
export const MEMORY_CONFIG={activeLimit:5,intervalDays:[1,2,4,7,14],inactivityDays:30,maxCycleDays:60,monthlyReviewCount:3,schedulerVersion:1} as const;
const dayMs=86400000;
export function addCalendarDays(date:string,days:number){const [y,m,d]=date.split('-').map(Number);const value=new Date(Date.UTC(y,m-1,d+days));return `${value.getUTCFullYear()}-${String(value.getUTCMonth()+1).padStart(2,'0')}-${String(value.getUTCDate()).padStart(2,'0')}`;}
export function daysBetween(start:string,end:string){const [a,b]=[start,end].map(value=>{const [y,m,d]=value.split('-').map(Number);return Date.UTC(y,m-1,d);});return Math.floor((b-a)/dayMs);}
export function memoryContentKey(range:MemoryRange,translationId='cuvs',bookIds?:string[]){const p=(v:MemoryPoint)=>`${encodeURIComponent(bookIds?.[v.book]??String(v.book))}:${v.chapter}:${v.verse}`;return `scripture:${translationId}:${p(range.start)}-${p(range.end)}`;}
export function contiguousIndexGroups(indices:number[]){const ordered=[...new Set(indices.filter(index=>Number.isInteger(index)&&index>=0))].sort((a,b)=>a-b),groups:{start:number;end:number}[]=[];for(const index of ordered){const last=groups.at(-1);if(last&&index===last.end+1)last.end=index;else groups.push({start:index,end:index});}return groups;}
export function dueMemories(items:MemoryItem[],today:string){return items.filter(item=>(item.state==='learning'||item.state==='reviewing')&&!!item.nextReviewDate&&item.nextReviewDate<=today).sort((a,b)=>(a.nextReviewDate??'').localeCompare(b.nextReviewDate??'')||a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id));}
export function activeMemoryCount(items:MemoryItem[]){return items.filter(item=>item.state==='learning'||item.state==='reviewing').length;}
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
