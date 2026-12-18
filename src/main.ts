/// <reference types="vite/client" />
import './style.css';
import { watchUpdates } from './pwa-update';
import './reading.css';
import { chapters } from './chapter';
import { esc } from './html';
import { localDate, renderAfterSync, todayDraftSessions } from './devotion';
import { prayerDateLabel, isFrequency, isPrayer, mergePrayers, managePrayers, dailyPrayers, checklistItems, todayPrayerStatus, toggleDay, type Prayer } from './prayers';
import { createCloud, cloudConfigured } from './cloud';
import { editTransaction, enqueue, flush, keyFor, result, transactionComplete } from './outbox';
import { dailyEntryForDate, dailyEntryReferenceLabel, dailyEntryReferencesAllowed, dailyReferenceAllowed, dailySourcePolicy, dailySources, freeDevotionId, isDevotionalOrigin, loadDailyLightIndex, localCalendarDate, methodCategories, profileCategoryTitle, scriptureGuidanceLabel, sourceEntryForDate, validDailyShelfKeys, type DailyDevotionalEntry, type DailyDevotionalSource, type DevotionalOrigin, type ReadingSlot } from './devotional-sources';
import { mergePersonalDevotionalSettings, normalizePersonalDevotionalSettings, shouldAutoFillDefaultReading, type PersonalDevotionalSettings } from './personal-devotional-settings';
let prayers: Prayer[] = [];
import { methodTags, profiles, type Profile, type Preset, type Step, type FullExample } from './profiles';
import { activeMemoryCount, addCalendarDays, applyMemoryTimeouts, contiguousIndexGroups, dueMemories, gradeMemory, memoryContentKey, memoryDailyPresentation, memoryPresentation, monthlyReviewIsComplete, reactivateMemory, scheduledCompletionsToday, scheduledReviewCompletedToday, scheduledTaskStatus, startMemory, archiveMemory, type MemoryItem, type MemoryRange, type MemoryReview, type MemorySource, type Grade, type MemoryPracticeKind } from './memory';

type BibleBook = {name:string; chapters:string[][]};
type PassagePoint = {book:number; chapter:number; verse:number};
type PassageRange = {start?:PassagePoint; end?:PassagePoint};
type Session = { id: string; passageRange?:PassageRange; showAllPrompts?:boolean; createdAt: string; completedAt?:string; updatedAt: string; title: string; profileId: string; profileTitle: string; profileVersion: number; profileLayout: 'ordered'|'open'|'free'; scriptureRequirement: 'required'|'optional'; scripture: string; passageText: string; notes: Record<string,string>; status: 'draft'|'saved'; promptSnapshot: Step[]; originalId?: string; presetId?: string; presetTitle?: string; profileDescription?: string; profileUsage?: string; manualScripture?: boolean; devotionalOrigin?: DevotionalOrigin; scriptureOriginChoice?:'custom'|'none'; customRangeSnapshot?:PassageRange; customScriptureSnapshot?:string; customTextSnapshot?:string };
let bibleBooks:BibleBook[]=[];
let bibleLoadError='';
let memoryItems:MemoryItem[]=[];
let memoryReviews:MemoryReview[]=[];
let memoryRange:PassageRange|undefined;
let memoryMode:'read'|'hint'|'recall'='read';
let memoryPracticeKind:'scheduled'|'practice'|'monthly'='scheduled';
let memoryQueue:string[]=[];
let memoryQueueIndex=0;
let memoryArchiveFilter:'all'|'mastered'|'paused'='all';
let memoryFilterText='';
let memorySelectedId='';
let memoryHistoryExpanded=false;
let memoryMonthlySelection:{month:string;ids:string[]}|null=null;
let memorySelection:{range:MemoryRange;source:MemorySource}|null=null;
let memorySelectedVerses=new Set<number>();
const app = document.querySelector<HTMLDivElement>('#app')!;
const mobileNavRoot = document.createElement('nav');
mobileNavRoot.className = 'mobile-nav';
mobileNavRoot.setAttribute('aria-label', '主要导航');
document.body.append(mobileNavRoot);
let view = 'home', chosenProfile: Profile|null = null, current: Session|null = null, journal: Session[] = [], storageError = '', pendingImport: {sessions: Session[]; favorites: string[]; prayers:Prayer[]; dailyHomeShelf?:string[]; personalDevotionalSettings?:PersonalDevotionalSettings;memoryItems?:MemoryItem[];memoryReviews?:MemoryReview[];memoryMonthlySelection?:{month:string;ids:string[]}}|null = null, focused = false;
let scripturePreparation:{range?:PassageRange;methodKey:string;previewOpen:boolean}={methodKey:'',previewOpen:true};
let scripturePanelExpanded = false;
let backupOpen = false;
let bookOpenedAt = 0;
let openExample: { profileId: string; exampleId: string } | null = null;
let showLake = false;
let endedSession: Session|null = null;
let sessionReturn = 'practices';
let sessionDirty = false;
let pendingSave: Promise<boolean>|undefined;
let favorites = new Set<string>();
let dailyHomeShelf:string[]=[];
let personalDevotionalSettings:PersonalDevotionalSettings={};
const selectedMethodTags = new Set<string>();
const journalFilters = { profile: '', date: '' };
let prayerReturn: 'journal' | 'today-prayer' = 'journal';
// The journal's two panels share the date selected in the calendar. The
// standalone daily-prayer view has its own date so it always opens on today.
let standalonePrayerDay = '';
function activePrayerDay() {
  return (view === 'journal' ? journalFilters.date : standalonePrayerDay) || localDate(stamp());
}
function selectPrayerDay(day: string) {
  if (view === 'journal') journalFilters.date = day;
  else standalonePrayerDay = day;
}
let prayerSaving = false;
let journalPanel: 'notes' | 'prayers' = 'notes';
let lastChapter: number|undefined;
let theme: 'light'|'dark' = 'light';
let largeText = false;
let lastBackupAt = '';
let backupReminderDismissed = false;
let storagePersistence: 'granted'|'not-granted'|'unsupported' = 'unsupported';
let accountId: string|null = null;
let accountLabel = '';
let cloudError = '';
let cloud: ReturnType<typeof createCloud> = null;
let stopCloud: (() => void)|null = null;
let wakeLock: WakeLockSentinel|null = null;
const today = new Date();
let calendarYear = today.getFullYear(), calendarMonth = today.getMonth(), calendarDay = localDate(today.toISOString());
let filtersOpen = false;
let commonPresetMenuProfileId:string|undefined;
let devotionalDay = localCalendarDate(new Date());
let devotionalSlot: ReadingSlot = 'morning';
type DailyTextReading={key:string;scriptureQuote?:string;text:string[]};
const dailyTextCache=new Map<string,Map<string,DailyTextReading>>();
async function loadDailyText(source:DailyDevotionalSource){
  if(!source.contentAsset)throw new Error('Source has no bundled reading asset');
  const cached=dailyTextCache.get(source.id);
  if(cached)return cached;
  const response=await fetch('./data/'+source.contentAsset);
  if(!response.ok)throw new Error('Daily devotional text could not be loaded');
  const readings=await response.json() as DailyTextReading[];
  const byKey=new Map(readings.map(reading=>[reading.key,reading]));
  dailyTextCache.set(source.id,byKey);
  return byKey;
}
const selectedActivities = new Set<string>(), selectedFocus = new Set<string>();
function scriptureHint(profile:Profile):string {
  const label=scriptureGuidanceLabel(profile);
  return profile.scriptureScopeLabel?`${label} · ${profile.scriptureScopeLabel}`:label;
}
type MethodReturn = {view: string; anchor: string; scroll: number};
let methodReturn: MethodReturn|null = null;
const uid = () => crypto.randomUUID();
function openDatabase(name: string) {
  const account = name.startsWith('jing-shi-user-');
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(name, account ? 3 : 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const store of ['sessions', 'settings']) if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, {keyPath:'id'});
      if (account && !db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox', {keyPath:'key'});
      for (const store of ['memoryItems','memoryReviews']) if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, {keyPath:'id'});
    };
    req.onsuccess = () => { req.result.onversionchange = () => req.result.close(); resolve(req.result); };
    req.onerror = () => reject(req.error);
  });
}
let dbPromise = openDatabase('jing-shi-local');
async function allSessions():Promise<Session[]>{const db=await dbPromise; return new Promise((res,rej)=>{const q=db.transaction('sessions').objectStore('sessions').getAll();q.onsuccess=()=>res(q.result as Session[]);q.onerror=()=>rej(q.error);});}
async function writeMemoryItems(items:MemoryItem[],review?:MemoryReview){
  const generation=accountSwitch,db=await dbPromise,tx=editTransaction(db,'memoryItems',...(review?['memoryReviews']:[]));
  const store=tx.objectStore('memoryItems');
  for(const item of items){store.put(item);enqueue(tx,{collection:'memoryItems',id:item.id,data:item as unknown as Record<string,unknown>});}
  if(review){tx.objectStore('memoryReviews').put(review);enqueue(tx,{collection:'memoryReviews',id:review.id,data:review as unknown as Record<string,unknown>});}
  await transactionComplete(tx);
  if(generation===accountSwitch)syncSoon();
}
async function saveMemoryItem(item:MemoryItem,review?:MemoryReview){await writeMemoryItems([item],review);memoryItems=memoryItems.filter(existing=>existing.id!==item.id).concat(item);if(review&&!memoryReviews.some(existing=>existing.id===review.id))memoryReviews.push(review);}
async function saveMemoryMonthlySelection(selection:{month:string;ids:string[]}){const db=await dbPromise,tx=editTransaction(db,'settings');tx.objectStore('settings').put({id:'memoryMonthlySelection',...selection});enqueue(tx,{collection:'settings',id:'memoryMonthlySelection',data:selection});await transactionComplete(tx);memoryMonthlySelection=selection;syncSoon();}
async function saveSession(s:Session) {
  try {
    const db = await dbPromise;
    const tx = editTransaction(db, 'sessions');
    tx.objectStore('sessions').put(s);
    enqueue(tx, {collection:'sessions', id:s.id, data:s});
    await transactionComplete(tx);
    storageError = '';
    syncSoon();
  } catch (error) { storageError='本地保存失败，请先复制笔记并导出备份。'; throw error; }
}
async function load(){
  try {
    await refreshJournal();
    favorites = await readFavorites();
    dailyHomeShelf = validDailyShelfKeys((await readSetting<{keys:unknown}>('dailyHomeShelf'))?.keys);
    personalDevotionalSettings = normalizePersonalDevotionalSettings(await readSetting<unknown>('personalDevotionalSettings'));
    prayers = (await readSetting<{items:Prayer[]}>('prayers'))?.items ?? [];
    const memoryDb=await dbPromise;
    memoryItems=await result(memoryDb.transaction('memoryItems').objectStore('memoryItems').getAll()) as MemoryItem[];
    memoryReviews=await result(memoryDb.transaction('memoryReviews').objectStore('memoryReviews').getAll()) as MemoryReview[];
    memoryMonthlySelection=await readSetting<{month:string;ids:string[]}>('memoryMonthlySelection')??null;
    const timed=applyMemoryTimeouts(memoryItems,localDate(stamp()),stamp());
    if(timed.some((item,index)=>item!==memoryItems[index])){memoryItems=timed;await writeMemoryItems(timed);}
    lastChapter = (await readSetting<{number: number}>('lastChapter'))?.number;
    const appearance = await readSetting<{theme?: string; largeText?: boolean}>('appearance');
    if (appearance?.theme === 'dark' || appearance?.theme === 'light') theme = appearance.theme;
    else if (window.matchMedia('(prefers-color-scheme: dark)').matches) theme = 'dark';
    largeText = appearance?.largeText === true;
    const backup = await readSetting<{lastBackupAt?: string; dismissed?: boolean}>('backup');
    lastBackupAt = backup?.lastBackupAt ?? '';
    backupReminderDismissed = backup?.dismissed === true;
    if (navigator.storage?.persist) {
      try { storagePersistence = await navigator.storage.persist() ? 'granted' : 'not-granted'; }
      catch { storagePersistence = 'not-granted'; }
    }
    applyAppearance();
  } catch { storageError='无法读取本地存储。请检查浏览器存储权限。'; }try{const response=await fetch('./bible/cuvs.json');if(!response.ok)throw new Error('本地文件读取失败');const data=await response.json();bibleBooks=data.books as BibleBook[];}catch{bibleLoadError='请重新加载应用，或检查本地和合本数据文件。';}try{await loadDailyLightIndex();}catch{}render();}
