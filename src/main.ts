/// <reference types="vite/client" />
import './style.css';
import './reading.css';
import { chapters } from './chapter';
import { esc } from './html';
import { prayerDateLabel, isFrequency, isPrayer, mergePrayers, managePrayers, dailyPrayers, todayItems, toggleDay, type Prayer } from './prayers';
let prayers: Prayer[] = [];
import { methodTags, profiles, type Profile, type Preset, type Step, type FullExample } from './profiles';

type BibleBook = {name:string; chapters:string[][]};
type PassagePoint = {book:number; chapter:number; verse:number};
type PassageRange = {start?:PassagePoint; end?:PassagePoint};
type Session = { id: string; passageRange?:PassageRange; showAllPrompts?:boolean; createdAt: string; completedAt?:string; updatedAt: string; title: string; profileId: string; profileTitle: string; profileVersion: number; profileLayout: 'ordered'|'open'|'free'; scriptureRequirement: 'required'|'optional'; scripture: string; passageText: string; notes: Record<string,string>; status: 'draft'|'saved'; promptSnapshot: Step[]; originalId?: string; presetId?: string; presetTitle?: string; profileDescription?: string; profileUsage?: string; manualScripture?: boolean };
let bibleBooks:BibleBook[]=[];
let bibleLoadError='';
const app = document.querySelector<HTMLDivElement>('#app')!;
const mobileNavRoot = document.createElement('nav');
mobileNavRoot.className = 'mobile-nav';
mobileNavRoot.setAttribute('aria-label', '主要导航');
document.body.append(mobileNavRoot);
let view = 'home', chosenProfile: Profile|null = null, current: Session|null = null, journal: Session[] = [], storageError = '', pendingImport: {sessions: Session[]; favorites: string[]; prayers:Prayer[]}|null = null, focused = false;
let backupOpen = false;
let bookOpenedAt = 0;
let openExample: { profileId: string; exampleId: string } | null = null;
let showLake = false;
let endedSession: Session|null = null;
let sessionReturn = 'practices';
let sessionDirty = false;
let pendingSave: Promise<boolean>|undefined;
let favorites = new Set<string>();
const selectedMethodTags = new Set<string>();
const journalFilters = { profile: '', date: '' };
let prayerReturn: 'journal' | 'today-prayer' = 'journal';
let prayerDay = '';
let prayerSaving = false;
let journalPanel: 'notes' | 'prayers' = 'notes';
let openDeleteId: string|null = null;
let lastChapter: number|undefined;
let theme: 'light'|'dark' = 'light';
let largeText = false;
let lastBackupAt = '';
let backupReminderDismissed = false;
let storagePersistence: 'granted'|'not-granted'|'unsupported' = 'unsupported';
let wakeLock: WakeLockSentinel|null = null;
const today = new Date();
let calendarYear = today.getFullYear(), calendarMonth = today.getMonth(), calendarDay = localDate(today.toISOString());
let filtersOpen = false;
const selectedActivities = new Set<string>(), selectedFocus = new Set<string>(), selectedScope = new Set<string>();
function profileScope(p:Profile):string { if (['muller-morning-devotion','keller-daily-prayer','free-devotion'].includes(p.id)) return '综合灵修'; if (['luther-fourfold','augustine-prayer','owen-scripture-meditation','owen-killing-sin','keller-daily-examination'].includes(p.id)) return '多项操练'; return '单项操练'; }
type MethodReturn = {view: string; anchor: string; scroll: number};
let methodReturn: MethodReturn|null = null;
const uid = () => crypto.randomUUID();
const dbPromise = new Promise<IDBDatabase>((resolve,reject)=>{ const req=indexedDB.open('jing-shi-local',1); req.onupgradeneeded=()=>{ const db=req.result; db.createObjectStore('sessions',{keyPath:'id'}); db.createObjectStore('settings',{keyPath:'id'}); }; req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error); });
async function allSessions():Promise<Session[]>{const db=await dbPromise; return new Promise((res,rej)=>{const q=db.transaction('sessions').objectStore('sessions').getAll();q.onsuccess=()=>res(q.result as Session[]);q.onerror=()=>rej(q.error);});}
async function saveSession(s:Session){try{const db=await dbPromise; await new Promise<void>((res,rej)=>{const tx=db.transaction('sessions','readwrite');tx.objectStore('sessions').put(s);tx.oncomplete=()=>res();tx.onabort=()=>rej(tx.error);});storageError='';}catch(e){storageError='本地保存失败，请先复制笔记并导出备份。';throw e;}}
async function load(){
  try {
    await refreshJournal();
    favorites = await readFavorites();
    prayers = (await readSetting<{items:Prayer[]}>('prayers'))?.items ?? [];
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
  } catch { storageError='无法读取本地存储。请检查浏览器存储权限。'; }try{const response=await fetch('./bible/cuvs.json');if(!response.ok)throw new Error('本地文件读取失败');const data=await response.json();bibleBooks=data.books as BibleBook[];}catch{bibleLoadError='请重新加载应用，或检查本地和合本数据文件。';}render();}