const stamp=()=>new Date().toISOString();
const iconPaths: Record<string,string> = {home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',library:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',practices:'<path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/>',memory:'<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',list:'<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',archive:'<rect x="3" y="5" width="18" height="5" rx="1"/><path d="M5 10v10h14V10M10 14h4"/>',history:'<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',journal:'<path d="M8 3H5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3"/><path d="M8 3h8v4H8zM8 12h8M8 16h8"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'};
iconPaths.account = '<circle cx="12" cy="8" r="3.5"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>';
function icon(name:string){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;}
const sections = [['home','今日'],['library','资源'],['practices','方法'],['memory','背诵'],['journal','笔记']];
function navButtons(){const active=view==='prayer-management'?(prayerReturn==='journal'?'journal':'home'):['today-prayer','scripture-practice','today-drafts'].includes(view)?'home':view.startsWith('chapter-')||view.startsWith('book-')?'library':view.startsWith('method-')?'practices':view.startsWith('memory-')?'memory':['session','ended'].includes(view)?'journal':view;return sections.map(([id,label])=>`<button class="nav-item ${id===active?'on':''}" data-view="${id}"><span class="nav-glyph">${icon(id)}</span>${label}</button>`).join('');}
function nav(){return `<aside class="rail"><button class="brand" data-view="home"><img class="brand-mark" src="./images/day-night-192.png" width="36" height="36" alt=""><span>昼夜思想<small>我的灵修指引</small></span></button><nav>${navButtons()}</nav><div class="rail-bottom"><div class="privacy"><span class="lock">⌑</span><div><b>${accountId ? '已登录 · 云端同步' : '访客 · 仅此设备'}</b><small>${accountId ? '笔记保存在本机与云端' : '记录不会上传或同步'}</small></div></div></div></aside>`;}
function header(kicker:string,title:string,sub='',action='',actionName='backup'){return `<div class="page-head"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${action ? `<button class="round-action" aria-label="${actionName==='memory-add'?'添加经文':'备份与恢复'}" data-action="${actionName}">${action}</button>` : ''}</div>`}
function sessionPreview(s:Session){return Object.values(s.notes).find(note=>note.trim())?.trim().slice(0,78) || '';}
function calendar(){
  const first = new Date(calendarYear,calendarMonth,1), days = new Date(calendarYear,calendarMonth+1,0).getDate();
  const offset = (first.getDay()+6)%7;
  const counts = new Map<string, { draft: number; saved: number }>();
  for (const session of journal) {
    const key = localDate(session.createdAt);
    const count = counts.get(key) ?? {draft: 0, saved: 0};
    count[session.status]++;
    counts.set(key, count);
  }
  const cells = Array.from({length: days}, (_, i) => {
    const day = localDate(new Date(calendarYear, calendarMonth, i + 1).toISOString());
    const count = counts.get(day);
    const devotionMark = count?.saved ? '<i class="saved"></i>' : count?.draft ? '<i class="draft"></i>' : '';
    const duePrayers = checklistItems(prayers, day);
    const recordedPrayers = duePrayers.filter(p => p.days.includes(day)).length;
    const prayedBefore = prayers.some(p => p.days.includes(day));
    const hasUnprayedDateSpecific = prayers.some(p => !p.archived && p.frequency === '当天' && p.until === day && !p.days.includes(day));
    const hasPendingAfterPrayer = prayedBefore && duePrayers.length > recordedPrayers;
    const prayerMark = hasUnprayedDateSpecific || hasPendingAfterPrayer
      ? '<i class="prayed-draft"></i>'
      : prayedBefore ? '<i class="prayed"></i>' : '';
    const devotionLabel = count?.saved ? `灵修 ${count.saved} 段` : count?.draft ? `灵修 ${count.draft} 段草稿` : '灵修无记录';
    const prayerLabel = hasPendingAfterPrayer ? `祷告部分完成 ${recordedPrayers}/${duePrayers.length}` : prayedBefore ? '祷告有记录' : hasUnprayedDateSpecific ? '祷告有待办' : '祷告无事项';
    return `<button data-calendar-day="${day}" class="${day === calendarDay ? 'selected' : ''} ${day === localDate(stamp()) ? 'today' : ''}" aria-label="${day}，${devotionLabel}，${prayerLabel}，查看当天笔记">
      ${i + 1}<span class="day-marks" aria-hidden="true">${devotionMark}${prayerMark}</span></button>`;
  });
  return `<section class="calendar-panel"><div class="calendar-head"><h2>足迹</h2><div><button data-calendar="prev" aria-label="上个月">‹</button><strong>${calendarYear}年${calendarMonth+1}月</strong><button data-calendar="next" aria-label="下个月">›</button></div></div>
    <div class="calendar-weekdays">${['一','二','三','四','五','六','日'].map(x=>`<span>${x}</span>`).join('')}</div>
    <div class="calendar-grid">${Array(offset).fill('<span></span>').join('')}${cells.join('')}</div>
    <div class="calendar-footer"><span><span class="calendar-legend-group">操练 <i class="legend-dot draft"></i><i class="legend-dot saved"></i></span><span class="calendar-legend-group">祷告 <i class="legend-dot prayed-draft"></i><i class="legend-dot prayed"></i></span></span><button class="calendar-today" data-calendar="today">回到今天</button></div>
    </section>`;
}
function defaultDailySource() {
  const source=dailySources.find(item=>item.id===personalDevotionalSettings.defaultResourceId);
  if(!source)return undefined;
  const slot=source.slots?.find(item=>item.id===personalDevotionalSettings.defaultSlot)?.id??source.slots?.[0]?.id;
  return {source,slot};
}
function defaultDailyReading(day:string):DailyStartContext|undefined {
  const selection=defaultDailySource();
  if(!selection)return undefined;
  const {source,slot}=selection;
  const entry=sourceEntryForDate(source.id,day,slot);
  return entry?{source,entry,day,slot}:undefined;
}
function commonMethodChoice() {
  const profile=profiles.find(item=>item.id===personalDevotionalSettings.commonMethodId);
  const preset=profile?.presets?.find(item=>item.id===personalDevotionalSettings.commonPresetId);
  return profile&&(!profile.presets?.length||preset)?{profile,preset}:undefined;
}
function compatibleCommonMethod(reading:DailyStartContext|undefined) {
  const choice=commonMethodChoice();
  if(!choice||!reading)return undefined;
  const compatible=dailyMethodsForEntry(reading.entry).some(item=>item.profile.id===choice.profile.id&&(item.preset?.id??'')===(choice.preset?.id??''));
  return compatible?choice:undefined;
}
function defaultDailyResourceMarkup(day:string) {
  const selection=defaultDailySource();
  if(!selection)return '<button class="home-default-resource-empty" data-view="library">选择灵修资源 <span aria-hidden="true">＋</span></button>';
  const {source,slot}=selection,entry=sourceEntryForDate(source.id,day,slot);
  const refs=entry?(entry.scriptureRefs.length>3?entry.scriptureRefs.slice(0,2).join('；')+` 等 ${entry.scriptureRefs.length} 处`:dailyEntryReferenceLabel(entry)):'今日没有经文索引';
  return `<button class="home-default-resource" data-daily-source="${esc(source.id)}" ${slot?`data-daily-slot="${slot}"`:''}><img src="${esc(source.coverUrl??'')}" alt="" loading="lazy"><span><b>${esc(source.shortTitle??source.title)}</b><small>${slot?`${esc(source.slots?.find(item=>item.id===slot)?.label??'')} · `:''}${esc(refs)}</small></span><span aria-hidden="true">→</span></button>`;
}
function home() {
  const day = localDate(stamp());
  const drafts = todayDraftSessions(journal, day);
  const entry = (action:string, title:string, detail='') => `<button class="routine-entry" ${action}><span>${title}</span>${detail ? `<small>${esc(detail)}</small>` : ''}<span class="routine-arrow" aria-hidden="true">→</span></button>`;
  const resumeLink = drafts.length
    ? `<button class="home-resume-link" ${drafts.length===1?`data-open="${esc(drafts[0].id)}"`:'data-view="today-drafts"'}>继续未完成 (${drafts.length})</button>`
    : '';
  const {completed, total} = todayPrayerStatus(prayers, day);
  const prayerDetail = total ? (completed < total ? `${total-completed} 项待祷告` : '今日事项已祷告') : '';
  const dueMemoriesToday=dueMemories(memoryItems,day),activeMemories=memoryItems.filter(item=>item.state==='learning'||item.state==='reviewing'),pendingMemories=memoryItems.filter(item=>item.state==='pending');
  const memoryFocus=dueMemoriesToday[0]??activeMemories[0]??pendingMemories[0]??memoryItems[0],memoryPresentationForHome=memoryFocus?memoryPresentation(memoryFocus,{today:day,activeCount:activeMemoryCount(memoryItems)}):undefined;
  const archivedMemories=memoryItems.filter(item=>item.state==='archived');
  const memoryDetail=dueMemoriesToday.length?`${memoryPresentationForHome?.primaryAction.label} ${dueMemoriesToday.length} 段`:activeMemories.length?`${memoryPresentationForHome?.stateLabel} · ${activeMemories.length} 段`:pendingMemories.length?`${memoryPresentationForHome?.stateLabel} · ${pendingMemories.length} 段`:archivedMemories.length?`${memoryPresentationForHome?.stateLabel} · ${archivedMemories.length} 段`:'建立经文背诵清单';
  const memoryEntry=`<button class="routine-entry home-memory-entry" data-view="memory"><span class="routine-icon">${icon('memory')}</span><span class="routine-entry-copy"><b>经文背诵</b><small>${memoryDetail}</small></span><span class="routine-arrow" aria-hidden="true">›</span></button>`;
  const prayer = entry('data-view="today-prayer"', '祷告清单', prayerDetail);
  const scriptureEntry=entry('data-view="scripture-practice"','从经文开始','先选经文，再选方法');
  const methodEntry=entry('data-view="practices"','从方法开始','先选方法，再按需选经文');
  const date = new Intl.DateTimeFormat('zh-CN', {month: 'long', day: 'numeric', weekday: 'long'}).format(new Date());
  const accountStatus = accountId ? '已登录' : '访客';
  return `<div class="home-heading">${header(date, '昼夜思想')}<button class="settings-trigger account-trigger${accountId ? ' signed-in' : ''}" data-action="settings" aria-label="${accountStatus}，打开设置">${icon('account')}<span>${accountStatus}</span></button></div>
    <div class="home-hero"><div class="hero-copy">
      <blockquote class="home-verse">惟喜爱耶和华的律法，昼夜思想，这人便为有福！</blockquote>
      <p class="hero-reference">诗篇 1:2</p>
    </div></div>
    <div class="home-paths">
      <section class="home-start">
        <div class="home-section-heading"><h2>今日灵修</h2>${resumeLink}</div>
        ${defaultDailyResourceMarkup(day)}
        <div class="routine-list home-entry-list">${scriptureEntry}${methodEntry}${prayer}${memoryEntry}</div>
      </section>
    </div>
    ${calendar()}
    `;
}
function todayDraftsPage() {
  const drafts=todayDraftSessions(journal,localDate(stamp()));
  return `<div class="method-detail-top"><button class="back-link" data-view="home">← 今日</button></div>${header('今日灵修','继续未完成','今天尚未完成的操练可以从这里恢复。')}${drafts.length?`<div class="today-draft-list">${drafts.map(session=>`<article class="journal-item"><div class="journal-date"><time datetime="${esc(session.updatedAt??session.createdAt)}">${new Date(session.updatedAt??session.createdAt).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}</time></div><button class="journal-content" data-open="${esc(session.id)}"><b>${esc(session.profileTitle)}${session.presetTitle?` · ${esc(session.presetTitle)}`:''}</b><span>${esc(session.scripture||'未选经文')} · 未完成</span></button></article>`).join('')}</div>`:'<p class="empty-journal">今天没有未完成的操练。</p>'}`;
}
function memoryContext(item:MemoryItem,practiceKind?:MemoryPracticeKind){return memoryPresentation(item,{today:localDate(stamp()),activeCount:activeMemoryCount(memoryItems),practiceKind});}
function memoryPrimaryControl(item:MemoryItem,presentation:ReturnType<typeof memoryContext>,className='memory-icon-action'){
  const action=presentation.primaryAction,kind=action.kind==='queue'?'reactivate':action.kind;
  return `<button class="${className}" data-memory-${kind}="${item.id}" ${kind==='practice'?'data-memory-practice-kind="practice"':''} ${action.disabled?'disabled':''}${action.reason?` title="${esc(action.reason)}"`:''}>${action.label}</button>`;
}
function memoryManagementMenu(item:MemoryItem,presentation:ReturnType<typeof memoryContext>){
  return `<details class="memory-row-menu"><summary class="memory-icon-action memory-more" aria-label="更多管理操作 ${esc(item.reference)}">⋯</summary><div class="memory-overflow-menu">${presentation.managementActions.map(action=>`<button data-memory-${action.kind==='pause'?'pause':action.kind}="${item.id}">${action.label}</button>`).join('')}</div></details>`;
}
function memoryRow(item:MemoryItem,showState=true){
  const presentation=memoryContext(item),daily=memoryDailyPresentation(item,memoryReviews,localDate(stamp())),active=item.state==='learning'||item.state==='reviewing';
  const archivedCompleted=item.state==='archived'&&presentation.isMastered&&daily.state==='completed'?`<span class="memory-daily-complete"><span aria-hidden="true">✓</span> 今日已完成</span>`:'';
  const status=active?daily.state==='completed'?`<span class="memory-daily-complete"><span aria-hidden="true">✓</span> 今日已完成</span>${daily.nextReviewLabel?`<span>${daily.nextReviewLabel}</span>`:''}`:daily.state==='due'?'<span class="memory-daily-due">今日待复习</span>':daily.nextReviewLabel?`<span>${daily.nextReviewLabel}</span>`:'':showState?`${archivedCompleted}<span class="memory-status-chip ${presentation.isMastered?'mastered':''}">${presentation.stateLabel}</span>${presentation.nextReviewLabel?`<span>${presentation.nextReviewLabel}</span>`:''}`:'';
  return `<article class="memory-row"><button class="memory-row-main" data-memory-open="${item.id}"><b>${esc(item.reference)}</b><small>${status}</small></button>${memoryPrimaryControl(item,presentation)}${memoryManagementMenu(item,presentation)}</article>`;
}
function memoryDailyTaskRow(item:MemoryItem,review?:MemoryReview){
  const presentation=memoryContext(item);
  if(review){const grade=review.grade==='good'?'熟练背出':review.grade==='hard'?'不太熟练':'没记住',next=presentation.nextReviewLabel;return `<article class="memory-daily-row is-complete"><span class="memory-daily-check" aria-hidden="true">✓</span><button class="memory-daily-copy" data-memory-open="${item.id}"><b>${esc(item.reference)}</b><small>${grade}${next?` · ${next}`:presentation.isMastered?' · 已掌握':''}</small></button></article>`;}
  return `<article class="memory-daily-row"><span class="memory-daily-dot" aria-hidden="true"></span><button class="memory-daily-copy" data-memory-open="${item.id}"><b>${esc(item.reference)}</b><small>今日待复习</small></button>${memoryPrimaryControl(item,presentation)}</article>`;
}
function memoryPage(){
  const today=localDate(stamp()),active=memoryItems.filter(item=>item.state==='learning'||item.state==='reviewing'),pending=memoryItems.filter(item=>item.state==='pending'),archived=memoryItems.filter(item=>item.state==='archived');
  const due=dueMemories(memoryItems,today).filter(item=>!scheduledReviewCompletedToday(memoryReviews,item.id,today)),completed=scheduledCompletionsToday(memoryItems,memoryReviews,today),task=scheduledTaskStatus(memoryReviews,today,due,memoryItems);
  const nearest=active.filter(item=>item.nextReviewDate).sort((a,b)=>(a.nextReviewDate??'').localeCompare(b.nextReviewDate??''))[0],nearestLabel=nearest?memoryContext(nearest).nextReviewLabel.replace('复习',''):'暂无复习安排';
  return `<div class="memory-home">${header('个人操练','经文背诵','','＋','memory-add')}
    <section class="memory-summary ${task.state==='complete'?'is-complete memory-summary-done':''}"><div class="memory-summary-copy"><h2>${task.state==='complete'?'今日任务已完成':'今日任务'}</h2><p class="memory-summary-compact">${task.state==='complete'?`已完成 ${task.completedCount} 段经文`:task.dueCount?`今日有 ${task.dueCount} 段待复习`:'今日暂无待复习'}</p></div>${task.state==='complete'?`<span class="memory-task-count">${task.completedCount}/${task.completedCount}</span>`:task.dueCount?`<span class="memory-task-count">${task.completedCount}/${task.completedCount+task.dueCount}</span>`:''}${due.length||completed.length?`<div class="memory-daily-list">${due.map(item=>memoryDailyTaskRow(item)).join('')}${completed.map(({item,review})=>memoryDailyTaskRow(item,review)).join('')}</div>`:''}</section>
    <section class="memory-tertiary"><div class="memory-secondary-nav"><button class="memory-nav-row" data-view="memory-pending"><span class="memory-nav-icon">${icon('list')}</span><span class="memory-nav-copy"><b>待背诵</b><small>尚未开始的经文</small></span><span class="memory-nav-count">${pending.length} 段</span><span class="memory-chevron">›</span></button><button class="memory-nav-row" data-view="memory-plan"><span class="memory-nav-icon">${icon('calendar')}</span><span class="memory-nav-copy"><b>复习计划</b><small>下次复习：${nearestLabel}</small></span><span class="memory-nav-count">${active.length} / 5 段</span><span class="memory-chevron">›</span></button><button class="memory-nav-row" data-view="memory-archive"><span class="memory-nav-icon">${icon('archive')}</span><span class="memory-nav-copy"><b>归档经文</b><small>已掌握与暂不背诵</small></span><span class="memory-nav-count">${archived.length} 段</span><span class="memory-chevron">›</span></button></div></section>
  </div>`;
}
function memoryPendingPage(){
  const pending=memoryItems.filter(item=>item.state==='pending').sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  return `<div class="memory-home"><div class="memory-detail-top"><button class="back-link" data-view="memory">‹ 经文背诵</button></div>${header('经文背诵','待背诵',`${pending.length} 段尚未开始`)}${pending.length?`<div class="memory-list memory-pending-list">${pending.map(item=>`<article class="memory-row memory-pending-row"><button class="memory-row-main" data-memory-open="${item.id}"><b>${esc(item.reference)}</b></button>${memoryPrimaryControl(item,memoryContext(item))}</article>`).join('')}</div>`:'<p class="memory-empty-compact">暂无待背诵的经文</p>'}</div>`;
}
function memoryPlanPage(){
  const active=memoryItems.filter(item=>item.state==='learning'||item.state==='reviewing').sort((a,b)=>(a.nextReviewDate??'').localeCompare(b.nextReviewDate??'')||a.createdAt.localeCompare(b.createdAt));
  return `<div class="memory-home"><div class="memory-detail-top"><button class="back-link" data-view="memory">‹ 经文背诵</button></div>${header('经文背诵','复习计划',`${active.length} / 5 段进行中`)}${active.length?`<div class="memory-list">${active.map(item=>memoryRow(item)).join('')}</div>`:'<p class="memory-empty-compact">暂无进行中的经文</p>'}</div>`;
}
function memoryArchivePage(){
  const archived=memoryItems.filter(item=>item.state==='archived'),mastered=archived.filter(item=>item.archiveReason?.startsWith('mastered'));
  const filtered=archived.filter(item=>memoryArchiveFilter==='all'||(memoryArchiveFilter==='mastered'?item.archiveReason?.startsWith('mastered'):!item.archiveReason?.startsWith('mastered'))).filter(item=>!memoryFilterText||`${item.reference} ${passageText(item.range)}`.includes(memoryFilterText));
  return `<div class="memory-home"><div class="memory-detail-top"><button class="back-link" data-view="memory">‹ 经文背诵</button></div>${header('经文背诵','归档经文')}<div class="memory-archive-monthly-link"><button class="memory-nav-row" data-view="memory-monthly"><span class="memory-nav-icon">${icon('history')}</span><span class="memory-nav-copy"><b>每月重温</b><small>${mastered.length?'已掌握的经文':'暂无可重温经文'}</small></span><span class="memory-nav-count">${mastered.length} 段</span><span class="memory-chevron">›</span></button></div><div class="memory-archive-filters" role="group" aria-label="归档筛选"><button data-memory-archive-filter="all" aria-pressed="${memoryArchiveFilter==='all'}">全部</button><button data-memory-archive-filter="mastered" aria-pressed="${memoryArchiveFilter==='mastered'}">已掌握</button><button data-memory-archive-filter="paused" aria-pressed="${memoryArchiveFilter==='paused'}">暂不背诵</button></div><label class="memory-filter-label">搜索经文<input class="text-input" data-memory-filter value="${esc(memoryFilterText)}" placeholder="书卷、章节或正文"></label><div class="memory-list">${filtered.map(item=>memoryRow(item)).join('')||'<p class="memory-empty-compact">暂无符合条件的经文</p>'}</div></div>`;
}
function memoryMonthlyPage(){
  const month=localDate(stamp()).slice(0,7),mastered=memoryItems.filter(item=>item.state==='archived'&&item.archiveReason?.startsWith('mastered')).sort((a,b)=>{const ad=memoryReviews.filter(r=>r.itemId===a.id&&r.kind==='monthly').at(-1)?.reviewedAt??a.createdAt;const bd=memoryReviews.filter(r=>r.itemId===b.id&&r.kind==='monthly').at(-1)?.reviewedAt??b.createdAt;return ad.localeCompare(bd);});
  let ids=memoryMonthlySelection?.month===month?memoryMonthlySelection.ids.filter(id=>mastered.some(item=>item.id===id)):[];if(!ids.length)ids=mastered.slice(0,3).map(item=>item.id);const selected=ids.map(id=>mastered.find(item=>item.id===id)).filter((item):item is MemoryItem=>Boolean(item)),complete=monthlyReviewIsComplete(ids,memoryReviews,month),started=selected.some(item=>memoryReviews.some(review=>review.kind==='monthly'&&review.itemId===item.id&&review.localDate.startsWith(month)));
  return `<div class="memory-home"><div class="memory-detail-top"><button class="back-link" data-view="memory">‹ 经文背诵</button></div>${header('经文背诵','每月重温',`${month} · ${selected.length} 段经文`)}${selected.length?`<div class="memory-list">${selected.map(item=>memoryRow(item,false)).join('')}</div>${complete?`<p class="memory-monthly-complete">本月重温已完成</p><button class="dark-button memory-monthly-start" data-memory-monthly-voluntary-start>自愿重温</button>`:`<button class="dark-button memory-monthly-start" data-memory-monthly-start>${started?'继续本月重温':'开始本月重温'}</button>`}`:'<p class="memory-empty-compact">暂无已掌握的经文可供重温</p>'}</div>`;
}
function memoryAddPage(){const range=memoryRange,valid=rangeIsValid(range),reference=valid?formatReference(range):'';return `<div class="method-detail-top"><button class="back-link" data-view="memory">← 经文背诵</button></div>${header('经文背诵','添加经文','选择本地和合本的经节范围。')}<section class="scripture-preparation-page"><div class="passage-range-picker">${rangePointFields('start','起始',range?.start)}${rangePointFields('end','结束',range?.end)}</div>${valid?`<figure class="passage-preview"><figcaption><b>${esc(reference)}</b><span>和合本（简体）</span></figcaption><blockquote class="scripture-quote">${quoteMarkup(range,passageText(range))}</blockquote></figure>`:''}<button class="dark-button" data-action="memory-confirm-add" ${valid?'':'disabled'}>加入待背诵清单</button></section>`;}
function memoryDetailPage(){
  const item=memoryItems.find(value=>value.id===memorySelectedId);
  if(!item)return memoryPage();
  const presentation=memoryContext(item);
  const history=memoryReviews.filter(review=>review.itemId===item.id).sort((a,b)=>b.reviewedAt.localeCompare(a.reviewedAt));
  const visibleHistory=memoryHistoryExpanded?history:history.slice(0,3);
  const sources=item.sources.map(source=>{
    if(source.kind==='manual')return '<div class="memory-source-row"><span class="memory-source-icon">✎</span><span>手动添加</span></div>';
    if(source.kind==='daily'){
      const available=dailySources.some(value=>value.id===source.resourceId);
      return available?`<button class="memory-source-row" data-memory-source-daily="${encodeURIComponent(source.resourceId??'')}:${source.date??''}"><span class="memory-source-icon">${icon('library')}</span><span>每日灵修 · ${esc(source.date??'')}</span><span class="memory-chevron">›</span></button>`:`<div class="memory-source-row"><span class="memory-source-icon">${icon('library')}</span><span>每日灵修 · ${esc(source.date??'')} · 来源不可用</span></div>`;
    }
    const session=journal.find(value=>value.id===source.sessionId);
    if(session)return `<button class="memory-source-row" data-memory-source-session="${esc(source.sessionId??'')}"><span class="memory-source-icon">${icon('journal')}</span><span>灵修笔记 · ${new Date(session.createdAt).toLocaleDateString('zh-CN')}</span><span class="memory-chevron">›</span></button>`;
    return `<div class="memory-source-row"><span class="memory-source-icon">${icon('journal')}</span><span>灵修笔记 · 来源不可用</span></div>`;
  }).join('');
  const historyText=(review:MemoryReview)=>review.kind==='scheduled'?review.grade==='good'?'熟练背出':review.grade==='hard'?'不太熟练':'没记住':review.kind==='monthly'?'每月重温':'自由练习';
  const daily=memoryDailyPresentation(item,memoryReviews,localDate(stamp())),active=item.state==='learning'||item.state==='reviewing';
  const overflow=`<details class="memory-detail-menu"><summary class="memory-detail-menu-trigger" aria-label="更多经文操作">⋯</summary><div class="memory-overflow-menu">${presentation.managementActions.map(action=>`<button data-memory-${action.kind==='pause'?'pause':action.kind}="${item.id}">${action.label}</button>`).join('')}</div></details>`;
  const dailyLabel=active?daily.state==='completed'?`<span class="memory-daily-complete"><span aria-hidden="true">✓</span> 今日已完成</span>${daily.nextReviewLabel?`<span>${daily.nextReviewLabel}</span>`:''}`:daily.state==='due'?'<span class="memory-daily-due">今日待复习</span>':daily.nextReviewLabel?`<span>${daily.nextReviewLabel}</span>`:'' : daily.state==='completed'?'<span class="memory-daily-complete"><span aria-hidden="true">✓</span> 今日已完成</span>':'';
  return `<div class="memory-detail-page"><div class="memory-detail-top"><button class="back-link" data-view="memory">‹ 经文背诵</button>${overflow}</div><header class="memory-detail-heading"><div class="eyebrow">个人操练</div><h1>${esc(item.reference)}</h1><div class="memory-detail-meta">${dailyLabel}<span class="memory-status-chip ${presentation.isMastered?'mastered':''}">${presentation.stateLabel}</span><span class="memory-translation">和合本</span></div></header><figure class="passage-preview memory-detail-passage"><figcaption>和合本（简体）</figcaption><blockquote class="scripture-quote">${quoteMarkup(item.range,passageText(item.range))}</blockquote></figure>${memoryPrimaryControl(item,presentation,'dark-button memory-primary-action')}${presentation.primaryAction.reason?`<p class="memory-action-reason">${esc(presentation.primaryAction.reason)}</p>`:''}<section class="memory-detail-sources" aria-label="经文来源">${sources||'<div class="memory-source-row"><span class="memory-source-icon">✎</span><span>手动添加</span></div>'}</section><section class="memory-history"><div class="memory-history-heading"><h2>复习记录</h2><span>${history.length} 次</span></div>${visibleHistory.length?`<ol>${visibleHistory.map(review=>`<li><time datetime="${esc(review.reviewedAt)}">${review.localDate===localDate(stamp())?'今天':review.localDate===addCalendarDays(localDate(stamp()),-1)?'昨天':new Date(`${review.localDate}T12:00:00`).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})}</time><span class="memory-history-result">${historyText(review)}</span></li>`).join('')}</ol>`:'<p>尚无记录。</p>'}${history.length>3?`<button class="text-button memory-history-toggle" data-memory-history-toggle>${memoryHistoryExpanded?'收起':'查看全部'}</button>`:''}</section></div>`;
}
function memoryPracticePage(){
  const item=memoryItems.find(entry=>entry.id===memoryQueue[memoryQueueIndex]);
  if(!item)return `<div>${header('经文背诵','练习结束','本次练习已保存。')}<button class="dark-button" data-view="memory">返回经文背诵</button></div>`;
  const presentation=memoryContext(item,memoryPracticeKind),text=passageText(item.range),verses=versesInRange(item.range),answer=memoryMode==='read'?quoteMarkup(item.range,text):memoryMode==='hint'?verses.map(v=>`<span class="verse-line"><sup>${v.verse}</sup>${esc(v.text).replace(/[\u4e00-\u9fff]{1,3}/g,part=>part[0]+'＿'.repeat(Math.max(0,part.length-1)))}</span>`).join(' '):'',scheduled=memoryPracticeKind==='scheduled';
  const guidance=scheduled?'选择记忆情况后会更新下次复习。':memoryPracticeKind==='monthly'?'完成后会记入本月重温。':'自由练习不会更改正式复习安排。';
  return `<div class="memory-practice-head"><button class="back-link" data-action="memory-exit">← 返回</button><span>${memoryQueueIndex+1} / ${memoryQueue.length}</span></div>${header(presentation.practiceHeading,item.reference)}<div class="memory-practice"><div class="memory-modes"><button data-memory-mode="read" aria-pressed="${memoryMode==='read'}">阅读</button><button data-memory-mode="hint" aria-pressed="${memoryMode==='hint'}">提示</button><button data-memory-mode="recall" aria-pressed="${memoryMode==='recall'}">背诵</button></div><blockquote class="memory-passage">${answer||esc(item.reference)}${memoryMode==='recall'?'<small>试着在心里或轻声背诵这段经文。</small>':''}</blockquote>${memoryMode!=='read'?'<button class="text-button" data-memory-show>查看完整经文</button>':''}<p class="memory-muted">${guidance}</p>${scheduled?`<div class="memory-grades"><button data-memory-grade="again">没记住</button><button data-memory-grade="hard">不太熟练</button><button class="dark-button" data-memory-grade="good">熟练背出</button></div>`:`<button class="dark-button" data-memory-next>完成重温</button>`}</div>`;
}
function memorySelectionModal(){if(!memorySelection)return '';const verses=passagePointsInRange(memorySelection.range);return `<div class="scrim"><section class="modal memory-selection-modal" role="dialog" aria-modal="true" aria-labelledby="memory-selection-title"><button class="modal-close" data-action="memory-selection-close" aria-label="关闭">×</button><h2 id="memory-selection-title">选择要加入背诵的经节</h2><p>${esc(formatReference(memorySelection.range))} · 和合本（简体）</p>${verses.length>12?'<p class="memory-muted">这段经文较长，可以按连续经节拆成多段。</p>':''}<div class="memory-select-actions"><button class="text-button" data-memory-selection-all>全选</button><button class="text-button" data-memory-selection-clear>清空</button></div><div class="memory-verse-options">${verses.map((verse,index)=>`<label><input type="checkbox" data-memory-verse="${index}" ${memorySelectedVerses.has(index)?'checked':''}><span><b>${esc(bibleBooks[verse.point.book].name)} ${verse.point.chapter}:${verse.point.verse}</b>${esc(verse.text)}</span></label>`).join('')}</div><div class="method-actions"><button class="outline-button" data-action="memory-selection-close">取消</button><button class="dark-button" data-action="memory-selection-confirm" ${memorySelectedVerses.size?'':'disabled'}>加入所选经文</button></div></section></div>`;}
function openMemoryVerseSelection(range:MemoryRange,source:MemorySource){memorySelection={range,source};memorySelectedVerses=new Set(passagePointsInRange(range).map((_,index)=>index));render();}
async function commitMemoryVerseSelection(){if(!memorySelection)return;const points=passagePointsInRange(memorySelection.range),selected=[...memorySelectedVerses].filter(index=>index>=0&&index<points.length),groups=contiguousIndexGroups(selected),sourceBase=memorySelection.source;for(const group of groups){const range:MemoryRange={start:points[group.start].point,end:points[group.end].point},key=memoryContentKey(range,'cuvs',bibleBooks.map(book=>book.name)),now=stamp(),source:MemorySource={...sourceBase,id:uid(),range,addedAt:now},existing=memoryItems.find(item=>item.contentKey===key);if(existing){const identity=(value:MemorySource)=>`${value.kind}|${value.sessionId??''}|${value.resourceId??''}|${value.date??''}|${value.range?memoryContentKey(value.range,'cuvs',bibleBooks.map(book=>book.name)):''}`;if(!existing.sources.some(value=>identity(value)===identity(source)))await saveMemoryItem({...existing,sources:[...existing.sources,source],updatedAt:now});}else await saveMemoryItem({id:uid(),contentKey:key,translationId:'cuvs',range,reference:formatReference(range),state:'pending',sources:[source],stage:0,createdAt:now,updatedAt:now,schedulerVersion:1});}memorySelection=null;memorySelectedVerses.clear();if(groups.length)alert(`已加入 ${groups.length} 段连续经文。`);render();}
const resourceBooks=[{id:'keller-prayer',title:'祷告',cover:'./images/keller-prayer.jpg',author:'Timothy Keller',englishTitle:'Prayer: Experiencing Awe and Intimacy with God',description:'本书从祷告的必要与本质谈起，继而借历代教会的祷告传统和主祷文，讨论祷告如何成为与神交谈、经历神的途径；后续章节转向默想经文、寻求神的同在与日常祷告操练。',shortDescription:'认识祷告的本质，学习历代教会的默想与祷告方法。',chapters}];
function defaultResourceActions(source:DailyDevotionalSource,inCard=false) {
  const slots=source.slots?.length?source.slots:[undefined];
  const isDefault=personalDevotionalSettings.defaultResourceId===source.id;
  return `<div class="default-resource-actions${inCard?' in-card':''}" aria-label="${esc(source.shortTitle??source.title)}默认设置">${slots.map(slot=>{
    const active=isDefault&&(slot?personalDevotionalSettings.defaultSlot===slot.id:!personalDevotionalSettings.defaultSlot);
    const slotLabel=slot?` · ${slot.label}`:'';
    const label=active?'取消默认':slot?`${slot.id==='morning'?'清晨':'夜间'}默认`:'设为默认';
    const compactLabel=inCard?(slot?(active?`${slot.id==='morning'?'清晨':'夜间'}✓`:`${slot.id==='morning'?'清晨':'夜间'}`):(active?'默认✓':'设默认')):label;
    return `<button class="outline-button default-resource-toggle${active?' is-default':''}" data-default-resource="${esc(source.id)}" data-default-slot="${slot?.id??''}" data-default-active="${active}" aria-label="${active?'取消':'设为'}默认灵修资源：${esc(source.shortTitle??source.title)}${slotLabel}" aria-pressed="${active}" title="${active?'取消':'设为'}默认${slotLabel}">${compactLabel}</button>`;
  }).join('')}</div>`;
}
function dailySourceCard(source:DailyDevotionalSource) {
  return `<article class="daily-source-item"><div class="daily-source-frame"><div class="daily-source-card">${source.coverUrl?`<span class="daily-cover-frame"><img class="daily-source-cover" src="${esc(source.coverUrl)}" alt="${esc(source.title)}${source.coverIsIllustration?'配图':'封面'}" loading="lazy"></span>`:'<span class="daily-source-mark" aria-hidden="true">✳</span>'}<span class="daily-source-copy"><span class="daily-source-heading"><b>${esc(source.shortTitle??source.title)}</b>${defaultResourceActions(source,true)}</span><small>${esc(source.author)}</small><span class="daily-source-description">${esc(source.description)}</span></span><span class="daily-source-arrow" aria-hidden="true">→</span><button class="daily-source-open" data-daily-source="${esc(source.id)}" aria-label="打开《${esc(source.shortTitle??source.title)}》"></button></div></div></article>`;
}
function library(){return `${header('书籍','灵修资源')}<section class="library-area"><h2>灵修指南</h2><section class="book-catalog">${resourceBooks.map(book=>`<article class="resource-feature"><img class="resource-cover" src="${book.cover}" width="298" height="450" alt="《${book.title}》英文版封面"><div class="resource-info"><h2>${book.title} · Prayer</h2><p class="resource-author">${book.author}</p><p class="resource-description">${book.shortDescription}</p></div><span class="resource-card-arrow" aria-hidden="true">→</span><button class="resource-card-hitbox" data-book-open="${book.id}" aria-label="打开《${book.title}》目录"></button></article>`).join('')}</section></section><section class="library-area daily-library"><h2>每日灵修</h2>${dailySources.map(dailySourceCard).join('')}</section>`;}
function bookDetail(){const book=resourceBooks.find(item=>view===`book-${item.id}`);if(!book)return library();return `<div class="method-detail-top"><button class="back-link" data-action="back-to-library">← 灵修资源</button></div>${header('灵修资源 · 目录',`《${book.title}》`,`${book.author} · ${book.englishTitle}`)}<p class="book-detail-description">${book.description}</p><section class="chapter-list"><div class="section-label">目录 <span>${book.chapters.length} 个章节</span></div>${book.chapters.map(ch=>`<button class="chapter-row available" data-chapter="${ch.number}"><span>${String(ch.number).padStart(2,'0')}</span><b>${ch.title} · ${ch.subtitle}</b><small>章节伴读</small></button>`).join('')}</section>`;}
function resourceButtons(p: Profile) {
  return p.sources.map(([number, anchor]) => {
    const chapter = chapters.find(item => item.number === number);
    return `<button class="resource-link" data-resource-chapter="${number}" data-resource-anchor="${anchor}">
      <span>阅读《祷告》第${number}章${chapter ? ` · ${esc(chapter.title)}` : ''}</span>
    </button>`;
  }).join('');
}

function favoriteButton(p: Profile) {
  const saved = favorites.has(p.id);
  return `<button class="outline-button" data-favorite="${p.id}" aria-pressed="${saved}">
    ${saved ? '★ 已收藏' : '☆ 收藏'}
  </button>`;
}
function commonMethodButton(p:Profile,preset?:Preset) {
  const active=personalDevotionalSettings.commonMethodId===p.id
    &&(personalDevotionalSettings.commonPresetId??'')===(preset?.id??'');
  return `<button class="outline-button common-method-toggle${active?' is-common':''}" data-default-method="${esc(p.id)}" data-default-preset="${preset?.id??''}" aria-label="${active?'取消':'设为'}常用方法：${esc(p.title)}${preset?` · ${esc(preset.title)}`:''}" aria-pressed="${active}">${active?'取消常用':'设为常用'}</button>`;
}
function commonPresetControl(p:Profile) {
  const presets=p.presets??[];
  if(!presets.length)return commonMethodButton(p);
  const isCommon=personalDevotionalSettings.commonMethodId===p.id;
  if(commonPresetMenuProfileId!==p.id)
    return `<button class="outline-button common-method-toggle" data-common-preset-menu="${p.id}" aria-expanded="false" aria-controls="common-preset-options-${p.id}">${isCommon?'更改方案':'设为常用'}</button>`;
  return `<div id="common-preset-options-${p.id}" class="common-preset-options" role="group" aria-label="选择${esc(p.title)}的常用方案">${presets.map(preset=>{
    const active=isCommon&&personalDevotionalSettings.commonPresetId===preset.id;
    const label=preset.title.split(' · ')[0];
    return `<button class="common-preset-choice${active?' is-selected':''}" data-common-preset="${p.id}" data-common-preset-id="${preset.id}" aria-pressed="${active}" title="${esc(preset.title)}">${active?'✓ ':''}${esc(label)}</button>`;
  }).join('')}${isCommon?`<button class="common-preset-cancel" data-common-preset-cancel="${p.id}" aria-label="取消常用方法">取消</button>`:''}<button class="common-preset-collapse" data-common-preset-collapse="${p.id}" aria-label="收起常用方案选项">×</button></div>`;
}

function practices() {
  const matching = profiles.filter(profile =>
    (!selectedActivities.size || profile.activities.some(tag=>selectedActivities.has(tag))) &&
    (!selectedFocus.size || profile.focus.some(tag=>selectedFocus.has(tag))));
  const matchingIds=new Set(matching.map(profile=>profile.id));
  const chips=(name:string,values:string[],selected:Set<string>)=>`<div class="filter-group"><h3>${name}</h3><div class="method-filter-options">${values.map(tag=>`<button data-filter-kind="${name}" data-filter-value="${tag}" aria-pressed="${selected.has(tag)}">${tag}</button>`).join('')}</div></div>`;
  const activeChips = ([['活动',selectedActivities],['主题',selectedFocus]] as const)
    .flatMap(([kind, values]) => [...values].map(tag => `<button data-filter-kind="${kind}" data-filter-value="${esc(tag)}" aria-label="移除${kind}筛选：${esc(tag)}">${esc(tag)} ×</button>`)).join('');
  const recommendedIds=new Set(['keller-daily-prayer','luther-fourfold','lords-prayer-expansion']);
  const methodCard=(p:Profile)=>`<article class="method-card"><button class="method-card-main" data-method-open="${p.id}">
      <span class="method-card-title"><span class="method-card-name">${esc(p.title)}${personalDevotionalSettings.commonMethodId===p.id?'<small class="common-method-badge">常用</small>':''}</span><span class="method-card-title-trailing">${recommendedIds.has(p.id)?'<small class="beginner-badge">入门推荐</small>':''}<span class="method-card-arrow" aria-hidden="true">→</span></span></span>
      <span class="method-card-description">${esc(p.shortDescription)}</span>
    </button><div class="method-card-footer"><span class="method-scripture-fit">${esc(scriptureHint(p))}</span>${commonPresetControl(p)}</div></article>`;
  const groups=methodCategories.map(section=>{
    const sectionProfiles=section.ids.map(id=>profiles.find(profile=>profile.id===id)).filter((profile):profile is Profile=>!!profile&&matchingIds.has(profile.id));
    return sectionProfiles.length?`<section class="method-category"><h2>${section.title}</h2><p>${section.description}</p><div class="method-catalog">${sectionProfiles.map(methodCard).join('')}</div></section>`:'';
  }).join('');
  const freeProfile=profiles.find(profile=>profile.id===freeDevotionId);
  const freeEntry=freeProfile&&matchingIds.has(freeProfile.id)?`<section class="free-method-entry"><div class="method-catalog">${methodCard(freeProfile)}</div></section>`:'';
  return header('方法库', '灵修方法','学习历代信徒亲近神的操练方法。') + `
    <img class="editorial-banner" src="./images/path.jpg" alt="">
    <div class="catalog-controls"><button class="outline-button" data-action="toggle-filters" aria-expanded="${filtersOpen}">高级筛选</button>${activeChips && !filtersOpen ? `<div class="method-filter-options" aria-label="已选筛选">${activeChips}</div>` : ''}</div>
    ${filtersOpen?`<div class="filter-drawer">${chips('活动',[...new Set(profiles.flatMap(p=>p.activities))].filter(tag=>tag!=='安静默观'),selectedActivities)}${chips('主题',[...new Set(profiles.flatMap(p=>p.focus))],selectedFocus)}<button class="text-button" data-action="reset-filters">重置筛选</button></div>`:''}
    ${filtersOpen?'<p class="filter-count" aria-live="polite">'+matching.length+' 种方法</p>':''}
    ${groups}${freeEntry}${matching.length? '':'<p class="filter-count">没有符合条件的方法。</p>'}`;
}

function stepExtras(step: Step) {
  return `${step.optional ? `<p class="step-extra">${esc(step.optional)}</p>` : ''}
    ${step.choices?.length ? `<ul class="step-choices">
      ${step.choices.map(choice => `<li><strong>${esc(choice.title)}</strong> ${esc(choice.prompt)}</li>`).join('')}
    </ul>` : ''}`;
}

function methodDetail() {
  const p = profiles.find(item => view === `method-${item.id}`);
  if (!p) return practices();
  const guides = p.presets ?? [{ id: '', title: '', steps: p.steps }];
  const startButton = (preset?: Preset) => `<button class="dark-button" data-profile="${p.id}"
    ${preset ? `data-preset="${preset.id}"` : ''}>${preset ? `开始${preset.title.split(' · ')[0]}` : '开始操练'} →</button>`;
  const outlineStyle = p.outline ?? p.layout;

  return `<div class="method-detail-top"><button class="back-link" data-action="back-to-methods">← 方法库</button></div>
    ${header('灵修方法', p.title)}
    <article class="method-detail">
      <p class="method-detail-description">${esc(p.shortDescription)}</p>
      <div class="method-card-tags detail-tags" aria-label="方法标签">${[...p.activities.filter(tag=>tag!=='安静默观'),...p.focus,...(profileCategoryTitle(p.id)?[profileCategoryTitle(p.id)!]:[])].map(tag => `<span>${esc(tag)}</span>`).join('')}<span class="scripture-guidance-tag">${esc(scriptureHint(p))}</span></div>
      <section class="method-how"><h2>如何使用</h2><p>${p.scripture==='required'?(p.defaultScripture?`已自动预填${p.defaultScripture}，可按需要调整。`:'此方法以经文为基础，请先选择经文。'):p.scriptureGuidance==='recommended'?'建议结合经文操练，也可以不选经文开始。':'经文可选，也可以直接根据个人处境操练。'}${p.layout==='ordered'?'大纲按顺序排列，可按需要停留或跳过。':'各主题可以自由选用，无须依次完成。'}记录也是可选的。</p>${p.usage?`<p>${esc(p.usage)}</p>`:''}</section>
      ${p.presets?.length?`<section class="method-common-setting"><div><b>常用方法</b><small>${personalDevotionalSettings.commonMethodId===p.id?`首页快捷开始方案：${esc(p.presets.find(item=>item.id===personalDevotionalSettings.commonPresetId)?.title??'')}`:'设为常用后，选择一个首页快捷开始方案。'}</small></div>${commonPresetControl(p)}</section>`:''}
      <section class="method-detail-guide">
        <h2>方法大纲</h2>
        ${outlineStyle === 'cycle' ? '<p class="outline-cycle">读经 ⇄ 默想 ⇄ 祷告</p>' : ''}
        ${p.steps.length || p.presets ? guides.map(guide => `<section class="guide">
          ${p.presets ? `<div class="preset-heading"><h3>${guide.title}</h3><div class="preset-actions">${startButton(guide)}</div></div>` : ''}
          ${methodOutline(guide.steps, outlineStyle === 'ordered', p.presets ? 'h4' : 'h3')}
        </section>`).join('') : methodOutline([
          {id: 'choose', title: '选择起点', prompt: '可选择经文，或从已有的默想和祷告主题开始。'},
          {id: 'reflect', title: '自由停留与记录', prompt: '自由祷告、留白或写下笔记，随时保存草稿或结束本次灵修。'}
        ], false, 'h3')}
      </section>
      ${p.fullExamples?.length ? `<section class="full-examples"><h2>完整示例</h2>
        <p class="full-examples-intro">按方法模板填好的示例，看看这个方法用起来是什么样子。示例只展示一种可能，不是标准答案。</p>
        ${p.fullExamples.map(ex => `<button class="example-card" data-example-open="${p.id}:${ex.id}">
          <span class="example-card-main"><span class="example-card-title">${esc(ex.title)}</span><span class="example-card-source">${esc(ex.sourceTag)}</span></span>
          <span class="example-card-go" aria-hidden="true">→</span>
        </button>`).join('')}
      </section>` : ''}
      ${p.examples?.length ? `<section class="profile-examples"><h2>参考经文与用法</h2>
        <ul>${p.examples.map(example => `<li>${esc(example)}</li>`).join('')}</ul></section>` : ''}
      <section class="method-background"><h2>方法背景</h2><p>${esc(p.background)}</p>${p.sources.length?`<div class="method-sources">${resourceButtons(p)}</div>`:''}</section>
      <div class="method-actions">${p.presets ? '' : startButton()}${p.presets?'':commonMethodButton(p)}${favoriteButton(p)}</div>
    </article>`;
}

function methodOutline(steps: Step[], ordered: boolean, heading: 'h3' | 'h4') {
  const tag = ordered ? 'ol' : 'ul';
  return `<${tag} class="method-outline ${ordered ? 'method-outline-ordered' : ''}" role="list">
    ${steps.map((step, index) => `<li class="outline-step">
      <span class="outline-marker" aria-hidden="true">${ordered ? index + 1 : ''}</span>
      <div class="outline-step-content">
        <${heading}>${esc(step.title)}</${heading}>
        <p>${esc(step.prompt)}</p>${stepExtras(step)}
      </div>
    </li>`).join('')}
  </${tag}>`;
}

function openResource(chapter: string, anchor?: string) {
  const number = Number(chapter);
  if (!chapters.some(item => item.number === number)) return;
  const returnTo = anchor && view.startsWith('method-') ? {view, anchor, scroll: window.scrollY} : null;
  navigate(`chapter-${number}`, returnTo);
  if (anchor) requestAnimationFrame(() => {
    if (view === `chapter-${number}`) document.getElementById(anchor)?.scrollIntoView({block: 'start'});
  });
  if (lastChapter !== number) {
    lastChapter = number;
    void saveLastChapter(number).catch(() => {});
  }
}

async function saveLastChapter(number: number) {
  const db = await dbPromise;
  const tx = db.transaction('settings', 'readwrite');
  tx.objectStore('settings').put({id: 'lastChapter', number});
  await transactionComplete(tx);
}