const stamp=()=>new Date().toISOString();
const iconPaths: Record<string,string> = {home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',library:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',practices:'<path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/>',journal:'<path d="M8 3H5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3"/><path d="M8 3h8v4H8zM8 12h8M8 16h8"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'};
function icon(name:string){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;}
const sections = [['home','今日'],['library','资源'],['practices','方法'],['journal','笔记']];
function navButtons(){const active=view==='prayer-management'?(prayerReturn==='journal'?'journal':'home'):view==='today-prayer'?'home':view.startsWith('chapter-')||view.startsWith('book-')?'library':view.startsWith('method-')?'practices':['session','ended'].includes(view)?'journal':view;return sections.map(([id,label])=>`<button class="nav-item ${id===active?'on':''}" data-view="${id}"><span class="nav-glyph">${icon(id)}</span>${label}</button>`).join('');}
function nav(){return `<aside class="rail"><button class="brand" data-view="home"><img class="brand-mark" src="./images/day-night-192.png" width="36" height="36" alt=""><span>昼夜思想<small>我的灵修指引</small></span></button><nav>${navButtons()}</nav><div class="rail-bottom"><div class="privacy"><span class="lock">⌑</span><div><b>只保存在此设备</b><small>操练记录不会上传或同步</small></div></div></div></aside>`;}
function header(kicker:string,title:string,sub='',action=''){return `<div class="page-head"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${action ? `<button class="round-action" aria-label="备份与恢复" data-action="backup">${action}</button>` : ''}</div>`}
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
    const duePrayers = todayItems(prayers, day);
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
  return `<section class="calendar-panel"><div class="calendar-head"><h2>灵修日历</h2><div><button data-calendar="prev" aria-label="上个月">‹</button><strong>${calendarYear}年${calendarMonth+1}月</strong><button data-calendar="next" aria-label="下个月">›</button></div></div>
    <div class="calendar-weekdays">${['一','二','三','四','五','六','日'].map(x=>`<span>${x}</span>`).join('')}</div>
    <div class="calendar-grid">${Array(offset).fill('<span></span>').join('')}${cells.join('')}</div>
    <div class="calendar-footer"><span><span class="calendar-legend-group">灵修 <i class="legend-dot draft"></i><i class="legend-dot saved"></i></span><span class="calendar-legend-group">祷告 <i class="legend-dot prayed-draft"></i><i class="legend-dot prayed"></i></span></span><button class="calendar-today" data-calendar="today">回到今天</button></div>
    </section>`;
}
function home() {
  const draft = journal.find(s => s.status === 'draft');
  const day = localDate(stamp());
  const done = journal.some(s => s.status === 'saved' && localDate(s.completedAt ?? s.createdAt) === day);
  const devotionAction = draft ? `data-open="${esc(draft.id)}"` : 'data-action="choose" data-reset-method-tags';
  const entry = (action:string, title:string, detail:string, primary:boolean) => `<button class="routine-entry${primary ? ' primary' : ''}" ${action}><span>${title}</span>${detail ? `<small>${esc(detail)}</small>` : ''}<span class="routine-arrow" aria-hidden="true">→</span></button>`;
  const devotion = entry(devotionAction, draft ? '继续灵修' : '开始灵修', draft ? draft.profileTitle : done ? '今日灵修已完成' : '', !done);
  const prayerCount = todayItems(prayers, day).length;
  const prayerDone = todayItems(prayers, day).filter(p=>p.days.includes(day)).length;
  const prayer = entry('data-view="today-prayer"', prayerDone ? `继续祷告 · ${prayerDone}/${prayerCount}` : '开始祷告', prayerCount ? `${prayerCount} 项祷告事项` : '', done && prayerDone > 0);
  const savedMethods = profiles.filter(p => favorites.has(p.id));
  const lastRead = chapters.find(chapter => chapter.number === lastChapter);
  const date = new Intl.DateTimeFormat('zh-CN', {month: 'long', day: 'numeric', weekday: 'long'}).format(new Date());
  return `<div class="home-heading">${header(date, '昼夜思想')}<button class="settings-trigger" data-action="settings" aria-label="设置">${icon('settings')}</button></div>
    <div class="home-hero"><div class="hero-copy">
      <blockquote class="home-verse">惟喜爱耶和华的律法，昼夜思想，这人便为有福！</blockquote>
      <p class="hero-reference">诗篇 1:2</p>
    </div></div>
    <div class="home-paths">
      <section class="home-start">
        <h2>今日安排</h2>
        <div class="routine-list">${done ? prayer + devotion : devotion + prayer}</div>
      </section>
    </div>
    ${calendar()}
    ${savedMethods.length ? `<section class="home-favorites"><h2>收藏的方法</h2><ul>${savedMethods.map(p=>`<li><button data-method-open="${p.id}">${esc(p.title)} <span>→</span></button></li>`).join('')}</ul></section>`:''}
    ${lastRead ? `<section class="home-read">
        <h2>${lastRead ? '上次阅读' : '灵修资源'}</h2>
        <button class="home-reading-link" data-chapter="${lastRead.number}">
          <small>《祷告》 · 第${lastRead.number}章</small>
          <span>${esc(lastRead.title)} →</span>
        </button></section>`:''}`;
}
const resourceBooks=[{id:'keller-prayer',title:'祷告',cover:'./images/keller-prayer.jpg',author:'Timothy Keller',englishTitle:'Prayer: Experiencing Awe and Intimacy with God',description:'本书从祷告的必要与本质谈起，继而借历代教会的祷告传统和主祷文，讨论祷告如何成为与神交谈、经历神的途径；后续章节转向默想经文、寻求神的同在与日常祷告操练。',chapters}];
function library(){return `${header('书籍','灵修资源')}<section class="book-catalog">${resourceBooks.map(book=>`<article class="resource-feature"><img class="resource-cover" src="${book.cover}" width="298" height="450" alt="《${book.title}》英文版封面"><div class="resource-info"><h2>${book.englishTitle.replace(' Awe and Intimacy','<br>Awe and Intimacy')}</h2><p class="resource-author">${book.author} · 《${book.title}》</p><p class="resource-description">${book.description}</p></div><button class="resource-card-hitbox" data-book-open="${book.id}" aria-label="打开《${book.title}》目录"></button></article>`).join('')}</section>`;}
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