function journalPage() {
  const heading = `${header('个人记录', journalPanel === 'notes' ? '灵修笔记' : '祷告清单')}
    ${journalPanel === 'notes' ? '<img class="editorial-banner" src="./images/notebook.jpg" alt="">' : ''}
    <nav class="journal-sections" aria-label="个人资料">
      <button data-journal-panel="notes" aria-pressed="${journalPanel === 'notes'}">灵修笔记</button>
      <button data-journal-panel="prayers" aria-pressed="${journalPanel === 'prayers'}">祷告清单</button>
    </nav>`;
  if (journalPanel === 'prayers') return heading + dailyPrayers(prayers, activePrayerDay());
  const labels = new Map(profiles.map(p => [p.id, p.title]));
  for (const s of journal) if (!labels.has(s.profileId)) labels.set(s.profileId, s.profileTitle);
  const matching = journal.filter(s =>
    (!journalFilters.profile || s.profileId === journalFilters.profile) &&
    (!journalFilters.date || localDate(s.createdAt) === journalFilters.date)
  );
  const days = new Map<string, Session[]>();
  for (const s of matching) {
    const day = localDate(s.createdAt);
    const entries = days.get(day) ?? [];
    entries.push(s);
    days.set(day, entries);
  }
  const savedCount = journal.filter(s => s.status === 'saved').length;
  const activePrayerCount = prayers.filter(p => !p.archived).length;
  const backupItemCount = savedCount + activePrayerCount;
  return `${heading}
    ${backupItemCount >= 7 && !lastBackupAt && !backupReminderDismissed ? `<div class="backup-nudge" role="status"><p>${accountId ? '云端同步不代替独立备份。' : '你的记录只保存在这台设备上。'}已有 ${savedCount} 段已保存的操练和 ${activePrayerCount} 项祷告事项还没有导出过备份。</p><div><button class="dark-button" data-action="backup">导出备份</button><button class="text-button" data-action="dismiss-backup-reminder">不再提醒</button></div></div>` : ''}
    <div class="filter-bar journal-filters" aria-label="筛选灵修笔记">
      <label class="journal-filter-method">操练方法<select data-filter="journalProfile">${selectOptions(
        [...labels].map(([value, label]) => ({value, label})), journalFilters.profile, '全部'
      )}</select></label>
      <label class="journal-filter-date">日期<input type="date" data-filter="journalDate" value="${esc(journalFilters.date)}"></label>
      ${journalFilters.date || journalFilters.profile ? '<button class="outline-button" data-action="clear-journal-filters">清除筛选</button>' : ''}
    </div>
    <p class="journal-tools" aria-live="polite">${matching.length} 段操练</p>
    ${days.size ? [...days].sort(([a], [b]) => b.localeCompare(a)).map(([day, entries]) => `
      <section class="journal-day"><h2><time datetime="${day}">${new Date(`${day}T12:00:00`).toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})}</time></h2>
        <div class="journal-list">${entries.map(s => `
          <article class="journal-item">
            <div class="journal-date"><time datetime="${esc(s.createdAt)}">${new Date(s.createdAt).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}</time></div>
            <button class="journal-content" data-open="${esc(s.id)}">
              <b>${esc(s.profileTitle)}${s.presetTitle ? ` · ${esc(s.presetTitle)}` : ''}</b>
              <span>${esc(s.scripture || '未选经文')} · ${s.status === 'draft' ? '未完成' : '已完成'}${s.devotionalOrigin?` · ${esc(s.devotionalOrigin.sourceTitle)} ${esc(s.devotionalOrigin.entryDate)}`:''}</span>
              ${sessionPreview(s)?`<span class="journal-preview">${esc(sessionPreview(s))}</span>`:''}
            </button>
            <div class="journal-delete-wrap"><button class="journal-delete" data-delete="${esc(s.id)}" aria-label="删除这段笔记" title="删除笔记">×</button></div>
          </article>`).join('')}</div>
      </section>`).join('') : `<div class="empty-journal">
        <h2>${journal.length ? '没有符合条件的记录' : '还没有操练记录'}</h2>
        <button class="dark-button" data-action="choose">选择灵修方法 →</button>
      </div>`}`;
}
function isPassagePoint(value:unknown):value is PassagePoint {if(!value||typeof value!=='object')return false;const p=value as Partial<PassagePoint>;return Number.isInteger(p.book)&&Number.isInteger(p.chapter)&&Number.isInteger(p.verse);}
function isPassageRange(value:unknown):value is PassageRange {if(!value||typeof value!=='object'||Array.isArray(value))return false;const r=value as PassageRange;return (r.start===undefined||isPassagePoint(r.start))&&(r.end===undefined||isPassagePoint(r.end));}
function pointIsValid(p:PassagePoint|undefined){if(!p)return false;const verses=bibleBooks[p.book]?.chapters[p.chapter-1];return !!verses&&p.verse>=1&&p.verse<=verses.length;}
function rangeIsValid(r:PassageRange|undefined):r is {start:PassagePoint;end:PassagePoint}{if(!r?.start||!r.end||!pointIsValid(r.start)||!pointIsValid(r.end))return false;return comparePoints(r.start,r.end)<=0;}
function comparePoints(a:PassagePoint,b:PassagePoint){return a.book-b.book||a.chapter-b.chapter||a.verse-b.verse;}
function parseReference(reference:string):PassageRange|undefined{
  const cleaned=reference.trim().replace(/（尤其第\s*\d+\s*节）$/,'');
  const chapterMatch=cleaned.match(/^(.+?)\s+(\d+)(?:\s*[–—-]\s*(\d+))?$/);
  if(chapterMatch){const bi=bibleBooks.findIndex(item=>item.name===chapterMatch[1]);if(bi<0)return;const first=Number(chapterMatch[2]),last=Number(chapterMatch[3]||chapterMatch[2]),chapters=bibleBooks[bi].chapters;if(first<1||last<first||last>chapters.length)return;return {start:{book:bi,chapter:first,verse:1},end:{book:bi,chapter:last,verse:chapters[last-1].length}};}
  const match=cleaned.match(/^(.+?)\s+(\d+):(\d+)(?:\s*[–—-]\s*(.+))?$/);if(!match)return;
  const book=bibleBooks.findIndex(item=>item.name===match[1]);if(book<0)return;
  const start={book,chapter:Number(match[2]),verse:Number(match[3])};let end={...start};const tail=match[4];
  if(tail){let m=tail.match(/^(\d+)$/);if(m)end.verse=Number(m[1]);else if((m=tail.match(/^(\d+):(\d+)$/))){end.chapter=Number(m[1]);end.verse=Number(m[2]);}else if((m=tail.match(/^(.+?)\s+(\d+):(\d+)$/))){const endBook=bibleBooks.findIndex(item=>item.name===m![1]);if(endBook<0)return;end={book:endBook,chapter:Number(m[2]),verse:Number(m[3])};}else return;}
  return {start,end};
}
function formatReference(range:PassageRange|undefined){if(!range?.start||!range.end)return '';const a=range.start,b=range.end;const start=`${bibleBooks[a.book]?.name||''} ${a.chapter}:${a.verse}`;if(comparePoints(a,b)===0)return start;if(a.book===b.book&&a.chapter===b.chapter)return `${start}–${b.verse}`;if(a.book===b.book)return `${start}–${b.chapter}:${b.verse}`;return `${start}–${bibleBooks[b.book]?.name||''} ${b.chapter}:${b.verse}`;}
function versesInRange(range:PassageRange|undefined){if(!rangeIsValid(range))return [];const out:{verse:number;text:string}[]=[];for(let bi=range.start.book;bi<=range.end.book;bi++){const book=bibleBooks[bi];const firstChapter=bi===range.start.book?range.start.chapter:1;const lastChapter=bi===range.end.book?range.end.chapter:book.chapters.length;for(let ci=firstChapter;ci<=lastChapter;ci++){const verses=book.chapters[ci-1];const firstVerse=bi===range.start.book&&ci===range.start.chapter?range.start.verse:1;const lastVerse=bi===range.end.book&&ci===range.end.chapter?range.end.verse:verses.length;for(let vi=firstVerse;vi<=lastVerse;vi++)out.push({verse:vi,text:verses[vi-1]});}}return out;}
function passagePointsInRange(range:MemoryRange){const out:{point:PassagePoint;text:string}[]=[];for(let book=range.start.book;book<=range.end.book;book++){const firstChapter=book===range.start.book?range.start.chapter:1,lastChapter=book===range.end.book?range.end.chapter:bibleBooks[book].chapters.length;for(let chapter=firstChapter;chapter<=lastChapter;chapter++){const verses=bibleBooks[book].chapters[chapter-1],first=book===range.start.book&&chapter===range.start.chapter?range.start.verse:1,last=book===range.end.book&&chapter===range.end.chapter?range.end.verse:verses.length;for(let verse=first;verse<=last;verse++)out.push({point:{book,chapter,verse},text:verses[verse-1]});}}return out;}
function passageText(range: PassageRange|undefined) {
  return versesInRange(range).map(v => `${v.verse} ${v.text}`).join('\n');
}
function quoteMarkup(range: PassageRange|undefined, savedText: string) {
  if (!savedText) return '';
  if (!range || savedText !== passageText(range)) return esc(savedText).replace(/\n/g, '<br>');
  return versesInRange(range).map(v => `<span class="verse-line"><sup>${v.verse}</sup>${esc(v.text)}</span>`).join(' ');
}
function dailyPassageMarkup(entry: DailyDevotionalEntry|undefined) {
  if (!entry) return '';
  return entry.scriptureRefs.map(reference => {
    const range=parseReference(reference);
    if (!rangeIsValid(range)) return '';
    return `<article class="daily-scripture-passage"><h3>${esc(reference)}</h3><blockquote class="scripture-quote">${quoteMarkup(range,passageText(range))}</blockquote><button class="text-button" data-memory-daily="${esc(reference)}">＋ 加入背诵清单</button></article>`;
  }).join('');
}
function selectOptions(options:{value:string;label:string}[],selected:string,placeholder:string,disabled=false){return `<option value="">${placeholder}</option>${options.map(o=>`<option value="${esc(o.value)}" ${o.value===selected?'selected':''}>${esc(o.label)}</option>`).join('')}`;}
function rangePointFields(side:'start'|'end',label:string,point:PassagePoint|undefined){const book=point?bibleBooks[point.book]:undefined;const chapter=point?book?.chapters[point.chapter-1]:undefined;return `<fieldset class="range-point"><legend>${label}</legend><label>${label}书卷<select data-range="${side}-book" aria-label="${label}书卷">${selectOptions(bibleBooks.map((b,i)=>({value:String(i),label:b.name})).filter(b=>!chosenProfile?.psalmsOnly||b.label==='诗篇'),point?String(point.book):'','选择书卷')}</select></label><label>章<select data-range="${side}-chapter" aria-label="${label}章" ${book?'':'disabled'}>${selectOptions(book?.chapters.map((_,i)=>({value:String(i+1),label:String(i+1)}))||[],point?String(point.chapter):'','章',!book)}</select></label><label>节<select data-range="${side}-verse" aria-label="${label}节" ${chapter?'':'disabled'}>${selectOptions(chapter?.map((_,i)=>({value:String(i+1),label:String(i+1)}))||[],point?String(point.verse):'','节',!chapter)}</select></label></fieldset>`;}
function scripturePreparationPage() {
  const range=scripturePreparation.range,valid=rangeIsValid(range),methods=valid?methodsForScriptureRange(range):[];
  const saved=methods.find(item=>methodOptionKey(item)===scripturePreparation.methodKey);
  const selected=saved??methods.find(item=>methodOptionKey(item)===preferredMethodKey(methods));
  const selectedKey=selected?methodOptionKey(selected):'';
  const reference=valid?formatReference(range):'';
  return `<div class="method-detail-top"><button class="back-link" data-view="home">← 今日</button></div>${header('灵修准备','从经文开始','先选择经文，再选择兼容的操练方法。')}
    <section class="scripture-preparation-page">
      <section class="scripture-preparation-passage"><div class="section-label">选择经文范围</div><p class="translation-credit">从本地和合本选择书卷、章节和经节。</p>
        <div class="passage-range-picker">${rangePointFields('start','起始',range?.start)}${rangePointFields('end','结束',range?.end)}</div>
        ${bibleLoadError?`<p class="passage-error">${esc(bibleLoadError)}</p>`:''}
        ${valid?`<details class="scripture-preparation-preview" data-scripture-preview ${scripturePreparation.previewOpen?'open':''}><summary>${esc(reference)} · 经文正文</summary><figure class="passage-preview"><figcaption><b>${esc(reference)}</b><span>和合本（简体）</span></figcaption><blockquote class="scripture-quote">${quoteMarkup(range,passageText(range))}</blockquote></figure></details>`:''}
      </section>
      <section class="scripture-preparation-method">
        <select data-scripture-method aria-label="选择灵修方法" ${valid&&methods.length?'':'disabled'}>${methodOptionsMarkup(methods,selectedKey,valid?'选择灵修方法':'请先选择完整经文')}</select>
        ${!valid?'<p class="scripture-preparation-hint">请先完成经文范围选择。</p>':!methods.length?'<p class="scripture-preparation-hint">当前经文没有符合适配规则的方法。</p>':selected?`<p class="scripture-preparation-description">${esc(selected.profile.shortDescription)}${selected.preset?`<small>所选方案 · ${esc(selected.preset.title)}</small>`:''}</p>`:''}
        <button class="dark-button scripture-preparation-start" data-action="start-scripture-practice" ${selected?'':'disabled'}>开始操练 →</button>
      </section>
    </section>`;
}
function scriptureForm() {
  if (!current || !chosenProfile) return '';
  const s = current;
  const p = chosenProfile;
  const ref = s.scripture;
  const quote = quoteMarkup(s.passageRange, s.passageText);
  const translation = s.manualScripture ? '自行输入' : '和合本（简体）';
  const sourceEntry=s.devotionalOrigin?sourceEntryForDate(s.devotionalOrigin.sourceId,s.devotionalOrigin.entryDate,s.devotionalOrigin.slot):undefined;
  const dailyQuote=sourceEntry?dailyPassageMarkup(sourceEntry):'';
  if (focused) return (dailyQuote||quote) ? `<section class="focus-scripture">
    <div class="eyebrow">${esc(ref)} · ${translation}</div>${dailyQuote||`<blockquote class="scripture-quote">${quote}</blockquote>`}
  </section>` : '';
  const scriptureFirstSession=sessionReturn==='scripture-practice';
  if(scriptureFirstSession&&!scripturePanelExpanded)return `<section class="scripture-step scripture-step-compact">
    <div class="section-label">本次经文</div>
    ${quote?`<figure class="passage-preview"><figcaption><b>${esc(ref)}</b><span>${translation}</span></figcaption><blockquote class="scripture-quote">${quote}</blockquote></figure>`:`<p class="translation-credit">${esc(ref||'尚未选择经文')}</p>`}
    ${s.passageRange&&rangeIsValid(s.passageRange)?`<button class="text-button" data-action="memory-add-from-session">＋ 加入背诵清单</button>`:''}
    <button class="text-button scripture-change-link" data-action="expand-scripture" aria-expanded="false">更换经文</button>
  </section>`;
  const sourcePolicy=dailySourcePolicy(p,s.presetId);
  const sourceDay=s.devotionalOrigin?.entryDate??localCalendarDate(new Date(s.createdAt));
  const psalmsOnly=p.psalmsOnly||(p.id==='keller-daily-prayer'&&s.presetId==='evening');
  const dailyCandidates=dailySources.flatMap(source=>(source.slots?.length?source.slots:[undefined]).flatMap(slot=>{
    const entry=sourceEntryForDate(source.id,sourceDay,slot?.id);
    if (!entry) return [];
    const refs=entry.scriptureRefs.map(reference=>({reference,range:parseReference(reference)}));
    return [{source,slot,entry,refs}];
  }));
  const parseableDailyEntries=dailyCandidates.filter(item=>item.refs.length>0&&item.refs.every(item=>rangeIsValid(item.range)));
  const usableDailyEntries=parseableDailyEntries.filter(item=>item.refs.every(({range})=>dailyReferenceAllowed(sourcePolicy,true,psalmsOnly,bibleBooks[range!.start!.book]?.name==='诗篇')))
    .sort((a,b)=>Number(b.source.id===personalDevotionalSettings.defaultResourceId&&(b.slot?.id??'')===(personalDevotionalSettings.defaultSlot??''))-Number(a.source.id===personalDevotionalSettings.defaultResourceId&&(a.slot?.id??'')===(personalDevotionalSettings.defaultSlot??'')));
  const dailyOriginKey=s.devotionalOrigin?`${s.devotionalOrigin.sourceId}:${s.devotionalOrigin.slot??'-'}`:'';
  return `<section class="scripture-step">
    ${scriptureFirstSession?'<button class="text-button scripture-change-link" data-action="collapse-scripture" aria-expanded="true">收起经文选择</button>':''}
    <div class="section-label">${s.devotionalOrigin ? '每日灵修经文' : p.scripture === 'required' ? '选择经文范围' : '经文（可选）'}</div>
    ${sourcePolicy!=='disabled'?`<fieldset class="scripture-origin"><legend>经文来源</legend><label><input type="radio" name="scripture-origin" value="custom" ${s.devotionalOrigin||s.scriptureOriginChoice==='none'||p.scripture==='optional'&&!s.scripture&&s.scriptureOriginChoice!=='custom'?'':'checked'}> 自定义经文</label>${p.scripture==='optional'?`<label><input type="radio" name="scripture-origin" value="none" ${!s.devotionalOrigin&&!s.scripture&&s.scriptureOriginChoice!=='custom'?'checked':''}> 不使用经文</label>`:''}${usableDailyEntries.map(item=>{const selectionKey=`${item.source.id}:${item.slot?.id??'-'}`,isDefault=item.source.id===personalDevotionalSettings.defaultResourceId&&(item.slot?.id??'')===(personalDevotionalSettings.defaultSlot??'');return `<label><input type="radio" name="scripture-origin" value="daily:${item.source.id}:${item.slot?.id??'-'}" ${dailyOriginKey===selectionKey?'checked':''}> ${esc(item.source.title)}${item.slot?` · ${esc(item.slot.sessionLabel)}`:''} · ${esc(sourceDay)} · ${esc(dailyEntryReferenceLabel(item.entry))}${isDefault?' · 默认资源':''}</label>`;}).join('')}${usableDailyEntries.length?'':`<small>${!dailyCandidates.length?'当天没有每日灵修索引条目':!parseableDailyEntries.length?'当天引用无法由本地经文数据解析':psalmsOnly&&parseableDailyEntries.length?'当天引用不符合此方案的诗篇限制':'当天暂无可用引用'}；你仍可手动选择经文。</small>`}</fieldset>`:''}
    ${p.allowManualScripture || s.manualScripture ? `<button class="outline-button scripture-mode" data-action="scripture-mode">
      ${s.manualScripture ? '改选本地经文' : '自行输入经文'}</button>` : ''}
    ${s.manualScripture ? `<div class="manual-scripture">
      <label>经文出处（可选）<input class="text-input" id="manual-reference" value="${esc(ref)}"></label>
      <label>经文原文<textarea class="text-area" id="manual-passage">${esc(s.passageText)}</textarea></label>
    </div>` : s.devotionalOrigin ? `<div class="selected-daily-scripture"><p class="translation-credit">按所选灵修资料显示当日经文，正文采用和合本简体字。</p>${dailyQuote}<button class="text-button scripture-mode" data-action="clear-scripture">清除所选经文</button></div>` : p.scripture==='optional'&&!s.scripture&&s.scriptureOriginChoice!=='custom' ? '<p class="translation-credit">本次操练不使用经文。</p>' : `
      <p class="translation-credit">${p.psalmsOnly ? '请选择诗篇或其中数节。' : '选择起止书卷、章和节。'}经文按和合本简体字在本地显示。</p>
      <div class="passage-range-picker">${rangePointFields('start','起始',s.passageRange?.start)}
        ${rangePointFields('end','结束',s.passageRange?.end)}</div>
      ${ref || s.passageRange ? '<button class="text-button scripture-mode" data-action="clear-scripture">清除所选经文</button>' : ''}
      ${bibleLoadError ? `<p class="passage-error">${esc(bibleLoadError)}</p>` : ''}
      ${s.passageRange?.start && s.passageRange.end && !rangeIsValid(s.passageRange) && !s.passageText
        ? '<p class="passage-error">请选择有效范围，结束位置应在起始位置或之后。</p>' : ''}
      ${quote ? `<figure class="passage-preview"><figcaption><b>${esc(ref)}</b><span>${translation}</span></figcaption>
        <blockquote class="scripture-quote">${quote}</blockquote></figure>` : ''}
      ${s.passageRange&&rangeIsValid(s.passageRange)?`<button class="text-button" data-action="memory-add-from-session">＋ 加入背诵清单</button>`:''}
    `}
  </section>`;
}

function sessionPage() {
  if (!chosenProfile || !current) return practices();
  const p = chosenProfile;
  const s = current;
  const notes = s.notes;
  return `<div class="session-top">
    <button class="back-link" data-action="back">← 返回</button>
    <div class="session-top-actions">
      <button class="focus-toggle" data-action="focus">${focused ? '退出专注' : '专注祷告'}</button>
      <span class="save-status" role="status">${storageError ? esc(storageError) : (sessionDirty ? '正在保存…' : accountId ? '已在此设备保存，联网后同步' : '已在此设备自动保存')}</span>
    </div>
  </div>
  ${s.devotionalOrigin?`<p class="session-origin">来源：${esc(s.devotionalOrigin.sourceTitle)} · ${esc(s.devotionalOrigin.entryDate)}</p>`:''}
  <div class="session-heading">
    ${focused ? `<button class="scene-toggle" data-action="scene" aria-pressed="${showLake}">${showLake ? '隐藏' : '显示'}湖景</button>${showLake ? '<img class="editorial-banner" src="./images/lake.jpg" alt="">' : ''}` : ''}
    <h1 class="session-method-name">${esc(s.profileTitle)}</h1>
    ${s.presetTitle ? `<div class="session-method-subtitle">${esc(s.presetTitle)}</div>` : ''}
    <input class="title-input" id="session-title" aria-label="操练标题" value="${esc(s.title)}" placeholder="给这段灵修一个标题"/>
    <p>${esc(s.profileDescription ?? p.description)}</p>
    ${s.profileUsage ? `<p>${esc(s.profileUsage)}</p>` : ''}
  </div>
  ${scriptureForm()}
  ${p.layout === 'free' ? `<section class="free-notes">
    <div class="section-label">自由笔记</div>
    <textarea class="text-area free-area" data-note="free" aria-label="自由笔记">${esc(notes.free || '')}</textarea>
  </section>` : `<section class="guided">
    <div class="section-label">${p.guideLabel || '操练引导'} <span>笔记可选</span></div>
    ${p.steps.length >= 6 ? `<nav class="step-jump" aria-label="步骤导航">${p.steps.map((step, i) => `<a href="#step-${esc(step.id)}">${i + 1}. ${esc(step.title)}</a>`).join('')}</nav>` : ''}
    ${p.steps.map(step => `<article class="prompt-block" id="step-${esc(step.id)}">
      <div class="prompt-main">
        <h3>${esc(step.title)}${step.en ? ` <small>${esc(step.en)}</small>` : ''}</h3>
        <p>${esc(step.prompt)}</p>
        ${stepExtras(step)}
        <textarea class="text-area note-area" data-note="${esc(step.id)}" aria-label="${esc(step.title)}笔记" placeholder="可以回应，也可以留白…">${esc(notes[step.id] || '')}</textarea>
      </div>
    </article>`).join('')}
  </section>`}
  <section class="prayer-notes"><div class="section-label">更多灵修笔记 <span>可选</span></div>
    <textarea class="text-area free-area" data-note="reflection" aria-label="更多灵修笔记">${esc(notes.reflection || '')}</textarea>
  </section>
  <div class="session-footer">
    <button class="outline-button" data-action="save">保存</button>
    <button class="dark-button" data-action="finish" ${s.status === 'saved' ? 'disabled' : ''}>${s.status === 'saved' ? '已完成' : '完成'}</button>
  </div>`;
}

function chapterPage() {
  const chapter = chapters.find(ch => `chapter-${ch.number}` === view);
  if (!chapter) return library();
  return `<div class="method-detail-top"><button class="back-link" data-book-open="keller-prayer">← 《祷告》目录</button></div>
    ${header(`灵修资源 · 第${chapter.number}章`, esc(chapter.title), esc(chapter.subtitle))}
    ${methodReturn ? `<div class="chapter-return"><button class="outline-button" data-action="return-from-resource">← 返回原方法</button></div>` : ''}
    ${chapter.content}`;
}

function endedPage() {
  if (!endedSession) return journalPage();
  return `${header('灵修笔记', '本次操练已结束')}
    <section class="session-ended">
      <h2>${esc(endedSession.profileTitle)}</h2>
      ${endedSession.presetTitle ? `<p>${esc(endedSession.presetTitle)}</p>` : ''}
      <p>${accountId ? '记录已保存在此设备，联网后同步到云端。' : '记录已保存在此设备。'}</p>
      <div class="method-actions">
        <button class="dark-button" data-view="today-prayer">接着祷告 →</button>
        <button class="outline-button" data-open="${esc(endedSession.id)}">查看记录</button>
        <button class="text-button" data-view="home">返回今日</button>
      </div>
    </section>`;
}

function render() {
  const timedMemories=applyMemoryTimeouts(memoryItems,localDate(stamp()),stamp());
  const expired=timedMemories.filter((item,index)=>item!==memoryItems[index]);
  if(expired.length){memoryItems=timedMemories;void writeMemoryItems(expired);}
  const day = localDate(stamp());
  const content = view === 'home' ? home()
    : view === 'prayer-management' ? header('祷告事项', '全部祷告事项') + managePrayers(prayers, day)
    : view === 'today-prayer' ? header('每日操练', '祷告') + dailyPrayers(prayers, activePrayerDay())
    : view === 'settings' ? `${header('个人设置','设置')}<section class="settings-page"><h2>账号与资料</h2>${accountId ? `<p>已登录 ${esc(accountLabel)}。笔记和祷告事项保存在本机及云端；离线写入将在联网后同步。项目管理员可访问云端资料。${cloudError ? `<span role="alert">${esc(cloudError)}</span>` : ''}</p><button class="outline-button" data-action="copy-guest">导入此设备的访客资料</button> <button class="outline-button" data-action="logout">退出登录</button>` : `<p>当前以访客身份使用，资料只在此设备。登录后可在其他设备读取同一账号的资料；云端资料可由项目管理员访问。</p>${cloudError ? `<p role="alert">${esc(cloudError)}</p>` : ''}${cloudConfigured ? '<button class="dark-button" data-action="login">使用 Google 账号登录</button>' : '<p>云端登录尚未配置。</p>'}`}<h2>外观</h2><div class="settings-row"><span>夜间模式</span><button class="outline-button" data-action="toggle-theme" aria-pressed="${theme === 'dark'}">${theme === 'dark' ? '已开启' : '已关闭'}</button></div><div class="settings-row"><span>大字号</span><button class="outline-button" data-action="toggle-text-size" aria-pressed="${largeText}">${largeText ? '已开启' : '已关闭'}</button></div><h2>数据与备份</h2><p>${accountId ? '云端同步不代替备份，建议定期导出 JSON。' : '灵修笔记只保存在此设备，请定期导出备份。'}</p><button class="dark-button" data-action="backup">备份与恢复 →</button></section>`
    : view === 'library' ? library()
    : view.startsWith('daily-') ? dailySourceDetail()
    : view.startsWith('book-') ? bookDetail()
    : view === 'scripture-practice' ? scripturePreparationPage()
    : view === 'memory' ? memoryPage()
    : view === 'memory-pending' ? memoryPendingPage()
    : view === 'memory-plan' ? memoryPlanPage()
    : view === 'memory-archive' ? memoryArchivePage()
    : view === 'memory-monthly' ? memoryMonthlyPage()
    : view === 'memory-add' ? memoryAddPage()
    : view === 'memory-practice' ? memoryPracticePage()
    : view === 'memory-detail' ? memoryDetailPage()
    : view === 'today-drafts' ? todayDraftsPage()
    : view === 'practices' ? practices()
    : view.startsWith('method-') ? methodDetail()
    : view === 'journal' ? journalPage()
    : view === 'session' ? sessionPage()
    : view === 'ended' ? endedPage() : chapterPage();
  app.innerHTML = `<div class="app-shell">${nav()}
    <main class="main ${view === 'session' && focused ? 'focus-mode' : ''}">${content}</main>
    ${backupOpen ? backupModal() : ''}${openExample ? exampleModal() : ''}${memorySelection ? memorySelectionModal() : ''}
  </div>`;
  mobileNavRoot.innerHTML = navButtons();
  void syncWakeLock();
}

function navigate(destination: string, returnTo: MethodReturn|null = null) {
  if (destination === 'prayer-management') prayerReturn = view === 'today-prayer' ? view : 'journal';
  if (destination === 'journal') journalPanel = view === 'prayer-management' && prayerReturn === 'journal' ? 'prayers' : 'notes';
  if (destination === 'today-prayer' && view !== 'prayer-management') standalonePrayerDay = '';
  if (destination === 'scripture-practice') scripturePreparation={methodKey:'',previewOpen:true};
  view = destination;
  methodReturn = returnTo;
  current = null;
  chosenProfile = null;
  focused = false;
  render();
  window.scrollTo(0, 0);
}

type DailyStartContext={source:DailyDevotionalSource;entry:DailyDevotionalEntry;day:string;slot?:ReadingSlot};
function applyDailyEntryToSession(session:Session,context:DailyStartContext) {
  const ranges=context.entry.scriptureRefs.map(reference=>({reference,range:parseReference(reference)}));
  if(!ranges.length||ranges.some(item=>!rangeIsValid(item.range)))return false;
  session.passageRange=ranges[0].range;
  session.scripture=dailyEntryReferenceLabel(context.entry);
  session.passageText=ranges.map(({reference,range})=>reference+'\n'+passageText(range)).join('\n\n');
  session.devotionalOrigin={sourceId:context.source.id,sourceTitle:context.source.title+(context.slot?' · '+(context.source.slots?.find(item=>item.id===context.slot)?.sessionLabel??context.slot):''),entryDate:context.day,originalScriptureRef:context.entry.sourceReference??dailyEntryReferenceLabel(context.entry),...(context.slot?{slot:context.slot}:{})};
  delete session.scriptureOriginChoice;
  return true;
}
function applyPassageToSession(session:Session,range:PassageRange) {
  if(!rangeIsValid(range))return false;
  session.passageRange=structuredClone(range);
  session.scripture=formatReference(range);
  session.passageText=passageText(range);
  session.scriptureOriginChoice='custom';
  delete session.devotionalOrigin;
  return true;
}
async function start(profile: Profile, preset?: Preset, dailyContext?:DailyStartContext, scriptureRange?:PassageRange) {
  chosenProfile = preset ? {...profile, steps: preset.steps} : profile;
  focused = false;
  scripturePanelExpanded=false;
  sessionReturn = view;
  const range = parseReference(profile.defaultScripture || '');
  const now = stamp();
  current = {
    id: uid(), createdAt: now, updatedAt: now, title: '',
    profileId: profile.id, profileTitle: profile.title, profileVersion: profile.version,
    profileDescription: profile.description, profileUsage: profile.usage,
    showAllPrompts: !!profile.showAllPrompts, profileLayout: profile.layout,
    scriptureRequirement: profile.scripture, scripture: profile.defaultScripture || '',
    passageRange: range, passageText: passageText(range),
    notes: Object.create(null), status: 'draft', promptSnapshot: chosenProfile.steps.map(step => structuredClone(step)),
    ...(preset ? {presetId: preset.id, presetTitle: preset.title} : {})
  };
  if(dailyContext){
    if(!applyDailyEntryToSession(current,dailyContext))return;
  }else if(scriptureRange){
    if(!applyPassageToSession(current,scriptureRange))return;
  }else if(shouldAutoFillDefaultReading(profile)){
    const reading=defaultDailyReading(localDate(now));
    const compatible=reading&&dailyMethodsForEntry(reading.entry).some(item=>item.profile.id===profile.id&&(item.preset?.id??'')===(preset?.id??''));
    if(compatible&&reading&&!applyDailyEntryToSession(current,reading))return;
  }
  view = 'session';
  sessionDirty = true;
  await persist();
  render();
  window.scrollTo(0, 0);
}

async function startFromExample(profile: Profile, example: FullExample) {
  const range = parseReference(example.scriptureRef);
  const now = stamp();
  const preset = example.presetId ? profile.presets?.find(item => item.id === example.presetId) : undefined;
  const steps = preset ? preset.steps : profile.steps;
  chosenProfile = preset ? {...profile, steps: preset.steps} : profile;
  focused = false;
  sessionReturn = view;
  const notes = Object.create(null) as Record<string, string>;
  for (const note of example.notes) notes[note.stepId] = note.text;
  current = {
    id: uid(), createdAt: now, updatedAt: now, title: '',
    profileId: profile.id, profileTitle: profile.title, profileVersion: profile.version,
    profileDescription: profile.description, profileUsage: profile.usage,
    showAllPrompts: !!profile.showAllPrompts, profileLayout: profile.layout,
    scriptureRequirement: profile.scripture, scripture: example.scriptureRef,
    passageRange: range, passageText: passageText(range),
    notes, status: 'draft', promptSnapshot: steps.map(step => structuredClone(step)),
    ...(preset ? {presetId: preset.id, presetTitle: preset.title} : {})
  };
  view = 'session';
  sessionDirty = true;
  openExample = null;
  await persist();
  render();
  window.scrollTo(0, 0);
}