function practices() {
  const matching = profiles.map(profile => ({profile, tags: methodTags(profile)})).filter(({profile}) =>
    (!selectedActivities.size || profile.activities.some(tag=>selectedActivities.has(tag))) &&
    (!selectedFocus.size || profile.focus.some(tag=>selectedFocus.has(tag))) &&
    (!selectedScope.size || selectedScope.has(profileScope(profile))));
  const chips=(name:string,values:string[],selected:Set<string>)=>`<div class="filter-group"><h3>${name}</h3><div class="method-filter-options">${values.map(tag=>`<button data-filter-kind="${name}" data-filter-value="${tag}" aria-pressed="${selected.has(tag)}">${tag}</button>`).join('')}</div></div>`;
  const activeChips = ([['活动',selectedActivities],['主题',selectedFocus],['范围',selectedScope]] as const)
    .flatMap(([kind, values]) => [...values].map(tag => `<button data-filter-kind="${kind}" data-filter-value="${esc(tag)}" aria-label="移除${kind}筛选：${esc(tag)}">${esc(tag)} ×</button>`)).join('');
  return header('方法库', '灵修方法','学习历代信徒亲近神的操练方法。') + `
    <img class="editorial-banner" src="./images/path.jpg" alt="">
    <div class="catalog-controls"><button class="outline-button" data-action="toggle-filters" aria-expanded="${filtersOpen}">筛选</button>${activeChips && !filtersOpen ? `<div class="method-filter-options" aria-label="已选筛选">${activeChips}</div>` : ''}</div>
    ${filtersOpen?`<div class="filter-drawer">${chips('活动',[...new Set(profiles.flatMap(p=>p.activities))].filter(tag=>tag!=='安静默观'),selectedActivities)}${chips('主题',[...new Set(profiles.flatMap(p=>p.focus))],selectedFocus)}${chips('范围',['单项操练','多项操练','综合灵修'],selectedScope)}<button class="text-button" data-action="reset-filters">重置筛选</button></div>`:''}
    <p class="filter-count" aria-live="polite">${matching.length} 种方法</p>
    ${matching.length ? `<section class="method-catalog">${matching.map(({profile: p}) => `
      <article class="method-card">
        <button class="method-card-main" data-method-open="${p.id}">
          <span class="method-card-title">${p.title}<span aria-hidden="true">→</span></span>
          <span class="method-card-description">${p.description}</span>
        </button>
      </article>`).join('')}</section>` : '<p class="filter-count">没有符合条件的方法。</p>'}`;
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
      <p class="method-detail-description">${esc(p.description)}</p>
      <div class="method-card-tags detail-tags" aria-label="方法标签">${[...p.activities.filter(tag=>tag!=='安静默观'),...p.focus,profileScope(p)].map(tag => `<span>${esc(tag)}</span>`).join('')}</div>
      <section class="method-how"><h2>如何使用</h2><p>${p.scripture==='required'?'先选择经文。':'经文可选。'}${p.layout==='ordered'?'大纲按顺序排列，可按需要停留或跳过。':'各主题可以自由选用，无须依次完成。'}记录也是可选的。</p>${p.usage?`<p>${esc(p.usage)}</p>`:''}</section>
      <section class="method-detail-guide">
        <h2>方法大纲</h2>
        ${outlineStyle === 'cycle' ? '<p class="outline-cycle">读经 ⇄ 默想 ⇄ 祷告</p>' : ''}
        ${p.steps.length || p.presets ? guides.map(guide => `<section class="guide">
          ${p.presets ? `<div class="preset-heading"><h3>${guide.title}</h3>${startButton(guide)}</div>` : ''}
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
      <div class="method-actions">${p.presets ? '' : startButton()}${favoriteButton(p)}</div>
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

function localDate(stamp: string) {
  const date = new Date(stamp);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-');
}

function journalPage() {
  const heading = `${header('个人记录', journalPanel === 'notes' ? '灵修笔记' : '祷告清单')}
    ${journalPanel === 'notes' ? '<img class="editorial-banner" src="./images/notebook.jpg" alt="">' : ''}
    <nav class="journal-sections" aria-label="个人资料">
      <button data-journal-panel="notes" aria-pressed="${journalPanel === 'notes'}">灵修笔记</button>
      <button data-journal-panel="prayers" aria-pressed="${journalPanel === 'prayers'}">祷告清单</button>
    </nav>`;
  if (journalPanel === 'prayers') return heading + '<h2>今日清单</h2>' + dailyPrayers(prayers, localDate(stamp()));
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
    ${backupItemCount >= 7 && !lastBackupAt && !backupReminderDismissed ? `<div class="backup-nudge" role="status"><p>你的记录只保存在这台设备上，已有 ${savedCount} 段已保存的操练和 ${activePrayerCount} 项祷告事项还没有导出过备份。</p><div><button class="dark-button" data-action="backup">导出备份</button><button class="text-button" data-action="dismiss-backup-reminder">不再提醒</button></div></div>` : ''}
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
              <span>${esc(s.scripture || '未选经文')} · ${s.status === 'draft' ? '未完成' : '已完成'}</span>
              ${sessionPreview(s)?`<span class="journal-preview">${esc(sessionPreview(s))}</span>`:''}
            </button>
            <div class="journal-more"><button class="delete-one" data-more="${esc(s.id)}" aria-label="更多操作">···</button>${openDeleteId===s.id?`<button class="journal-delete" data-delete="${esc(s.id)}">删除笔记</button>`:''}</div>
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
  const match=reference.trim().match(/^(.+?)\s+(\d+):(\d+)(?:\s*[–—-]\s*(.+))?$/);if(!match)return;
  const book=bibleBooks.findIndex(item=>item.name===match[1]);if(book<0)return;
  const start={book,chapter:Number(match[2]),verse:Number(match[3])};let end={...start};const tail=match[4];
  if(tail){let m=tail.match(/^(\d+)$/);if(m)end.verse=Number(m[1]);else if((m=tail.match(/^(\d+):(\d+)$/))){end.chapter=Number(m[1]);end.verse=Number(m[2]);}else if((m=tail.match(/^(.+?)\s+(\d+):(\d+)$/))){const endBook=bibleBooks.findIndex(item=>item.name===m![1]);if(endBook<0)return;end={book:endBook,chapter:Number(m[2]),verse:Number(m[3])};}else return;}
  return {start,end};
}
function formatReference(range:PassageRange|undefined){if(!range?.start||!range.end)return '';const a=range.start,b=range.end;const start=`${bibleBooks[a.book]?.name||''} ${a.chapter}:${a.verse}`;if(comparePoints(a,b)===0)return start;if(a.book===b.book&&a.chapter===b.chapter)return `${start}–${b.verse}`;if(a.book===b.book)return `${start}–${b.chapter}:${b.verse}`;return `${start}–${bibleBooks[b.book]?.name||''} ${b.chapter}:${b.verse}`;}
function versesInRange(range:PassageRange|undefined){if(!rangeIsValid(range))return [];const out:{verse:number;text:string}[]=[];for(let bi=range.start.book;bi<=range.end.book;bi++){const book=bibleBooks[bi];const firstChapter=bi===range.start.book?range.start.chapter:1;const lastChapter=bi===range.end.book?range.end.chapter:book.chapters.length;for(let ci=firstChapter;ci<=lastChapter;ci++){const verses=book.chapters[ci-1];const firstVerse=bi===range.start.book&&ci===range.start.chapter?range.start.verse:1;const lastVerse=bi===range.end.book&&ci===range.end.chapter?range.end.verse:verses.length;for(let vi=firstVerse;vi<=lastVerse;vi++)out.push({verse:vi,text:verses[vi-1]});}}return out;}
function passageText(range: PassageRange|undefined) {
  return versesInRange(range).map(v => `${v.verse} ${v.text}`).join('\n');
}
function quoteMarkup(range: PassageRange|undefined, savedText: string) {
  if (!savedText) return '';
  if (!range || savedText !== passageText(range)) return esc(savedText).replace(/\n/g, '<br>');
  return versesInRange(range).map(v => `<span class="verse-line"><sup>${v.verse}</sup>${esc(v.text)}</span>`).join(' ');
}
function selectOptions(options:{value:string;label:string}[],selected:string,placeholder:string,disabled=false){return `<option value="">${placeholder}</option>${options.map(o=>`<option value="${esc(o.value)}" ${o.value===selected?'selected':''}>${esc(o.label)}</option>`).join('')}`;}
function rangePointFields(side:'start'|'end',label:string,point:PassagePoint|undefined){const book=point?bibleBooks[point.book]:undefined;const chapter=point?book?.chapters[point.chapter-1]:undefined;return `<fieldset class="range-point"><legend>${label}</legend><label>${label}书卷<select data-range="${side}-book" aria-label="${label}书卷">${selectOptions(bibleBooks.map((b,i)=>({value:String(i),label:b.name})).filter(b=>!chosenProfile?.psalmsOnly||b.label==='诗篇'),point?String(point.book):'','选择书卷')}</select></label><label>章<select data-range="${side}-chapter" aria-label="${label}章" ${book?'':'disabled'}>${selectOptions(book?.chapters.map((_,i)=>({value:String(i+1),label:String(i+1)}))||[],point?String(point.chapter):'','章',!book)}</select></label><label>节<select data-range="${side}-verse" aria-label="${label}节" ${chapter?'':'disabled'}>${selectOptions(chapter?.map((_,i)=>({value:String(i+1),label:String(i+1)}))||[],point?String(point.verse):'','节',!chapter)}</select></label></fieldset>`;}
function scriptureForm() {
  if (!current || !chosenProfile) return '';
  const s = current;
  const p = chosenProfile;
  const ref = s.scripture;
  const quote = quoteMarkup(s.passageRange, s.passageText);
  const translation = s.manualScripture ? '自行输入' : '和合本（简体）';
  if (focused) return quote ? `<section class="focus-scripture">
    <div class="eyebrow">${esc(ref)} · ${translation}</div><blockquote class="scripture-quote">${quote}</blockquote>
  </section>` : '';
  return `<section class="scripture-step">
    <div class="section-label">${p.scripture === 'required' ? '选择经文范围' : '经文（可选）'}</div>
    ${p.allowManualScripture || s.manualScripture ? `<button class="outline-button scripture-mode" data-action="scripture-mode">
      ${s.manualScripture ? '改选本地经文' : '自行输入经文'}</button>` : ''}
    ${s.manualScripture ? `<div class="manual-scripture">
      <label>经文出处（可选）<input class="text-input" id="manual-reference" value="${esc(ref)}"></label>
      <label>经文原文<textarea class="text-area" id="manual-passage">${esc(s.passageText)}</textarea></label>
    </div>` : `
      <p class="translation-credit">${p.psalmsOnly ? '请选择诗篇或其中数节。' : '选择起止书卷、章和节。'}经文按和合本简体字在本地显示。</p>
      <div class="passage-range-picker">${rangePointFields('start','起始',s.passageRange?.start)}
        ${rangePointFields('end','结束',s.passageRange?.end)}</div>
      ${ref || s.passageRange ? '<button class="text-button scripture-mode" data-action="clear-scripture">清除所选经文</button>' : ''}
      ${bibleLoadError ? `<p class="passage-error">${esc(bibleLoadError)}</p>` : ''}
      ${s.passageRange?.start && s.passageRange.end && !rangeIsValid(s.passageRange) && !s.passageText
        ? '<p class="passage-error">请选择有效范围，结束位置应在起始位置或之后。</p>' : ''}
      ${quote ? `<figure class="passage-preview"><figcaption><b>${esc(ref)}</b><span>${translation}</span></figcaption>
        <blockquote class="scripture-quote">${quote}</blockquote></figure>` : ''}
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
      <span class="save-status" role="status">${storageError ? esc(storageError) : (sessionDirty ? '正在保存…' : '已在此设备自动保存')}</span>
    </div>
  </div>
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
      <p>记录已保存在此设备。</p>
      <div class="method-actions">
        <button class="dark-button" data-view="today-prayer">接着祷告 →</button>
        <button class="outline-button" data-open="${esc(endedSession.id)}">查看记录</button>
        <button class="text-button" data-view="home">返回今日</button>
      </div>
    </section>`;
}

function render() {
  const day = localDate(stamp());
  const content = view === 'home' ? home()
    : view === 'prayer-management' ? header('祷告事项', '全部祷告事项') + managePrayers(prayers, day)
    : view === 'today-prayer' ? header('每日操练', '祷告') + dailyPrayers(prayers, prayerDay || day)
    : view === 'settings' ? `${header('本机设置','设置')}<section class="settings-page"><h2>外观</h2><div class="settings-row"><span>夜间模式</span><button class="outline-button" data-action="toggle-theme" aria-pressed="${theme === 'dark'}">${theme === 'dark' ? '已开启' : '已关闭'}</button></div><div class="settings-row"><span>大字号</span><button class="outline-button" data-action="toggle-text-size" aria-pressed="${largeText}">${largeText ? '已开启' : '已关闭'}</button></div><h2>数据与备份</h2><p>灵修笔记只保存在此设备。请定期导出备份。</p><button class="dark-button" data-action="backup">备份与恢复 →</button></section>`
    : view === 'library' ? library()
    : view.startsWith('book-') ? bookDetail()
    : view === 'practices' ? practices()
    : view.startsWith('method-') ? methodDetail()
    : view === 'journal' ? journalPage()
    : view === 'session' ? sessionPage()
    : view === 'ended' ? endedPage() : chapterPage();
  app.innerHTML = `<div class="app-shell">${nav()}
    <main class="main ${view === 'session' && focused ? 'focus-mode' : ''}">${content}</main>
    ${backupOpen ? backupModal() : ''}${openExample ? exampleModal() : ''}
  </div>`;
  mobileNavRoot.innerHTML = navButtons();
  void syncWakeLock();
}

function navigate(destination: string, returnTo: MethodReturn|null = null) {
  if (destination === 'prayer-management') prayerReturn = view === 'today-prayer' ? view : 'journal';
  if (destination === 'journal') journalPanel = view === 'prayer-management' && prayerReturn === 'journal' ? 'prayers' : 'notes';
  view = destination;
  if (destination === 'today-prayer' && !prayerDay) prayerDay = localDate(stamp());
  methodReturn = returnTo;
  current = null;
  chosenProfile = null;
  focused = false;
  render();
  window.scrollTo(0, 0);
}

async function start(profile: Profile, preset?: Preset) {
  chosenProfile = preset ? {...profile, steps: preset.steps} : profile;
  focused = false;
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
  sessionReturn = 'journal';
  view = 'session';
  focused = false;
  render();
  window.scrollTo(0, 0);
}
async function refreshJournal() {
  journal = (await allSessions()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function transactionComplete(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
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
    <p>JSON 文件包含此设备上的全部灵修笔记、草稿（含所选经文）、祷告事项（含祷告日期）和收藏的方法。可在这台或另一台设备上选择该文件来恢复。</p>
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
      <span>文件含 ${pendingImport.sessions.length} 段记录、${pendingImport.prayers.length} 个祷告事项、${pendingImport.favorites.length} 项收藏。相同记录会跳过；同 ID、不同内容的记录会各自保留。</span>
      <button class="dark-button" data-action="confirm-import">确认导入</button>
    </div>` : ''}
    <div class="storage-note">${storagePersistence === 'granted' ? '浏览器已标记此站点数据为持久存储。' : storagePersistence === 'not-granted' ? '浏览器未授予持久存储；定期导出 JSON 备份可避免本机数据清理后无法恢复。' : '此浏览器未提供持久存储状态；定期导出 JSON 备份可避免本机数据清理后无法恢复。'}${storageError ? `<p role="alert">${esc(storageError)}</p>` : ''}</div>
    <button class="text-button danger" data-action="delete-all">删除此设备上的全部笔记</button>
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
    && (s.passageRange === undefined || isPassageRange(s.passageRange))
    && (s.status === 'draft' || s.status === 'saved')
    && [s.originalId, s.presetId, s.presetTitle, s.profileDescription, s.profileUsage].every(
      field => field === undefined || typeof field === 'string')
    && [s.showAllPrompts, s.manualScripture].every(field => field === undefined || typeof field === 'boolean')
    && !!s.notes && typeof s.notes === 'object' && !Array.isArray(s.notes)
    && Object.values(s.notes).every(note => typeof note === 'string')
    && Array.isArray(s.promptSnapshot) && s.promptSnapshot.every(isValidStep);
}

function exportJSON() {
  download(`jingshi-backup-${localDate(stamp())}.json`, JSON.stringify({
    schemaVersion: 1, exportedAt: stamp(), sessions: journal, prayers, settings: {favorites: [...favorites]}
  }, null, 2), 'application/json');
}

function exportMD() {
  const text = journal.map(s => `# ${s.title || s.profileTitle}

- 日期：${new Date(s.createdAt).toLocaleString('zh-CN')}
- 方法：${s.profileTitle}（版本 ${s.profileVersion}）
${s.presetTitle ? `- 方案：${s.presetTitle}\n` : ''}- 经文：${s.scripture || (s.manualScripture ? '自行输入' : '未选')}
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
  const tx = db.transaction(['sessions', 'settings'], 'readwrite');
  const completed = transactionComplete(tx);
  const store = tx.objectStore('sessions');
  const settings = tx.objectStore('settings');
  const readSessions = store.getAll();
  const readSettings = settings.get('favorites');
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
      ids.add(item.id);
      versions.add(version);
      known.set(root, versions);
    }
  };
  let mergedPrayers:Prayer[] = [];
  const readPrayers = settings.get('prayers');
  readPrayers.onsuccess = () => {
    mergedPrayers = mergePrayers(readPrayers.result?.items ?? [], backup.prayers);
    settings.put({id:'prayers', items:mergedPrayers});
  };
  readSettings.onsuccess = () => {
    for (const id of readSettings.result?.ids ?? []) restoredFavorites.add(id);
    settings.put({id: 'favorites', ids: [...restoredFavorites]});
  };
  await completed;
  prayers = mergedPrayers;
  favorites = restoredFavorites;
  pendingImport = null;
  backupOpen = false;
  await refreshJournal();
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
      if (!sessionDirty) updateStatus('已在此设备自动保存');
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

async function updatePrayers(change:(items:Prayer[]) => Prayer[]) {
  const db = await dbPromise;
  const tx = db.transaction('settings', 'readwrite');
  const store = tx.objectStore('settings');
  const request = store.get('prayers');
  let next:Prayer[] = [];
  request.onsuccess = () => { next = change(request.result?.items ?? []); store.put({id:'prayers', items:next}); };
  await transactionComplete(tx);
  prayers = next;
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
  busy = true;
  try {
    await updatePrayers(items => id ? items.map(p => p.id === id ? {...p, title, frequency, until} : p) : [...items, {id:uid(),title,frequency,until,days:[],archived:false}]);
    render();
  } catch { alert('事项未保存，请检查本机存储后再试。'); } finally { busy = false; }
});

async function handleClick(el: HTMLElement) {
  const {prayerMark, prayerArchive, prayerDelete} = el.dataset;
  if (prayerMark || prayerArchive || prayerDelete) {
    if (prayerDelete && !confirm('永久删除此事项和它的祷告记录？')) return;
    const day = prayerDay || localDate(stamp());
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
    resourceChapter, resourceAnchor, chapter, methodTag, journalPanel: panel, favorite, delete: deleteId, more, calendar, calendarDay: day, prayerDate, filterKind, filterValue, exampleOpen, exampleStart } = el.dataset;
  if (prayerDate) { prayerDay = prayerDate; render(); return; }
  if (action === 'prayer-select-all') {
    const day = el.dataset.selectAllDay || prayerDay || localDate(stamp());
    const visibleIds = new Set([...todayItems(prayers, day), ...prayers.filter(p => p.archived && p.days.includes(day))].map(p => p.id));
    await updatePrayers(items => items.map(p => visibleIds.has(p.id) && !p.days.includes(day)
      ? {...p, days:toggleDay(p.days, day)}
      : p));
    render();
    return;
  }
  if (more) {openDeleteId=openDeleteId===more?null:more;render();return;}
  if (calendar) { if(calendar==='today'){const now=new Date();calendarYear=now.getFullYear();calendarMonth=now.getMonth();calendarDay=localDate(now.toISOString());}else{const next=new Date(calendarYear,calendarMonth+(calendar==='next'?1:-1),1);calendarYear=next.getFullYear();calendarMonth=next.getMonth();calendarDay=`${calendarYear}-${String(calendarMonth+1).padStart(2,'0')}-01`;}render();return; }
  if (day) {
    calendarDay = day;
    journalFilters.date = day;
    journalFilters.profile = '';
    openDeleteId = null;
    navigate('journal');
    return;
  }
  if (filterKind && filterValue) {const set=filterKind==='活动'?selectedActivities:filterKind==='主题'?selectedFocus:selectedScope;set.has(filterValue)?set.delete(filterValue):set.add(filterValue);render();return;}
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
    const next = await readFavorites();
    if (favorites.has(favorite)) next.delete(favorite);
    else next.add(favorite);
    const db = await dbPromise;
    const tx = db.transaction('settings', 'readwrite');
    tx.objectStore('settings').put({id: 'favorites', ids: [...next]});
    await transactionComplete(tx);
    favorites = next;
    const button = el as HTMLButtonElement;
    button.setAttribute('aria-pressed', String(favorites.has(favorite)));
    button.textContent = favorites.has(favorite) ? '★ 已收藏' : '☆ 收藏';
  }
  if (deleteId && confirm('删除这段笔记？此操作无法撤销。')) {
    const db = await dbPromise;
    const tx = db.transaction('sessions', 'readwrite');
    tx.objectStore('sessions').delete(deleteId);
    await transactionComplete(tx);
    await refreshJournal();
    render();
  }
  switch (action) {
    case 'settings': navigate('settings'); break;
    case 'toggle-filters': filtersOpen=!filtersOpen; render(); break;
    case 'reset-filters': selectedActivities.clear();selectedFocus.clear();selectedScope.clear();render();break;
    case 'return-to-checklist': navigate(prayerReturn); break;
    case 'choose':
      if (el.hasAttribute('data-reset-method-tags')) {selectedActivities.clear();selectedFocus.clear();selectedScope.clear();}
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
    case 'back': if (await persist()) navigate(sessionReturn); break;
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
      if (confirm('删除此设备上的全部灵修笔记？此操作无法撤销。')) {
        window.clearTimeout(saveTimer);
        const db = await dbPromise;
        const tx = db.transaction('sessions', 'readwrite');
        tx.objectStore('sessions').clear();
        await transactionComplete(tx);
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

function changeRange(field: string, value: string) {
  if (!current) return;
  const range = {...current.passageRange};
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
  current.passageRange = range.start || range.end ? range : undefined;
  current.scripture = formatReference(range);
  current.passageText = passageText(range);
  sessionDirty = true;
}

app.addEventListener('change', async event => {
  const target = event.target as HTMLInputElement | HTMLSelectElement;
  if (target instanceof HTMLInputElement && target.hasAttribute('data-prayer-mark')) {
    const day = prayerDay || localDate(stamp());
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
  if (target.hasAttribute('data-prayer-day')) { prayerDay = target.value || localDate(stamp()); render(); return; }
  if (target.name === 'frequency' && target.form?.hasAttribute('data-prayer-form')) {
    const date = target.form.querySelector<HTMLInputElement>('[name="until"]')!;
    target.form.querySelector('[data-date-label]')!.textContent = prayerDateLabel(target.value);
    date.required = target.value !== '每天';
    date.value = target.value === '当天' ? localDate(stamp()) : '';
    return;
  }
  const {range, filter} = target.dataset;
  if (range && current) {
    changeRange(range, target.value);
    render();
    await persist();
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
    const importedPrayers = raw.prayers === undefined ? [] : raw.prayers;
    if (!Array.isArray(importedPrayers) || !importedPrayers.every(isPrayer)) throw new Error('Invalid prayer records');
    pendingImport = {sessions: raw.sessions, favorites: restored, prayers: importedPrayers};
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
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
void load();