function openSession(id: string) {
  const s = journal.find(session => session.id === id);
  if (!s) return;
  const base = profiles.find(profile => profile.id === s.profileId);
  const legacy = !base || base.version !== s.profileVersion;
  sessionDirty = false;
  current = structuredClone(s);
  current.notes = Object.assign(Object.create(null), current.notes);
  if (!s.manualScripture && !s.passageRange) current.passageRange = parseReference(s.scripture);
  chosenProfile = {
    ...(base ?? profiles.find(p => p.id === 'free-devotion')!),
    id: s.profileId, title: s.profileTitle, version: s.profileVersion,
    description: s.profileDescription ?? (legacy ? '' : base.description),
    guideLabel: legacy ? undefined : base.guideLabel,
    layout: s.profileLayout, scripture: s.scriptureRequirement,
    showAllPrompts: ['luther-fourfold', 'lords-prayer-expansion'].includes(s.profileId) || !!s.showAllPrompts, steps: s.promptSnapshot
  };
  sessionReturn = view;
  view = 'session';
  focused = false;
  render();
  window.scrollTo(0, 0);
}
async function refreshJournal() {
  journal = (await allSessions()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

let syncSoon: () => void = () => {};
function startWriter(db: IDBDatabase, owner: string, generation: number) {
  let active = false, requested = false;
  const run = async () => {
    requested = true;
    if (active) return;
    active = true;
    try {
      while (requested && generation === accountSwitch) {
        requested = false;
        await flush(db, job => {
          if (!cloud || generation !== accountSwitch) throw new Error('账号已切换');
          return cloud.write(owner, job);
        });
      }
    } catch { if (generation === accountSwitch) showCloudError('云端写入未完成。资料仍在本机，重新联网或刷新后将重试。'); }
    finally { active = false; }
  };
  syncSoon = () => { void run(); };
  syncSoon();
}
window.addEventListener('online', () => syncSoon());
function showCloudError(message: string) {
  cloudError = message;
  if (view === 'settings') render();
}

async function readSetting<T>(id: string): Promise<T|undefined> {
  const db = await dbPromise;
  return new Promise((resolve, reject) => {
    const request = db.transaction('settings').objectStore('settings').get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readFavorites() {
  const value = await readSetting<{ids: string[]}>('favorites');
  return new Set(value?.ids ?? []);
}

async function saveSetting(id: string, value: Record<string, unknown>) {
  const db = await dbPromise;
  const tx = db.transaction('settings', 'readwrite');
  tx.objectStore('settings').put({id, ...value});
  await transactionComplete(tx);
}
async function savePersonalDevotionalSettings(settings:PersonalDevotionalSettings) {
  const generation=accountSwitch,next=normalizePersonalDevotionalSettings(settings),db=await dbPromise;
  const tx=editTransaction(db,'settings');
  tx.objectStore('settings').put({id:'personalDevotionalSettings',...next});
  enqueue(tx,{collection:'settings',id:'personalDevotionalSettings',data:next});
  await transactionComplete(tx);
  if(generation!==accountSwitch)return;
  personalDevotionalSettings=next;
  syncSoon();
  if(view!=='session')render();
}
async function setDefaultResource(sourceId:string,slot?:ReadingSlot,cancel=false) {
  const next={...personalDevotionalSettings};
  if(cancel){delete next.defaultResourceId;delete next.defaultSlot;}
  else{next.defaultResourceId=sourceId;delete next.defaultSlot;if(slot)next.defaultSlot=slot;}
  await savePersonalDevotionalSettings(next);
}
async function setCommonMethod(profileId:string,presetId?:string,cancel=false) {
  const next={...personalDevotionalSettings};
  if(cancel){delete next.commonMethodId;delete next.commonPresetId;}
  else{next.commonMethodId=profileId;delete next.commonPresetId;if(presetId)next.commonPresetId=presetId;}
  await savePersonalDevotionalSettings(next);
}

async function replaceSessions(items: Session[], uid: string) {
  if (accountId !== uid) return;
  const db = await dbPromise;
  const tx = editTransaction(db, 'sessions');
  const store = tx.objectStore('sessions');
  const [pending, localIds] = await Promise.all([result(tx.objectStore('outbox').getAllKeys()), result(store.getAllKeys())]);
  const protectedKeys = new Set(pending);
  const remoteIds = new Set(items.map(item => item.id));
  for (const id of localIds) if (!remoteIds.has(String(id)) && !protectedKeys.has(keyFor('sessions', String(id)))) store.delete(id);
  for (const item of items) if (!protectedKeys.has(keyFor('sessions', item.id))) store.put(item);
  await transactionComplete(tx);
  if (accountId !== uid) return;
  await refreshJournal();
  renderAfterSync(view, render);
}

async function replaceAccountSetting(id: string, value: Record<string, unknown>, uid: string) {
  if (accountId !== uid) return;
  const db = await dbPromise;
  if (accountId !== uid) return;
  const tx = editTransaction(db, 'settings');
  if (await result(tx.objectStore('outbox').getKey(keyFor('settings', id)))) return;
  tx.objectStore('settings').put({id, ...value});
  await transactionComplete(tx);
  if (accountId !== uid) return;
  if (id === 'prayers') prayers = (value.items ?? []) as Prayer[];
  if (id === 'favorites') favorites = new Set((value.ids ?? []) as string[]);
  if (id === 'dailyHomeShelf') dailyHomeShelf=validDailyShelfKeys(value.keys);
  if (id === 'personalDevotionalSettings') personalDevotionalSettings=normalizePersonalDevotionalSettings(value);
  if (id === 'memoryMonthlySelection'&&typeof value.month==='string'&&Array.isArray(value.ids))memoryMonthlySelection={month:value.month,ids:value.ids.filter((item):item is string=>typeof item==='string')};
  renderAfterSync(view, render);
}
async function replaceAccountMemories(collectionName:'memoryItems'|'memoryReviews',items:Array<MemoryItem|MemoryReview>,uid:string){
  if(accountId!==uid)return;const db=await dbPromise;if(accountId!==uid)return;const tx=editTransaction(db,collectionName);const store=tx.objectStore(collectionName),pending=await result(tx.objectStore('outbox').getAllKeys()),local=await result(store.getAllKeys()),protectedKeys=new Set(pending),remote=new Set(items.map(item=>item.id));for(const id of local)if(!remote.has(String(id))&&!protectedKeys.has(keyFor(collectionName,String(id))))store.delete(id);for(const item of items)if(!protectedKeys.has(keyFor(collectionName,item.id)))store.put(item);await transactionComplete(tx);if(accountId!==uid)return;if(collectionName==='memoryItems')memoryItems=items as MemoryItem[];else memoryReviews=items as MemoryReview[];renderAfterSync(view,render);
}

let accountSwitch = 0;
async function switchAccount(uid: string|null, label = '') {
  const generation = ++accountSwitch;
  syncSoon = () => {};
  if (current) await persist();
  if (generation !== accountSwitch) return;
  pendingImport = null;
  backupOpen = false;
  sessionDirty = false;
  stopCloud?.();
  stopCloud = null;
  accountId = uid;
  accountLabel = label;
  cloudError = '';
  dbPromise = openDatabase(uid ? `jing-shi-user-${uid}` : 'jing-shi-local');
  current = null;
  endedSession = null;
  journal = [];
  prayers = [];
  favorites = new Set();
  dailyHomeShelf=[];
  personalDevotionalSettings={};
  memoryMonthlySelection=null;
  lastChapter = undefined;
  lastBackupAt = '';
  backupReminderDismissed = false;
  view = 'home';
  await load();
  if (generation !== accountSwitch || !uid || !cloud) return;
  startWriter(await dbPromise, uid, generation);
  stopCloud = cloud.listen(uid, {
    sessions: items => {
      if (items.every(isValidSession)) void replaceSessions(items, uid);
      else cloudError = '云端笔记格式有误，未覆盖本机资料。';
    },
    prayers: items => {
      if (items.every(isPrayer)) void replaceAccountSetting('prayers', {items}, uid);
      else cloudError = '云端祷告事项格式有误，未覆盖本机资料。';
    },
    favorites: ids => {
      if (ids.every(id => typeof id === 'string')) void replaceAccountSetting('favorites', {ids}, uid);
    },
    dailyHomeShelf: keys => {
      if (Array.isArray(keys) && keys.every(key => typeof key === 'string')) void replaceAccountSetting('dailyHomeShelf', {keys}, uid);
    },
    personalDevotionalSettings: settings => {
      if (settings !== undefined && settings && typeof settings === 'object' && !Array.isArray(settings))
        void replaceAccountSetting('personalDevotionalSettings', settings as Record<string,unknown>, uid);
    },
    memoryItems: items => { if(items.every(isValidMemoryItem))void replaceAccountMemories('memoryItems',items as MemoryItem[],uid);else cloudError='云端背诵资料格式有误，未覆盖本机资料。'; },
    memoryReviews: items => { if(items.every(isValidMemoryReview))void replaceAccountMemories('memoryReviews',items as MemoryReview[],uid);else cloudError='云端复习记录格式有误，未覆盖本机资料。'; },
    memoryMonthlySelection: selection=>{if(selection&&typeof selection==='object'&&!Array.isArray(selection)){const value=selection as {month?:unknown;ids?:unknown};if(typeof value.month==='string'&&Array.isArray(value.ids)&&value.ids.every(id=>typeof id==='string'))void replaceAccountSetting('memoryMonthlySelection',value as Record<string,unknown>,uid);}else memoryMonthlySelection=null;},
  });
}

async function copyGuestData() {
  if (!accountId) return;
  const generation = accountSwitch;
  const guest = await openDatabase('jing-shi-local');
  const sessions = await new Promise<Session[]>((resolve, reject) => {
    const request = guest.transaction('sessions').objectStore('sessions').getAll();
    request.onsuccess = () => resolve(request.result as Session[]);
    request.onerror = () => reject(request.error);
  });
  const read = <T,>(id: string) => new Promise<T|undefined>((resolve, reject) => {
    const request = guest.transaction('settings').objectStore('settings').get(id);
    request.onsuccess = () => resolve(request.result as T|undefined);
    request.onerror = () => reject(request.error);
  });
  const guestPrayers = (await read<{items: Prayer[]}>('prayers'))?.items ?? [];
  const guestFavorites = (await read<{ids: string[]}>('favorites'))?.ids ?? [];
  const guestDailyHomeShelf = validDailyShelfKeys((await read<{keys:unknown}>('dailyHomeShelf'))?.keys);
  const guestPreferences=normalizePersonalDevotionalSettings(await read<{[key:string]:unknown}>('personalDevotionalSettings'));
  const guestMemoryItems=await result(guest.transaction('memoryItems').objectStore('memoryItems').getAll()) as MemoryItem[];
  const guestMemoryReviews=await result(guest.transaction('memoryReviews').objectStore('memoryReviews').getAll()) as MemoryReview[];
  const guestMonthlySelection=await read<{month:string;ids:string[]}>('memoryMonthlySelection');
  guest.close();
  if (generation !== accountSwitch) return;
  if (!sessions.length && !guestPrayers.length && !guestFavorites.length&&!guestDailyHomeShelf.length&&!guestMemoryItems.length&&!Object.keys(guestPreferences).length) {
    alert('此设备没有访客资料可导入。');
    return;
  }
  if (!confirm(`将此设备的 ${sessions.length} 段笔记、${guestPrayers.length} 个祷告事项、${guestMemoryItems.length} 段背诵经文与 ${guestMemoryReviews.length} 条复习记录、${guestFavorites.length} 项收藏、${guestDailyHomeShelf.length} 个旧首页灵修时段，以及默认灵修资源与常用方法复制到当前账号？访客原件会保留在此设备。`)) return;
  pendingImport = {sessions, prayers: guestPrayers, favorites: guestFavorites, dailyHomeShelf:guestDailyHomeShelf,personalDevotionalSettings:guestPreferences,memoryItems:guestMemoryItems,memoryReviews:guestMemoryReviews,memoryMonthlySelection:guestMonthlySelection};
  await importBackup();
}

function applyAppearance() {
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle('large-text', largeText);
}

async function syncWakeLock() {
  try {
    if (view === 'session' && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      if (!wakeLock) wakeLock = await navigator.wakeLock.request('screen');
    } else if (wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    wakeLock = null;
  }
}

function backupModal() {
  return `<div class="scrim"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <button class="modal-close" data-action="close-modal" aria-label="关闭">×</button>
    <h2 id="modal-title">备份与恢复</h2>
    <p>JSON 文件包含${accountId ? '当前账号在此设备上的' : '此设备上的访客'}灵修笔记、草稿（含所选经文）、祷告事项、经文背诵清单与复习记录、收藏的方法、默认灵修资源及常用方法。可在这台或另一台设备上选择该文件来恢复。</p>
    <p>导出文件未经加密，请妥善保管。Markdown 适合阅读和留存。</p>
    <div class="backup-actions">
      <button class="dark-button" data-action="export-json">导出 JSON 备份</button>
      <button class="outline-button" data-action="export-md">导出 Markdown 笔记</button>
    </div>
    <div class="backup-restore">
      <label class="import-label">从本机导入 JSON 备份<input type="file" id="import-file" accept="application/json,.json"/></label>
      <p>选取备份文件后会先显示预览，确认后写入当前设备的本地记录。</p>
    </div>
    ${pendingImport ? `<div class="import-preview"><b>导入预览</b>
      <span>文件含 ${pendingImport.sessions.length} 段记录、${pendingImport.prayers.length} 个祷告事项、${pendingImport.memoryItems?.length??0} 段背诵经文及 ${pendingImport.memoryReviews?.length??0} 条复习记录、${pendingImport.favorites.length} 项收藏。相同记录会跳过。</span>
      <button class="dark-button" data-action="confirm-import">确认导入</button>
    </div>` : ''}
    <div class="storage-note">${storagePersistence === 'granted' ? '浏览器已标记此站点数据为持久存储。' : storagePersistence === 'not-granted' ? '浏览器未授予持久存储；定期导出 JSON 备份可避免本机数据清理后无法恢复。' : '此浏览器未提供持久存储状态；定期导出 JSON 备份可避免本机数据清理后无法恢复。'}${storageError ? `<p role="alert">${esc(storageError)}</p>` : ''}</div>
    <button class="text-button danger" data-action="delete-all">${accountId ? '删除当前账号的全部笔记' : '删除此设备上的全部笔记'}</button>
  </section></div>`;
}

function exampleModal() {
  const opened = openExample;
  if (!opened) return '';
  const p = profiles.find(item => item.id === opened.profileId);
  const ex = p?.fullExamples?.find(item => item.id === opened.exampleId);
  if (!p || !ex) return '';
  const range = ex.scriptureRef ? parseReference(ex.scriptureRef) : undefined;
  const scripture = range ? passageText(range) : '';
  const steps = ex.notes.map((note, index) => {
    const step = p.steps.find(s => s.id === note.stepId)
      ?? p.presets?.flatMap(preset => preset.steps).find(s => s.id === note.stepId);
    const lines = note.text.split('\n').map(line => {
      const mark = line.indexOf('：');
      return mark > 0 ? `<p><b>${esc(line.slice(0, mark))}</b>${esc(line.slice(mark))}</p>` : `<p>${esc(line)}</p>`;
    }).join('');
    return `<li class="example-step"><span class="example-step-num" aria-hidden="true">${index + 1}</span><div class="example-step-main"><h3>${esc(step?.title ?? note.stepId)}</h3>${lines}</div></li>`;
  }).join('');
  return `<div class="scrim example-scrim"><section class="modal example-modal" role="dialog" aria-modal="true" aria-labelledby="example-title">
    <button class="modal-close" data-action="close-example" aria-label="关闭">×</button>
    <div class="example-body">
      <div class="eyebrow">完整示例 · 仅供参考</div>
      <h2 id="example-title">${esc(ex.title)}</h2>
      <p class="example-source"><span class="example-tag ${ex.sourceTag === '作者示范' ? 'tag-author' : 'tag-editorial'}">${esc(ex.sourceTag)}</span>${esc(ex.sourceNote)}</p>
      ${scripture ? `<blockquote class="example-scripture">${quoteMarkup(range, scripture)}<cite>${esc(ex.scriptureRef)}</cite></blockquote>` : ''}
      ${ex.originalText ? `<details class="example-original"><summary>原文（1549）</summary><p>${esc(ex.originalText)}</p></details>` : ''}
      <ol class="example-steps">${steps}</ol>
      <p class="example-note">示例只展示一种可能，不是标准答案；开始操练后可以自由修改。</p>
    </div>
    <div class="example-actions">
      <button class="dark-button" data-example-start="${p.id}:${ex.id}">用这个示例开始操练 →</button>
      <button class="text-button" data-action="close-example">关闭</button>
    </div>
  </section></div>`;
}

function download(name: string, data: string, type: string) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([data], {type}));
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isValidStep(value: unknown): value is Step {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<Step>;
  return typeof s.id === 'string' && typeof s.title === 'string' && typeof s.prompt === 'string'
    && (s.en === undefined || typeof s.en === 'string')
    && (s.optional === undefined || typeof s.optional === 'string')
    && (s.choices === undefined || Array.isArray(s.choices) && s.choices.every(choice =>
      choice && typeof choice.title === 'string' && typeof choice.prompt === 'string'));
}

function isValidSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<Session>;
  return typeof s.id === 'string' && !!s.id
    && typeof s.createdAt === 'string' && Number.isFinite(Date.parse(s.createdAt))
    && (s.completedAt === undefined || (typeof s.completedAt === 'string' && Number.isFinite(Date.parse(s.completedAt))))
    && typeof s.updatedAt === 'string' && Number.isFinite(Date.parse(s.updatedAt))
    && typeof s.title === 'string' && typeof s.profileId === 'string' && typeof s.profileTitle === 'string'
    && typeof s.profileVersion === 'number' && Number.isFinite(s.profileVersion)
    && (s.profileLayout === 'ordered' || s.profileLayout === 'open' || s.profileLayout === 'free')
    && (s.scriptureRequirement === 'required' || s.scriptureRequirement === 'optional')
    && typeof s.scripture === 'string' && typeof s.passageText === 'string'
    && (s.scriptureOriginChoice === undefined || s.scriptureOriginChoice === 'custom' || s.scriptureOriginChoice === 'none')
    && (s.passageRange === undefined || isPassageRange(s.passageRange))
    && (s.customRangeSnapshot === undefined || isPassageRange(s.customRangeSnapshot))
    && (s.status === 'draft' || s.status === 'saved')
    && [s.originalId, s.presetId, s.presetTitle, s.profileDescription, s.profileUsage].every(
      field => field === undefined || typeof field === 'string')
    && [s.showAllPrompts, s.manualScripture].every(field => field === undefined || typeof field === 'boolean')
    && (s.devotionalOrigin === undefined || isDevotionalOrigin(s.devotionalOrigin))
    && [s.customScriptureSnapshot,s.customTextSnapshot].every(field=>field===undefined||typeof field==='string')
    && !!s.notes && typeof s.notes === 'object' && !Array.isArray(s.notes)
    && Object.values(s.notes).every(note => typeof note === 'string')
    && Array.isArray(s.promptSnapshot) && s.promptSnapshot.every(isValidStep);
}
function isValidMemoryItem(value:unknown):value is MemoryItem{if(!value||typeof value!=='object')return false;const item=value as Partial<MemoryItem>;return typeof item.id==='string'&&typeof item.contentKey==='string'&&item.translationId==='cuvs'&&typeof item.reference==='string'&&isPassageRange(item.range)&&['pending','learning','reviewing','archived'].includes(item.state??'')&&Array.isArray(item.sources)&&Number.isInteger(item.stage)&&typeof item.createdAt==='string'&&typeof item.updatedAt==='string'&&item.schedulerVersion===1;}
function isValidMemoryReview(value:unknown):value is MemoryReview{if(!value||typeof value!=='object')return false;const review=value as Partial<MemoryReview>;return typeof review.id==='string'&&typeof review.itemId==='string'&&typeof review.localDate==='string'&&typeof review.reviewedAt==='string'&&['scheduled','practice','monthly'].includes(review.kind??'')&&(review.grade===undefined||['again','hard','good'].includes(review.grade));}

function exportJSON() {
  download(`jingshi-backup-${localDate(stamp())}.json`, JSON.stringify({
    schemaVersion: 1, exportedAt: stamp(), sessions: journal, prayers, memoryItems, memoryReviews, settings: {favorites: [...favorites],dailyHomeShelf:[...dailyHomeShelf],personalDevotionalSettings,memoryMonthlySelection}
  }, null, 2), 'application/json');
}

function exportMD() {
  const text = journal.map(s => `# ${s.title || s.profileTitle}

- 日期：${new Date(s.createdAt).toLocaleString('zh-CN')}
- 方法：${s.profileTitle}（版本 ${s.profileVersion}）
${s.presetTitle ? `- 方案：${s.presetTitle}\n` : ''}- 经文：${s.scripture || (s.manualScripture ? '自行输入' : '未选')}
${s.devotionalOrigin ? `- 每日灵修来源：${s.devotionalOrigin.sourceTitle} · ${s.devotionalOrigin.entryDate}（原始引用：${s.devotionalOrigin.originalScriptureRef}）\n` : ''}
${s.passageText ? `\n> ${s.passageText.replace(/\n/g, '\n> ')}\n` : ''}
${s.promptSnapshot.map(step => `## ${step.title}

${step.prompt}
${step.optional ? `\n- 可选提示：${step.optional}\n` : ''}${step.choices?.map(choice => `- ${choice.title}：${choice.prompt}\n`).join('') || ''}
${s.notes[step.id] || '（未记录）'}
`).join('\n')}## 自由记录

${s.notes.free || '（未记录）'}

## 更多灵修笔记

${s.notes.reflection || '（未记录）'}
`).join('\n---\n\n');
  download('jingshi-notes.md', text, 'text/markdown;charset=utf-8');
}

function versionKey(session: Session) {
  const {id, originalId, ...record} = session;
  return JSON.stringify(record, (_, value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
  });
}

async function importBackup() {
  if (!pendingImport) return;
  const backup = pendingImport;
  const db = await dbPromise;
  const tx = editTransaction(db, 'sessions', 'settings', 'memoryItems', 'memoryReviews');
  const completed = transactionComplete(tx);
  const store = tx.objectStore('sessions');
  const settings = tx.objectStore('settings');
  const readSessions = store.getAll();
  const readSettings = settings.get('favorites');
  const readDailyShelf = settings.get('dailyHomeShelf');
  const readPersonalDevotionalSettings = settings.get('personalDevotionalSettings');
  const readMemoryItems=tx.objectStore('memoryItems').getAll();
  const readMemoryReviews=tx.objectStore('memoryReviews').getAll();
  const readMonthlySelection=settings.get('memoryMonthlySelection');
  const memoryIdMap=new Map<string,string>();
  const restoredFavorites = new Set(backup.favorites);
  readSessions.onsuccess = () => {
    const known = new Map<string, Set<string>>();
    const ids = new Set<string>();
    for (const saved of readSessions.result as Session[]) {
      ids.add(saved.id);
      const root = saved.originalId ?? saved.id;
      const versions = known.get(root) ?? new Set<string>();
      versions.add(versionKey(saved));
      known.set(root, versions);
    }
    for (const incoming of backup.sessions) {
      const root = incoming.originalId ?? incoming.id;
      const versions = known.get(root) ?? new Set<string>();
      const version = versionKey(incoming);
      if (versions.has(version)) continue;
      const item = ids.has(incoming.id) ? {...incoming, id: uid(), originalId: root} : incoming;
      store.put(item);
      enqueue(tx, {collection:'sessions', id:item.id, data:item});
      ids.add(item.id);
      versions.add(version);
      known.set(root, versions);
    }
  };
  let mergedPrayers:Prayer[] = [];
  const readPrayers = settings.get('prayers');
  readPrayers.onsuccess = () => {
    mergedPrayers = mergePrayers(readPrayers.result?.items ?? [], backup.prayers);
    if (backup.prayers.length) enqueue(tx, {collection:'settings', id:'prayers', data:{items:mergedPrayers}});
    settings.put({id:'prayers', items:mergedPrayers});
  };
  readSettings.onsuccess = () => {
    for (const id of readSettings.result?.ids ?? []) restoredFavorites.add(id);
    settings.put({id: 'favorites', ids: [...restoredFavorites]});
    if (backup.favorites.length) enqueue(tx, {collection:'settings', id:'favorites', data:{ids:[...restoredFavorites]}});
  };
  readDailyShelf.onsuccess=()=>{
    const merged=validDailyShelfKeys([...(readDailyShelf.result?.keys??dailyHomeShelf),...(backup.dailyHomeShelf??[])]);
    settings.put({id:'dailyHomeShelf',keys:merged});
    if(backup.dailyHomeShelf?.length)enqueue(tx,{collection:'settings',id:'dailyHomeShelf',data:{keys:merged}});
    dailyHomeShelf=merged;
  };
  readPersonalDevotionalSettings.onsuccess=()=>{
    const merged=mergePersonalDevotionalSettings(readPersonalDevotionalSettings.result,backup.personalDevotionalSettings);
    if(readPersonalDevotionalSettings.result!==undefined||backup.personalDevotionalSettings!==undefined){
      settings.put({id:'personalDevotionalSettings',...merged});
      if(readPersonalDevotionalSettings.result===undefined)enqueue(tx,{collection:'settings',id:'personalDevotionalSettings',data:merged});
    }
    personalDevotionalSettings=merged;
  };
  readMemoryItems.onsuccess=()=>{
    const known=readMemoryItems.result as MemoryItem[],keys=new Set(known.map(item=>item.contentKey)),ids=new Set(known.map(item=>item.id));
    const byContent=new Map(known.map(item=>[item.contentKey,item]));
    for(const incoming of backup.memoryItems??[]){const same=byContent.get(incoming.contentKey);if(same){memoryIdMap.set(incoming.id,same.id);const sources=[...same.sources];for(const source of incoming.sources)if(!sources.some(item=>item.id===source.id))sources.push(source);if(sources.length!==same.sources.length){const merged={...same,sources,updatedAt:stamp()};tx.objectStore('memoryItems').put(merged);enqueue(tx,{collection:'memoryItems',id:merged.id,data:merged as unknown as Record<string,unknown>});known[known.findIndex(item=>item.id===same.id)]=merged;byContent.set(merged.contentKey,merged);}continue;}const item=ids.has(incoming.id)?{...incoming,id:uid()}:incoming;memoryIdMap.set(incoming.id,item.id);tx.objectStore('memoryItems').put(item);enqueue(tx,{collection:'memoryItems',id:item.id,data:item as unknown as Record<string,unknown>});known.push(item);keys.add(item.contentKey);ids.add(item.id);byContent.set(item.contentKey,item);}
    memoryItems=known;
  };
  readMemoryReviews.onsuccess=()=>{
    const known=readMemoryReviews.result as MemoryReview[],ids=new Set(known.map(item=>item.id));
    for(const incoming of backup.memoryReviews??[]){if(ids.has(incoming.id))continue;const mappedItemId=memoryIdMap.get(incoming.itemId)??incoming.itemId;if(!memoryItems.some(item=>item.id===mappedItemId))continue;const review={...incoming,itemId:mappedItemId};tx.objectStore('memoryReviews').put(review);enqueue(tx,{collection:'memoryReviews',id:review.id,data:review as unknown as Record<string,unknown>});known.push(review);ids.add(review.id);}
    memoryReviews=known;
  };
  readMonthlySelection.onsuccess=()=>{
    const current=readMonthlySelection.result as {month:string;ids:string[]}|undefined,selection=current??backup.memoryMonthlySelection;
    if(selection&&(!current||!current.ids?.length)){settings.put({id:'memoryMonthlySelection',...selection});enqueue(tx,{collection:'settings',id:'memoryMonthlySelection',data:selection});}
    memoryMonthlySelection=selection??null;
  };
  await completed;
  prayers = mergedPrayers;
  favorites = restoredFavorites;
  pendingImport = null;
  backupOpen = false;
  await refreshJournal();
  syncSoon();
  journalFilters.profile = '';
  journalFilters.date = '';
  navigate('journal');
}

let saveTimer = 0;
let busy = false;

function updateStatus(message: string) {
  const status = app.querySelector('.save-status');
  if (status) status.textContent = message;
}

async function persist() {
  window.clearTimeout(saveTimer);
  if (pendingSave && !(await pendingSave)) return false;
  if (!current || !sessionDirty) return true;
  const s = current;
  sessionDirty = false;
  s.updatedAt = stamp();
  const snapshot = structuredClone(s);
  pendingSave = (async () => {
    try {
      await saveSession(snapshot);
      await refreshJournal();
      if (!sessionDirty) updateStatus(accountId ? '已在此设备保存，联网后同步' : '已在此设备自动保存');
      return true;
    } catch {
      sessionDirty = true;
      updateStatus(storageError || '保存失败');
      return false;
    } finally {
      pendingSave = undefined;
    }
  })();
  return pendingSave;
}

app.addEventListener('input', event => {
  const target = event.target as HTMLInputElement | HTMLTextAreaElement;
  if (!current) return;
  if (target.id === 'session-title') current.title = target.value;
  else if (target.id === 'manual-reference') current.scripture = target.value;
  else if (target.id === 'manual-passage') current.passageText = target.value;
  else if (target.dataset.note) current.notes[target.dataset.note] = target.value;
  else return;
  sessionDirty = true;
  updateStatus('正在保存…');
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => void persist(), 250);
});

async function finishSession() {
  if (!current || !chosenProfile) return;
  if (current.status === 'draft' && chosenProfile.scripture === 'required' && !current.passageText.trim()
    && !confirm('还没有选择有效的经文。仍要结束本次操练并保存记录吗？')) return;
  const s = current;
  const previousStatus = s.status;
  s.status = 'saved';
  if (previousStatus === 'draft') s.completedAt = stamp();
  sessionDirty = true;
  if (!(await persist())) {
    if (previousStatus === 'draft') delete s.completedAt;
    s.status = previousStatus;
    sessionDirty = true;
    return;
  }
  endedSession = s;
  navigate(previousStatus === 'draft' ? 'ended' : 'journal');
}

async function backFromSession() {
  if(!(await persist()))return;
  if(sessionReturn==='scripture-practice'&&current?.passageRange){
    scripturePreparation={range:structuredClone(current.passageRange),methodKey:`${current.profileId}|${current.presetId??''}`,previewOpen:true};
    view='scripture-practice';
    current=null;
    chosenProfile=null;
    focused=false;
    render();
    window.scrollTo(0,0);
    return;
  }
  navigate(sessionReturn);
}

async function updatePrayers(change:(items:Prayer[]) => Prayer[]) {
  const generation = accountSwitch;
  const db = await dbPromise;
  const tx = editTransaction(db, 'settings');
  const store = tx.objectStore('settings');
  const request = store.get('prayers');
  let next:Prayer[] = [];
  request.onsuccess = () => {
    next = change(request.result?.items ?? []);
    store.put({id:'prayers', items:next});
    enqueue(tx, {collection:'settings', id:'prayers', data:{items:next}});
  };
  await transactionComplete(tx);
  if (generation !== accountSwitch) return;
  prayers = next;
  syncSoon();
}

app.addEventListener('submit', async event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.hasAttribute('data-prayer-form')) return;
  event.preventDefault();
  if (busy) return;
  const data = new FormData(form), title = String(data.get('title') ?? '').trim(), frequency = data.get('frequency');
  if (!title || !isFrequency(frequency)) { alert('请输入事项名称并选择频率。'); return; }
  const until = String(data.get('until') ?? '') || undefined;
  if (frequency === '近期' && !until) { alert('请为近期事项选择截止日。'); return; }
  const id = form.dataset.prayerForm;
  const startsOn = id ? prayers.find(p => p.id === id)?.startsOn : localDate(stamp());
  if (frequency !== '当天' && startsOn && until && until < startsOn) {
    alert(`截止日期不能早于事项的起始日期（${startsOn}）。`); return;
  }
  busy = true;
  try {
    await updatePrayers(items => id ? items.map(p => p.id === id ? {...p, title, frequency, until} : p) : [...items, {id:uid(),title,frequency,startsOn,until,days:[],archived:false}]);
    render();
  } catch { alert('事项未保存，请检查本机存储后再试。'); } finally { busy = false; }
});

async function handleClick(el: HTMLElement) {
  if(el.dataset.memoryOpen){memorySelectedId=el.dataset.memoryOpen;memoryHistoryExpanded=false;navigate('memory-detail');return;}
  if(el.dataset.memorySourceSession){openSession(el.dataset.memorySourceSession);return;}
  if(el.dataset.memorySourceDaily){const [source,date]=el.dataset.memorySourceDaily.split(':');if(!dailySources.some(value=>value.id===decodeURIComponent(source)))return;devotionalDay=date||localCalendarDate(new Date());devotionalSlot='morning';navigate(`daily-${decodeURIComponent(source)}`);return;}
  if(el.dataset.memoryDaily){const range=parseReference(el.dataset.memoryDaily);if(!rangeIsValid(range))return;const sourceId=view.startsWith('daily-')?view.slice(6):current?.devotionalOrigin?.sourceId,date=view.startsWith('daily-')?devotionalDay:current?.devotionalOrigin?.entryDate,normalized=range as MemoryRange,source:MemorySource={id:uid(),kind:'daily',resourceId:sourceId,date,range:normalized,addedAt:stamp()};openMemoryVerseSelection(normalized,source);return;}
  if(el.dataset.memorySelectionAll!==undefined){const length=memorySelection?passagePointsInRange(memorySelection.range).length:0;memorySelectedVerses=new Set(Array.from({length},(_,index)=>index));render();return;}
  if(el.dataset.memorySelectionClear!==undefined){memorySelectedVerses.clear();render();return;}
  if(el.dataset.action==='memory-selection-close'){memorySelection=null;memorySelectedVerses.clear();render();return;}
  if(el.dataset.action==='memory-selection-confirm'){await commitMemoryVerseSelection();return;}
  if(el.dataset.memoryArchiveFilter){memoryArchiveFilter=el.dataset.memoryArchiveFilter as typeof memoryArchiveFilter;memoryFilterText='';render();return;}
  if(el.hasAttribute('data-memory-history-toggle')){memoryHistoryExpanded=!memoryHistoryExpanded;render();return;}
  if(el.dataset.memoryMode){memoryMode=el.dataset.memoryMode as typeof memoryMode;render();return;}
  if(el.hasAttribute('data-memory-show')){memoryMode='read';render();return;}
  if(el.dataset.memoryReview){const item=memoryItems.find(value=>value.id===el.dataset.memoryReview);if(item){memoryQueue=[item.id];memoryQueueIndex=0;memoryPracticeKind='scheduled';memoryMode='recall';navigate('memory-practice');}return;}
  if(el.dataset.memoryPractice){const item=memoryItems.find(value=>value.id===el.dataset.memoryPractice),kind=el.dataset.memoryPracticeKind as MemoryPracticeKind|undefined;if(item&&kind){memoryQueue=[item.id];memoryQueueIndex=0;memoryPracticeKind=kind;memoryMode=kind==='scheduled'?'recall':'read';navigate('memory-practice');}return;}
  if(el.dataset.memoryStart){const item=memoryItems.find(value=>value.id===el.dataset.memoryStart);if(item){try{const started=item.state==='pending'?startMemory(item,localDate(stamp()),activeMemoryCount(memoryItems),stamp(),uid()):reactivateMemory(item,localDate(stamp()),activeMemoryCount(memoryItems),stamp(),uid());await saveMemoryItem(started);memoryQueue=[item.id];memoryQueueIndex=0;memoryPracticeKind='scheduled';memoryMode='read';navigate('memory-practice');}catch{alert('当前已有 5 段活跃经文。请先归档一段经文，再开始新的经文。');}}return;}
  if(el.dataset.memoryStartPending){const item=memoryItems.find(value=>value.id===el.dataset.memoryStartPending);if(item){el.dataset.memoryStart=item.id;await handleClick(el);}return;}
  if(el.hasAttribute('data-memory-start-queue')){memoryQueue=dueMemories(memoryItems,localDate(stamp())).map(item=>item.id);memoryQueueIndex=0;memoryPracticeKind='scheduled';memoryMode='recall';if(memoryQueue.length)navigate('memory-practice');return;}
  if(el.hasAttribute('data-memory-monthly-start')||el.hasAttribute('data-memory-monthly-voluntary-start')){const voluntary=el.hasAttribute('data-memory-monthly-voluntary-start'),month=localDate(stamp()).slice(0,7),mastered=memoryItems.filter(item=>item.state==='archived'&&item.archiveReason?.startsWith('mastered')).sort((a,b)=>{const ad=memoryReviews.filter(r=>r.itemId===a.id&&r.kind==='monthly').at(-1)?.reviewedAt??a.createdAt;const bd=memoryReviews.filter(r=>r.itemId===b.id&&r.kind==='monthly').at(-1)?.reviewedAt??b.createdAt;return ad.localeCompare(bd);});let ids=memoryMonthlySelection?.month===month?memoryMonthlySelection.ids.filter(id=>mastered.some(item=>item.id===id)):[];if(!ids.length){ids=mastered.slice(0,3).map(item=>item.id);if(ids.length&&!voluntary)await saveMemoryMonthlySelection({month,ids});}memoryQueue=ids;memoryQueueIndex=0;memoryPracticeKind=voluntary?'practice':'monthly';memoryMode='read';if(memoryQueue.length)navigate('memory-practice');return;}
  if(el.dataset.memoryGrade){const item=memoryItems.find(value=>value.id===memoryQueue[memoryQueueIndex]);if(!item)return;try{const result=gradeMemory(item,el.dataset.memoryGrade as Grade,localDate(stamp()),stamp(),`${item.id}:${item.cycleId}:${localDate(stamp())}`);await saveMemoryItem(result.item,result.review);memoryQueueIndex++;if(memoryQueueIndex>=memoryQueue.length)navigate('memory');else render();}catch(error){if(error instanceof Error&&error.message==='already-reviewed-today')alert('这段经文今天已经完成过正式复习。');else alert('这段经文尚未到复习时间。');}return;}
  if(el.hasAttribute('data-memory-next')){const item=memoryItems.find(value=>value.id===memoryQueue[memoryQueueIndex]);if(item){const day=localDate(stamp()),review:MemoryReview={id:memoryPracticeKind==='monthly'?`monthly:${day.slice(0,7)}:${item.id}`:uid(),itemId:item.id,cycleId:item.cycleId,localDate:day,reviewedAt:stamp(),kind:memoryPracticeKind==='monthly'?'monthly':'practice'};if(memoryPracticeKind==='practice')await saveMemoryItem({...item,lastPracticeDate:review.localDate,updatedAt:review.reviewedAt},review);else if(!memoryReviews.some(value=>value.id===review.id)){memoryReviews.push(review);const db=await dbPromise,tx=editTransaction(db,'memoryReviews');tx.objectStore('memoryReviews').put(review);enqueue(tx,{collection:'memoryReviews',id:review.id,data:review as unknown as Record<string,unknown>});await transactionComplete(tx);syncSoon();}}memoryQueueIndex++;if(memoryQueueIndex>=memoryQueue.length)navigate('memory');else render();return;}
  if(el.dataset.memoryPause||el.dataset.memoryArchiveItem||el.dataset.memoryMaster||el.dataset.memoryReactivate||el.dataset.memoryDelete){const id=el.dataset.memoryPause||el.dataset.memoryArchiveItem||el.dataset.memoryMaster||el.dataset.memoryReactivate||el.dataset.memoryDelete;if(!id)return;const item=memoryItems.find(value=>value.id===id);if(!item)return;if(el.dataset.memoryDelete){if(!confirm('删除此经文及其复习历史？此操作无法撤销。'))return;const db=await dbPromise,tx=editTransaction(db,'memoryItems','memoryReviews');tx.objectStore('memoryItems').delete(id);enqueue(tx,{collection:'memoryItems',id,data:null});for(const review of memoryReviews.filter(value=>value.itemId===id)){tx.objectStore('memoryReviews').delete(review.id);enqueue(tx,{collection:'memoryReviews',id:review.id,data:null});}await transactionComplete(tx);memoryItems=memoryItems.filter(value=>value.id!==id);memoryReviews=memoryReviews.filter(value=>value.itemId!==id);syncSoon();navigate('memory');return;}if(el.dataset.memoryPause||el.dataset.memoryArchiveItem)await saveMemoryItem(archiveMemory(item,'paused_manual',stamp()));else if(el.dataset.memoryMaster)await saveMemoryItem(archiveMemory(item,'mastered_manual',stamp()));else{const restored=reactivateMemory(item,localDate(stamp()),activeMemoryCount(memoryItems),stamp(),uid());await saveMemoryItem(restored);if(restored.state==='learning'){memoryQueue=[restored.id];memoryQueueIndex=0;memoryPracticeKind='scheduled';memoryMode='read';navigate('memory-practice');return;}}render();return;}
  if(el.dataset.action==='memory-exit'||el.hasAttribute('data-memory-exit')){navigate('memory');return;}
  const {prayerMark, prayerArchive, prayerDelete} = el.dataset;
  if (prayerMark || prayerArchive || prayerDelete) {
    if (prayerDelete && !confirm('永久删除此事项和它的祷告记录？')) return;
    const day = activePrayerDay();
    if (prayerMark && el.closest<HTMLElement>('[data-list-day]')?.dataset.listDay !== day) { render(); return; }
    await updatePrayers(items => items.filter(p => p.id !== prayerDelete).map(p => {
      if (p.id === prayerArchive) return {...p, archived:!p.archived};
      if (p.id === prayerMark) return {...p, days:toggleDay(p.days, day)};
      return p;
    }));
    render();
    return;
  }
  const { action, profile, preset, view: nextView, open, bookOpen, methodOpen,
    resourceChapter, resourceAnchor, chapter, methodTag, journalPanel: panel, favorite, delete: deleteId, calendar, calendarDay: day, prayerDate, filterKind, filterValue, exampleOpen, exampleStart, dailySource } = el.dataset;
  if (el.dataset.defaultResource) {
    const slot=el.dataset.defaultSlot as ReadingSlot|undefined;
    const active=el.dataset.defaultActive==='true';
    await setDefaultResource(el.dataset.defaultResource,slot,active);
    return;
  }
  if (el.dataset.defaultMethod) {
    await setCommonMethod(el.dataset.defaultMethod,el.dataset.defaultPreset||undefined,el.getAttribute('aria-pressed')==='true');
    return;
  }
  if (el.dataset.commonPresetMenu) {
    commonPresetMenuProfileId=commonPresetMenuProfileId===el.dataset.commonPresetMenu?undefined:el.dataset.commonPresetMenu;
    render();
    return;
  }
  if (el.dataset.commonPreset) {
    commonPresetMenuProfileId=undefined;
    await setCommonMethod(el.dataset.commonPreset,el.dataset.commonPresetId);
    return;
  }
  if (el.dataset.commonPresetCollapse) {
    commonPresetMenuProfileId=undefined;
    render();
    return;
  }
  if (el.dataset.commonPresetCancel) {
    commonPresetMenuProfileId=undefined;
    await setCommonMethod(el.dataset.commonPresetCancel,undefined,true);
    return;
  }
  if (dailySource) {
    const source=dailySources.find(item=>item.id===dailySource);
    devotionalDay=localCalendarDate(new Date());
    devotionalSlot=(el.dataset.dailySlot as ReadingSlot|undefined)??source?.slots?.[0]?.id??'morning';
    navigate(`daily-${dailySource}`); return;
  }
  if(action==='start-daily') {
    const selection=app.querySelector<HTMLSelectElement>('[data-daily-method]')?.value;
    if(!selection)return;
    const [profileId,presetId]=selection.split('|'),profile=profiles.find(item=>item.id===profileId);
    const preset=profile?.presets?.find(item=>item.id===presetId);
    const source=dailySources.find(item=>view===`daily-${item.id}`);
    const slot=source?.slots?.find(item=>item.id===devotionalSlot)?.id;
    const entry=source?sourceEntryForDate(source.id,devotionalDay,slot):undefined;
    const option=entry?dailyMethodsForEntry(entry).find(item=>item.profile.id===profileId&&(item.preset?.id??'')===presetId):undefined;
    if(!source||!entry||!profile||profile.presets?.length&&!preset||!option||!await persist())return;
    await start(profile,preset,{source,entry,day:devotionalDay,slot});
    return;
  }
  if(action==='start-scripture-practice') {
    const range=scripturePreparation.range,key=scripturePreparation.methodKey;
    if(!rangeIsValid(range)||!key)return;
    const [profileId,presetId]=key.split('|'),profile=profiles.find(item=>item.id===profileId);
    const preset=profile?.presets?.find(item=>item.id===presetId);
    const option=methodsForScriptureRange(range).find(item=>methodOptionKey(item)===key);
    if(!profile||profile.presets?.length&&!preset||!option)return;
    await start(profile,preset,undefined,range);
    return;
  }
  if (el.dataset.devotionalSlot) { devotionalSlot=el.dataset.devotionalSlot as ReadingSlot; render(); return; }
  if (prayerDate) {
    selectPrayerDay(prayerDate);
    render();
    const heading = app.querySelector<HTMLElement>('[data-checklist-heading]');
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:'start'});
    return;
  }
  if (action === 'prayer-select-all') {
    const day = el.dataset.selectAllDay || activePrayerDay();
    const visibleIds = new Set(checklistItems(prayers, day).map(p => p.id));
    await updatePrayers(items => items.map(p => visibleIds.has(p.id) && !p.days.includes(day)
      ? {...p, days:toggleDay(p.days, day)}
      : p));
    render();
    return;
  }
  if (calendar) { if(calendar==='today'){const now=new Date();calendarYear=now.getFullYear();calendarMonth=now.getMonth();calendarDay=localDate(now.toISOString());}else{const next=new Date(calendarYear,calendarMonth+(calendar==='next'?1:-1),1);calendarYear=next.getFullYear();calendarMonth=next.getMonth();calendarDay=`${calendarYear}-${String(calendarMonth+1).padStart(2,'0')}-01`;}render();return; }
  if (day) {
    calendarDay = day;
    journalFilters.date = day;
    journalFilters.profile = '';
    navigate('journal');
    return;
  }
  if (filterKind && filterValue) {const set=filterKind==='活动'?selectedActivities:selectedFocus;set.has(filterValue)?set.delete(filterValue):set.add(filterValue);render();return;}
  if (nextView && await persist()) navigate(nextView);
  if (bookOpen) { bookOpenedAt = Date.now(); navigate(`book-${bookOpen}`); }
  if (methodOpen) navigate(`method-${methodOpen}`);
  if ((resourceChapter || chapter) && Date.now() - bookOpenedAt > 500) openResource(resourceChapter ?? chapter!, resourceAnchor);
  if (open && await persist()) openSession(open);
  if (profile) {
    const definition = profiles.find(p => p.id === profile);
    const selectedPreset = definition?.presets?.find(p => p.id === preset);
    if (definition && (!definition.presets || selectedPreset) && await persist()) await start(definition, selectedPreset);
  }
  if (exampleOpen) {
    const [profileId, exampleId] = exampleOpen.split(':');
    const definition = profiles.find(p => p.id === profileId);
    if (definition?.fullExamples?.some(e => e.id === exampleId)) {
      openExample = { profileId, exampleId };
      render();
    }
    return;
  }
  if (exampleStart) {
    const [profileId, exampleId] = exampleStart.split(':');
    const definition = profiles.find(p => p.id === profileId);
    const example = definition?.fullExamples?.find(e => e.id === exampleId);
    if (definition && example && await persist()) await startFromExample(definition, example);
    return;
  }
  if (panel === 'notes' || panel === 'prayers') {
    journalPanel = panel;
    render();
    app.querySelector<HTMLElement>(`[data-journal-panel="${panel}"]`)?.focus({preventScroll: true});
    return;
  }
  if (methodTag !== undefined) {
    if (!methodTag) selectedMethodTags.clear();
    else if (selectedMethodTags.has(methodTag)) selectedMethodTags.delete(methodTag);
    else selectedMethodTags.add(methodTag);
    render();
    [...app.querySelectorAll<HTMLButtonElement>('[data-method-tag]')]
      .find(button => button.dataset.methodTag === methodTag)?.focus({preventScroll: true});
    return;
  }
  if (favorite) {
    const generation = accountSwitch;
    const db = await dbPromise;
    const tx = editTransaction(db, 'settings');
    const store = tx.objectStore('settings');
    const old = await result(store.get('favorites'));
    const next = new Set<string>(old?.ids ?? []);
    if (!next.delete(favorite)) next.add(favorite);
    store.put({id:'favorites', ids:[...next]});
    enqueue(tx, {collection:'settings', id:'favorites', data:{ids:[...next]}});
    await transactionComplete(tx);
    if (generation !== accountSwitch) return;
    favorites = next;
    syncSoon();
    const button = el as HTMLButtonElement;
    button.setAttribute('aria-pressed', String(favorites.has(favorite)));
    button.textContent = favorites.has(favorite) ? '★ 已收藏' : '☆ 收藏';
  }
  if (deleteId && confirm('删除这段笔记？此操作无法撤销。')) {
    const db = await dbPromise;
    const tx = editTransaction(db, 'sessions');
    tx.objectStore('sessions').delete(deleteId);
    enqueue(tx, {collection:'sessions', id:deleteId, data:null});
    await transactionComplete(tx);
    syncSoon();
    await refreshJournal();
    render();
  }
  switch (action) {
    case 'memory-add-from-session': {
      if(!current?.passageRange||!rangeIsValid(current.passageRange))break;
      const range=structuredClone(current.passageRange) as MemoryRange,source:MemorySource={id:uid(),kind:'session',sessionId:current.id,range,addedAt:stamp()};openMemoryVerseSelection(range,source);break;
    }
    case 'memory-add': memoryRange=undefined; navigate('memory-add'); break;
    case 'memory-confirm-add': {
      if(!rangeIsValid(memoryRange))break;
      const reference=formatReference(memoryRange),contentKey=memoryContentKey(memoryRange as MemoryRange,'cuvs',bibleBooks.map(book=>book.name)),now=stamp(),existing=memoryItems.find(item=>item.contentKey===contentKey);
      if(existing){if(existing.state==='archived'&&confirm('这段经文已在归档中。要重新加入背诵吗？')){try{await saveMemoryItem(reactivateMemory(existing,localDate(now),activeMemoryCount(memoryItems),now,uid()));}catch{alert('当前已有 5 段活跃经文。请先归档一段经文。');break;}}else if(!existing.sources.some(source=>source.kind==='manual')){await saveMemoryItem({...existing,sources:[...existing.sources,{id:uid(),kind:'manual',range:structuredClone(memoryRange),addedAt:now}],updatedAt:now});}navigate('memory');break;}
      const item:MemoryItem={id:uid(),contentKey,translationId:'cuvs',range:structuredClone(memoryRange) as MemoryRange,reference,state:'pending',sources:[{id:uid(),kind:'manual',range:structuredClone(memoryRange),addedAt:now}],stage:0,createdAt:now,updatedAt:now,schedulerVersion:1};await saveMemoryItem(item);navigate('memory');break;
    }
    case 'settings': navigate('settings'); break;
    case 'login': await cloud?.login(); break;
    case 'logout': if (confirm('退出登录后，此设备将显示访客资料。账号资料仍保存在云端。')) await cloud?.logout(); break;
    case 'copy-guest': await copyGuestData(); break;
    case 'toggle-filters': filtersOpen=!filtersOpen; render(); break;
    case 'reset-filters': selectedActivities.clear();selectedFocus.clear();render();break;
    case 'return-to-checklist': navigate(prayerReturn); break;
    case 'choose':
      if (el.hasAttribute('data-reset-method-tags')) {selectedActivities.clear();selectedFocus.clear();}
    case 'back-to-methods':
      if (await persist()) navigate('practices');
      break;
    case 'back-to-library': navigate('library'); break;
    case 'return-from-resource':
      if (methodReturn) {
        const {view: method, anchor, scroll} = methodReturn;
        navigate(method);
        window.scrollTo(0, scroll);
        app.querySelector<HTMLElement>(`[data-resource-anchor="${anchor}"]`)?.focus({preventScroll: true});
      }
      break;
    case 'back': await backFromSession(); break;
    case 'expand-scripture': scripturePanelExpanded=true; render(); break;
    case 'collapse-scripture': scripturePanelExpanded=false; render(); break;
    case 'save': if (await persist()) {
      journalFilters.date = '';
      journalFilters.profile = '';
      navigate('journal');
    } break;
    case 'scene':
      showLake = !showLake;
      render();
      app.querySelector<HTMLButtonElement>('.scene-toggle')?.focus({preventScroll: true});
      break;
    case 'focus':
      if (await persist()) {
        focused = !focused;
        render();
      }
      break;
    case 'finish': await finishSession(); break;
    case 'scripture-mode':
    case 'clear-scripture':
      if (current) {
        if (action === 'scripture-mode' && current.passageText.trim()
          && !confirm('切换经文输入方式会清除当前这段经文。要继续吗？')) break;
        current.manualScripture = action === 'scripture-mode' && !current.manualScripture;
        current.passageRange = undefined;
        current.scripture = '';
        current.passageText = '';
        delete current.scriptureOriginChoice;
        delete current.devotionalOrigin; delete current.customRangeSnapshot; delete current.customScriptureSnapshot; delete current.customTextSnapshot;
        sessionDirty = true;
        render();
        await persist();
      }
      break;
    case 'backup':
      await persist();
      backupOpen = true;
      pendingImport = null;
      render();
      break;
    case 'close-modal':
      backupOpen = false;
      pendingImport = null;
      render();
      break;
    case 'close-example':
      openExample = null;
      render();
      break;
    case 'toggle-theme':
      theme = theme === 'dark' ? 'light' : 'dark';
      await saveSetting('appearance', {theme, largeText});
      applyAppearance();
      render();
      break;
    case 'toggle-text-size':
      largeText = !largeText;
      await saveSetting('appearance', {theme, largeText});
      applyAppearance();
      render();
      break;
    case 'dismiss-backup-reminder':
      backupReminderDismissed = true;
      await saveSetting('backup', {lastBackupAt, dismissed: true});
      render();
      break;
    case 'export-json':
      exportJSON();
      lastBackupAt = stamp();
      await saveSetting('backup', {lastBackupAt, dismissed: backupReminderDismissed});
      break;
    case 'export-md': exportMD(); break;
    case 'confirm-import': await importBackup(); break;
    case 'clear-journal-filters':
      journalFilters.profile = '';
      journalFilters.date = '';
      render();
      break;
    case 'delete-all':
      if (confirm(accountId ? '删除当前账号的全部灵修笔记？删除将同步到云端及其他设备，无法撤销。' : '删除此设备上的全部灵修笔记？此操作无法撤销。')) {
        window.clearTimeout(saveTimer);
        const db = await dbPromise;
        const tx = editTransaction(db, 'sessions');
        const store = tx.objectStore('sessions');
        const ids = await result(store.getAllKeys());
        for (const id of ids) enqueue(tx, {collection:'sessions', id:String(id), data:null});
        store.clear();
        await transactionComplete(tx);
        syncSoon();
        journal = [];
        endedSession = null;
        backupOpen = false;
        pendingImport = null;
        navigate('journal');
      }
      break;
  }
}

document.body.addEventListener('click', async event => {
  const element = (event.target as HTMLElement).closest<HTMLElement>('button');
  if (!element || element.matches('button[type="submit"]') || busy) return;
  busy = true;
  try {
    await handleClick(element);
  } catch {
    if (backupOpen) {
      storageError = '备份操作未完成，请检查本地存储后重试。';
      render();
    } else {
      alert('本地操作未完成，请检查浏览器存储后重试。');
    }
  } finally {
    busy = false;
  }
});

app.addEventListener('toggle', async event => {
  const detail=event.target;
  if (!(detail instanceof HTMLDetailsElement)) return;
  if(detail.hasAttribute('data-scripture-preview')){scripturePreparation.previewOpen=detail.open;return;}
  if (!detail.open || detail.dataset.loaded==='true') return;
  const readingKey=detail.dataset.dailyReading;
  const content=detail.querySelector<HTMLElement>('.devotional-reading-content');
  if (!readingKey || !content) return;
  try {
    const separator=readingKey.indexOf(':');
    const source=dailySources.find(item=>item.id===readingKey.slice(0,separator));
    const key=readingKey.slice(separator+1);
    if(!source)throw new Error('Reading source not found');
    const reading=(await loadDailyText(source)).get(key);
    if (!reading) throw new Error('Reading not found');
    content.innerHTML=`${reading.scriptureQuote?`<blockquote>${esc(reading.scriptureQuote)}</blockquote>`:''}<div>${reading.text.map(paragraph=>`<p>${esc(paragraph)}</p>`).join('')}</div><small>${esc(source.contentAttribution??source.author)}</small>`;
    detail.dataset.loaded='true';
  } catch {
    content.innerHTML='<p role="alert">这篇灵修正文暂时无法读取。请确认应用资料已完成下载后重试。</p>';
  }
}, true);

function changeRange(field: string, value: string) {
  if (!current&&view!=='scripture-practice'&&view!=='memory-add') return;
  const base=current?current.passageRange:view==='memory-add'?memoryRange:scripturePreparation.range;
  const range = structuredClone(base??{});
  const [side, key] = field.split('-') as ['start'|'end', 'book'|'chapter'|'verse'];
  if (!value) delete range[side];
  else {
    const point = {...(range[side] ?? {book: 0, chapter: 1, verse: 1})};
    point[key] = Number(value);
    if (key === 'book') point.chapter = 1;
    if (key !== 'verse') point.verse = 1;
    range[side] = point;
    const otherSide = side === 'start' ? 'end' : 'start';
    if (!range[otherSide]) range[otherSide] = {...point};
  }
  if(range.start&&range.end&&comparePoints(range.end,range.start)<0)range.end={...range.start};
  const nextRange=range.start||range.end?range:undefined;
  if(current){
    current.passageRange=nextRange;
    current.scripture=formatReference(range);
    current.passageText=passageText(range);
    current.scriptureOriginChoice='custom';
    sessionDirty=true;
  }else if(view==='memory-add'){
    memoryRange=nextRange;
  }else{
    scripturePreparation.range=nextRange;
    const methods=nextRange&&rangeIsValid(nextRange)?methodsForScriptureRange(nextRange):[];
    if(!methods.some(item=>methodOptionKey(item)===scripturePreparation.methodKey))scripturePreparation.methodKey=preferredMethodKey(methods);
  }
}

app.addEventListener('change', async event => {
  const target = event.target as HTMLInputElement | HTMLSelectElement;
  if(target instanceof HTMLInputElement&&target.dataset.memoryVerse!==undefined){const index=Number(target.dataset.memoryVerse);if(target.checked)memorySelectedVerses.add(index);else memorySelectedVerses.delete(index);const button=app.querySelector<HTMLButtonElement>('[data-action="memory-selection-confirm"]');if(button)button.disabled=memorySelectedVerses.size===0;return;}
  if(target.matches('[data-memory-filter]')){memoryFilterText=(target as HTMLInputElement).value.trim();render();app.querySelector<HTMLInputElement>('[data-memory-filter]')?.focus({preventScroll:true});return;}
  if(target.matches('[data-daily-method]')){const button=app.querySelector<HTMLButtonElement>('.daily-method-start');if(button)button.disabled=!target.value;return;}
  if(target.matches('[data-scripture-method]')){scripturePreparation.methodKey=target.value;render();return;}
  if (target instanceof HTMLInputElement && target.name==='scripture-origin' && current && chosenProfile) {
    if (target.value==='custom') {
      if (current.customScriptureSnapshot!==undefined) {
        current.passageRange=current.customRangeSnapshot;
        current.scripture=current.customScriptureSnapshot ?? '';
        current.passageText=current.customTextSnapshot ?? '';
        delete current.customRangeSnapshot; delete current.customScriptureSnapshot; delete current.customTextSnapshot;
      }
      delete current.devotionalOrigin;
      current.scriptureOriginChoice='custom';
    } else if (target.value==='none'&&chosenProfile.scripture==='optional') {
      if(current.customScriptureSnapshot===undefined){current.customRangeSnapshot=current.passageRange;current.customScriptureSnapshot=current.scripture;current.customTextSnapshot=current.passageText;}
      current.passageRange=undefined;current.scripture='';current.passageText='';delete current.devotionalOrigin;current.scriptureOriginChoice='none';
    } else if (target.value.startsWith('daily:')) {
      const [sourceId,rawSlot]=target.value.slice(6).split(':');
      const source=dailySources.find(item=>item.id===sourceId), slot=rawSlot==='-'?undefined:rawSlot as ReadingSlot;
      const day=localCalendarDate(new Date(current.createdAt));
      const entry=source?sourceEntryForDate(source.id,day,slot):undefined;
      const psalmsOnly=chosenProfile.psalmsOnly||(chosenProfile.id==='keller-daily-prayer'&&current.presetId==='evening');
      const selectionPolicy=dailySourcePolicy(chosenProfile,current.presetId);
      const allAllowed=!!entry&&dailyEntryReferencesAllowed(entry,selectionPolicy,psalmsOnly,reference=>{const range=parseReference(reference),valid=rangeIsValid(range);return {valid,isPsalm:valid&&bibleBooks[range!.start!.book]?.name==='诗篇'}});
      if (!source||!entry||!allAllowed) { render(); return; }
      if (current.customScriptureSnapshot===undefined) {
        current.customRangeSnapshot=current.passageRange; current.customScriptureSnapshot=current.scripture; current.customTextSnapshot=current.passageText;
      }
      applyDailyEntryToSession(current,{source,entry,day,slot});
    }
    sessionDirty=true; render(); await persist(); return;
  }
  if (target.matches('[data-daily-date]')) { devotionalDay=target.value || localCalendarDate(new Date()); render(); return; }
  if (target instanceof HTMLInputElement && target.hasAttribute('data-prayer-mark')) {
    const day = activePrayerDay();
    const listDay = target.closest<HTMLElement>('[data-list-day]')?.dataset.listDay;
    if (prayerSaving || listDay !== day) { target.checked = !target.checked; return; }
    prayerSaving = true;
    target.disabled = true;
    try {
      await updatePrayers(items => items.map(p => p.id === target.dataset.prayerMark ? {...p, days:toggleDay(p.days, day)} : p));
      render();
    } catch {
      target.checked = !target.checked;
      target.disabled = false;
      alert('记录未保存，请检查本机存储后再试。');
    } finally {
      prayerSaving = false;
    }
    return;
  }
  if (target.hasAttribute('data-prayer-day')) { selectPrayerDay(target.value); render(); return; }
  if (target.name === 'frequency' && target.form?.hasAttribute('data-prayer-form')) {
    const date = target.form.querySelector<HTMLInputElement>('[name="until"]')!;
    target.form.querySelector('[data-date-label]')!.textContent = prayerDateLabel(target.value);
    date.required = target.value !== '每天';
    date.value = target.value === '当天' ? localDate(stamp()) : '';
    return;
  }
  const {range, filter} = target.dataset;
  if (range && (current||view==='scripture-practice'||view==='memory-add')) {
    changeRange(range, target.value);
    render();
    if(current)await persist();
    return;
  }
  if (filter) {
    if (filter === 'journalProfile') journalFilters.profile = target.value;
    else if (filter === 'journalDate') journalFilters.date = target.value;
    render();
    app.querySelector<HTMLElement>(`[data-filter="${filter}"]`)?.focus({preventScroll: true});
    return;
  }
  if (!(target instanceof HTMLInputElement) || target.id !== 'import-file' || !target.files?.[0]) return;
  pendingImport = null;
  try {
    const raw = JSON.parse(await target.files[0].text());
    if (raw.schemaVersion !== 1 || !Array.isArray(raw.sessions) || !raw.sessions.every(isValidSession)) throw new Error('Invalid backup');
    const restored = raw.settings?.favorites ?? [];
    if (!Array.isArray(restored) || !restored.every(id => typeof id === 'string')) throw new Error('Invalid settings');
    const restoredDailyShelf=raw.settings?.dailyHomeShelf;
    if(restoredDailyShelf!==undefined&&(!Array.isArray(restoredDailyShelf)||!restoredDailyShelf.every(key=>typeof key==='string')))throw new Error('Invalid daily shelf settings');
    const restoredPersonalDevotionalSettings=raw.settings?.personalDevotionalSettings;
    if(restoredPersonalDevotionalSettings!==undefined&&(!restoredPersonalDevotionalSettings||typeof restoredPersonalDevotionalSettings!=='object'||Array.isArray(restoredPersonalDevotionalSettings)))throw new Error('Invalid devotional preference settings');
    const importedPrayers = raw.prayers === undefined ? [] : raw.prayers;
    if (!Array.isArray(importedPrayers) || !importedPrayers.every(isPrayer)) throw new Error('Invalid prayer records');
    const importedMemoryItems=raw.memoryItems===undefined?[]:raw.memoryItems, importedMemoryReviews=raw.memoryReviews===undefined?[]:raw.memoryReviews;
    if(!Array.isArray(importedMemoryItems)||!importedMemoryItems.every(isValidMemoryItem)||!Array.isArray(importedMemoryReviews)||!importedMemoryReviews.every(isValidMemoryReview))throw new Error('Invalid memory records');
    const monthly=raw.settings?.memoryMonthlySelection;
    if(monthly!==undefined&&(!monthly||typeof monthly.month!=='string'||!Array.isArray(monthly.ids)||!monthly.ids.every((id:unknown)=>typeof id==='string')))throw new Error('Invalid monthly selection');
    pendingImport = {sessions: raw.sessions, favorites: restored, prayers: importedPrayers,dailyHomeShelf:validDailyShelfKeys(restoredDailyShelf),personalDevotionalSettings:restoredPersonalDevotionalSettings===undefined?undefined:normalizePersonalDevotionalSettings(restoredPersonalDevotionalSettings),memoryItems:importedMemoryItems,memoryReviews:importedMemoryReviews,memoryMonthlySelection:monthly};
    if (backupOpen) render();
  } catch {
    if (backupOpen) render();
    alert('无法读取此备份。请选择昼夜思想支持的 JSON 备份文件。');
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && current) void persist();
  if (document.visibilityState === 'visible') void syncWakeLock();
});
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // A prayer form isn't persisted until submit; blurring the field isn't a save.
  const markEditing = (event: Event) => {
    (event.target as Element)?.closest('form[data-prayer-form]')?.setAttribute('data-unsaved', '');
  };
  app.addEventListener('input', markEditing);
  app.addEventListener('change', markEditing);
  watchUpdates(navigator.serviceWorker, document, window, () =>
    view !== 'session' && !sessionDirty && !pendingSave && !busy && !prayerSaving && !backupOpen &&
    !app.querySelector('form[data-unsaved]'));
}
cloud = createCloud(user => void switchAccount(user?.uid ?? null, user?.email ?? ''), message => {
  cloudError = message;
  if (view === 'settings') render();
});
if (!cloud) void load();

type CompatibleMethodOption={profile:Profile;preset?:Preset};
function methodOptionKey(option:CompatibleMethodOption) { return `${option.profile.id}|${option.preset?.id??''}`; }
function compatibleMethodsForReferences(scriptureRefs:string[]):CompatibleMethodOption[] {
  if(!scriptureRefs.length)return [];
  const entry={scriptureRefs};
  return profiles.flatMap(profile=>{
    const variants:(Preset|undefined)[]=profile.presets?.length?profile.presets:[undefined];
    return variants.filter(preset=>{
      const psalmsOnly=profile.psalmsOnly||(profile.id==='keller-daily-prayer'&&preset?.id==='evening');
      return dailyEntryReferencesAllowed(entry,dailySourcePolicy(profile,preset?.id),psalmsOnly,reference=>{
        const range=parseReference(reference),valid=rangeIsValid(range);
        return {valid,isPsalm:valid&&bibleBooks[range!.start!.book]?.name==='诗篇'};
      });
    }).map(preset=>({profile,preset}));
  });
}
function dailyMethodsForEntry(entry:DailyDevotionalEntry) { return compatibleMethodsForReferences(entry.scriptureRefs); }
function methodsForScriptureRange(range:PassageRange) {
  return rangeIsValid(range)?compatibleMethodsForReferences([formatReference(range)]):[];
}
function preferredMethodKey(options:CompatibleMethodOption[]) {
  const choice=commonMethodChoice();
  return choice&&options.some(option=>option.profile.id===choice.profile.id&&(option.preset?.id??'')===(choice.preset?.id??''))
    ?`${choice.profile.id}|${choice.preset?.id??''}`:'';
}
function methodOptionsMarkup(options:CompatibleMethodOption[],selectedKey:string,placeholder='选择灵修方法') {
  const renderOption=(option:CompatibleMethodOption)=>`<option value="${esc(methodOptionKey(option))}" ${methodOptionKey(option)===selectedKey?'selected':''}>${esc(option.profile.title)}${option.preset?` · ${esc(option.preset.title)}`:''} · ${esc(scriptureHint(option.profile))}</option>`;
  const groups=methodCategories.map(section=>{
    const ids:readonly string[]=section.ids;
    const items=options.filter(option=>ids.includes(option.profile.id));
    return items.length?`<optgroup label="${esc(section.title)}">${items.map(renderOption).join('')}</optgroup>`:'';
  }).join('');
  const free=options.filter(option=>option.profile.id===freeDevotionId);
  const ungrouped=options.filter(option=>option.profile.id!==freeDevotionId&&!methodCategories.some(section=>(section.ids as readonly string[]).includes(option.profile.id)));
  return `<option value="">${esc(placeholder)}</option>${groups}${free.length?`<optgroup label="自由灵修">${free.map(renderOption).join('')}</optgroup>`:''}${ungrouped.map(renderOption).join('')}`;
}
function dailySourceDetail(){
  const source=dailySources.find(item=>view==='daily-'+item.id);
  if(!source)return library();
  const slot=source.slots?.find(item=>item.id===devotionalSlot)||source.slots?.[0];
  const entry=sourceEntryForDate(source.id,devotionalDay,slot?.id);
  const methods=entry?dailyMethodsForEntry(entry):[];
  const reading=entry?{source,entry,day:devotionalDay,slot:slot?.id}:undefined;
  const preferred=compatibleCommonMethod(reading);
  const options=methodOptionsMarkup(methods,preferred?`${preferred.profile.id}|${preferred.preset?.id??''}`:'');
  const practice=entry
    ?'<section class="daily-practice-entry"><h2>进一步默想与祷告</h2>'+(methods.length
      ?(preferred?'<p class="daily-practice-hint">已选中常用方法，可按需要切换。</p>':'')+'<div class="daily-practice-controls"><label>选择灵修方法<select data-daily-method>'+options+'</select></label><button class="dark-button daily-method-start" data-action="start-daily" '+(preferred?'':'disabled')+'>开始操练 →</button></div>'
      :'<p>当前经文没有与之适配的灵修方法。</p>')+'</section>'
    :'';
  const slots=source.slots?.length
    ?'<div class="daily-slot-switch" role="group" aria-label="选择阅读时段">'+source.slots.map(item=>'<button type="button" data-devotional-slot="'+item.id+'" aria-pressed="'+(item.id===slot?.id)+'">'+esc(item.label)+'</button>').join('')+'</div>'
    :'';
  const references=entry
    ?'<p class="devotional-references"><span>经文引用</span>'+entry.scriptureRefs.map(ref=>'<b>'+esc(ref)+(rangeIsValid(parseReference(ref))?'':' · 当前本地经文文本无法解析此引用，请手动核对')+'</b>').join('')+'</p>'
    :'<p class="daily-empty">该日期没有此书索引条目；没有索引时不会替换成其他日期的经文。</p>';
  const devotional=source.contentAsset&&entry
    ?'<details class="devotional-reading" data-daily-reading="'+esc(source.id+':'+entry.date+(slot?':'+slot.id:''))+'" open><summary>灵修正文</summary><div class="devotional-reading-content"><p>正文保存在随应用打包的离线资料中。</p></div></details>'
    :'';
  const title=entry?.title?'<h2 class="daily-entry-title">'+esc(entry.title)+'</h2>':'';
  return '<div class="method-detail-top"><button class="back-link" data-action="back-to-library">← 灵修资源</button></div>'
    +header('每日灵修',source.title,source.author)
    +'<section class="daily-source-detail"><p>'+esc(source.description)+'</p>'
    +(source.bookUrl?'<p><a href="'+esc(source.bookUrl)+'" target="_blank" rel="noreferrer">查看出版社版本与完整文本 ↗</a></p>':'')
    +slots+'<label class="daily-date-label">日期<input type="date" data-daily-date value="'+esc(devotionalDay)+'"></label>'
    +title+references+(entry?dailyPassageMarkup(entry):'')+devotional+practice+'</section>';
}
