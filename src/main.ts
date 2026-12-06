Warning: truncated output (original token count: 12452)
Total output lines: 888

/// <reference types="vite/client" />
import './style.css';
import './reading.css';
import { chapters } from './chapter';
import { esc } from './html';
import { methodTagRules, methodTags, profiles, type Profile, type Preset, type Step } from './profiles';

type BibleBook = {name:string; chapters:string[][]};
type PassagePoint = {book:number; chapter:number; verse:number};
type PassageRange = {start?:PassagePoint; end?:PassagePoint};
type Session = { id: string; passageRange?:PassageRange; showAllPrompts?:boolean; createdAt: string; updatedAt: string; title: string; profileId: string; profileTitle: string; profileVersion: number; profileLayout: 'ordered'|'open'|'free'; scriptureRequirement: 'required'|'optional'; scripture: string; passageText: string; notes: Record<string,string>; status: 'draft'|'saved'; promptSnapshot: Step[]; originalId?: string; presetId?: string; presetTitle?: string; profileDescription?: string; profileUsage?: string; manualScripture?: boolean };
let bibleBooks:BibleBook[]=[];
let bibleLoadError='';
const app = document.querySelector<HTMLDivElement>('#app')!;
let view = 'home', chosenProfile: Profile|null = null, current: Session|null = null, journal: Session[] = [], storageError = '', pendingImport: {sessions: Session[]; favorites: string[]}|null = null, focused = false;
let backupOpen = false;
let endedSession: Session|null = null;
let sessionReturn = 'practices';
let sessionDirty = false;
let pendingSave: Promise<boolean>|undefined;
let favorites = new Set<string>();
const selectedMethodTags = new Set<string>();
const journalFilters = { profile: '', date: '' };
let journalPanel: 'notes' | 'favorites' = 'notes';
let lastChapter: number|undefined;
type MethodReturn = {view: string; anchor: string; scroll: number};
let methodReturn: MethodReturn|null = null;
const uid = () => crypto.randomUUID();
const dbPromise = new Promise<IDBDatabase>((resolve,reject)=>{ const req=indexedDB.open('jing-shi-local',1); req.onupgradeneeded=()=>{ const db=req.result; db.createObjectStore('sessions',{keyPath:'id'}); db.createObjectStore('settings',{keyPath:'id'}); }; req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error); });
async function allSessions():Promise<Session[]>{const db=await dbPromise; return new Promise((res,rej)=>{const q=db.transaction('sessions').objectStore('sessions').getAll();q.onsuccess=()=>res(q.result as Session[]);q.onerror=()=>rej(q.error);});}
async function saveSession(s:Session){try{const db=await dbPromise; await new Promise<void>((res,rej)=>{const tx=db.transaction('sessions','readwrite');tx.objectStore('sessions').put(s);tx.oncomplete=()=>res();tx.onabort=()=>rej(tx.error);});storageError='';}catch(e){storageError='本地保存失败，请先复制笔记并导出备份。';throw e;}}
async function load(){try{await refreshJournal();favorites=await readFavorites();lastChapter=(await readSetting<{number: number}>('lastChapter'))?.number;}catch{storageError='无法读取本地存储。请检查浏览器存储权限。';}try{const response=await fetch('./bible/cuvs.json');if(!response.ok)throw new Error('本地文件读取失败');const data=await response.json();bibleBooks=data.books as BibleBook[];}catch{bibleLoadError='请重新加载应用，或检查本地和合本数据文件。';}render();}
const stamp=()=>new Date().toISOString();
const sections = [['home','今日灵修','⌂'],['library','灵修资源','▤'],['practices','灵修方法','✧'],['journal','灵修笔记','◷']];
function navButtons(){const active=view.startsWith('chapter-')||view.startsWith('book-')?'library':view.startsWith('method-')?'practices':['session','ended'].includes(view)?'journal':view;return sections.map(([id,label,glyph])=>`<button class="nav-item ${id===active?'on':''}" data-view="${id}"><span class="nav-glyph" aria-hidden="true">${glyph}</span>${label}</button>`).join('');}
function nav(){return `<aside class="rail"><button class="brand" data-view="home"><span class="brand-mark">思</span><span>昼夜思想<small>我的灵修指引</small></span></button><nav>${navButtons()}</nav><div class="rail-bottom"><div class="privacy"><span class="lock">⌑</span><div><b>只保存在此设备</b><small>操练记录不会上传或同步</small></div></div></div></aside>`;}
function header(kicker:string,title:string,sub='',action=''){return `<div class="page-head"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${action ? `<button class="round-action" aria-label="备份与恢复" data-action="backup">${action}</button>` : ''}</div>`}
function home() {
  const draft = journal.find(s => s.status === 'draft');
  const savedMethods = profiles.filter(p => favorites.has(p.id));
  const lastRead = chapters.find(chapter => chapter.number === lastChapter);
  const date = new Intl.DateTimeFormat('zh-CN', {month: 'long', day: 'numeric', weekday: 'long'}).format(new Date());
  return `${header(date, '昼夜思想')}
    <section class="home-hero" aria-label="主题经文">
      <div class="hero-ornament" aria-hidden="true"><span class="sun">✳</span></div>
      <div class="hero-copy">
        <div class="eyebrow light">主题经文</div>
        <blockquote class="home-verse">
          <span class="home-verse-line">惟喜爱耶和华的律法，</span>
          <span class="home-verse-line">昼夜思想，</span>
          <span class="home-verse-line">这人便为有福！</span>
        </blockquote>
        <p class="hero-reference">诗篇 1:2</p>
        ${draft ? `<button class="hero-button" data-open="${esc(draft.id)}">继续上次灵修 →</button>` : ''}
      </div>
    </section>
    <div class="home-paths">
      <section class="home-start">
        <h2>开始灵修</h2>
        <div class="home-actions">
          <button class="dark-button" data-action="choose" data-reset-method-tags>浏览全部 ${profiles.length} 种方法</button>
          <button class="outline-button" data-profile="free-devotion">自由灵修</button>
        </div>
      </section>
      <section class="home-read">
        <h2>${lastRead ? '上次阅读' : '灵修资源'}</h2>
        ${lastRead ? `<button class="home-reading-link" data-chapter="${lastRead.number}">
          <small>《祷告》 · 第${lastRead.number}章</small>
          <span>${esc(lastRead.title)} →</span>
        </button>` : `<button class="home-reading-link" data-book-open="keller-prayer">
          <small>Timothy Keller · ${chapters.length} 章伴读</small><span>阅读《祷告》 →</span>
        </button>`}
      </section>
    </div>
    ${savedMethods.length ? `<section class="home-favorites">
      <h2>收藏的方法</h2>
      <ul>${savedMethods.map(p => `<li><button data-method-open="${p.id}">${p.title}</button></li>`).join('')}</ul>
    </section>` : ''}`;
}
const resourceBooks=[{id:'keller-prayer',title:'祷告',coverTitle:'Prayer',author:'Timothy Keller',englishTitle:'Prayer: Experiencing Awe and Intimacy with God',description:'本书从祷告的必要与本质谈起，继而借历代教会的祷告传统和主祷文，讨论祷告如何成为与神交谈、经历神的途径；后续章节转向默想经文、寻求神的同在与日常祷告操练。',chapters}];
function library(){return `${header('书籍','灵修资源')}<section class="book-catalog">${resourceBooks.map(book=>`<article class="resource-feature"><div class="resource-cover"><div class="cover-small">${book.author.toUpperCase()}</div><div class="cover-title">${book.coverTitle}</div><div class="cover-cn">${book.title}</div><div class="cover-bottom">EXPERIENCING AWE<br>AND INTIMACY WITH GOD</div><span class="cover-leaf">✳</span></div><div class="resource-info"><h2>${book.englishTitle.replace(' Awe and Intimacy','<br>Awe and Intimacy')}</h2><p class="resource-author">${book.author} · 《${book.title}》</p><p class="resource-description">${book.description}</p></div><button class="resource-card-hitbox" data-book-open="${book.id}" aria-label="打开《${book.title}》目录"></button></article>`).join('')}</section>`;}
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
  const matching = profiles.map(profile => ({profile, tags: methodTags(profile)})).filter(({tags}) =>
    selectedMethodTags.size === 0 || tags.some(tag => selectedMethodTags.has(tag)));
  return header('方法库', '灵修方法') + `
    <fieldset class="method-filter">
      <legend>方法标签</legend>
      <div class="method-filter-options">
        <button type="button" data-method-tag="" aria-pressed="${selectedMethodTags.size === 0}">全部</button>
        ${methodTagRules.map(([tag]) => `
          <button type="button" data-method-tag="${tag}" aria-pressed="${selectedMethodTags.has(tag)}">${tag}</button>`).join('')}
      </div>
    </fieldset>
    <p class="filter-count" aria-live="polite">${matching.length} 种方法${selectedMethodTags.size > 1 ? ' · 符合所选任一标签' : ''}</p>
    ${matching.length ? `<section class="method-catalog">${matching.map(({profile: p, tags}) => `
      <article class="method-card">
        <button class="method-card-main" data-method-open="${p.id}">
          <span class="method-card-title">${p.title}<span aria-hidden="true">→</span></span>
          <span class="method-card-description">${p.description}</span>
          <span class="method-card-tags">${tags.map(tag => `<span data-matching="${selectedMethodTags.has(tag)}">${tag}</span>`).join('')}</span>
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
      <div class="method-actions">${p.presets ? '' : startButton()}${favoriteButton(p)}</div>
      <div class="method-card-tags detail-tags" aria-label="方法标签">${methodTags(p).map(tag => `<span>${tag}</span>`).join('')}</div>
      <section class="method-background">
        <h2>方法背景</h2>
        <p>${esc(p.background)}</p>
        ${p.sources.length ? `<div class="method-sources">${resourceButtons(p)}</div>` : ''}
      </section>
      <section class="method-detail-guide">
        <h2>方法大纲</h2>
        ${p.usage ? `<p class="method-usage">${esc(p.usage)}</p>` : ''}
        ${outlineStyle === 'cycle' ? '<p class="outline-cycle">读经 ⇄ 默想 ⇄ 祷告</p>' : ''}
        ${p.steps.length || p.presets ? guides.map(guide => `<section class="guide">
          ${p.presets ? `<div class="preset-heading"><h3>${guide.title}</h3>${startButton(guide)}</div>` : ''}
          ${methodOutline(guide.steps, outlineStyle === 'ordered', p.presets ? 'h4' : 'h3')}
        </section>`).join('') : methodOutline([
          {id: 'choose', title: '选择起点', prompt: '可选择经文，或从已有的默想和祷告主题开始。'},
          {id: 'reflect', title: '自由停留与记录', prompt: '自由祷告、留白或写下笔记，随时保存草稿或结束本次灵修。'}
        ], false, 'h3')}
      </section>
      ${p.examples?.length ? `<section class="profile-examples"><h2>参考经文与用法</h2>
        <ul>${p.examples.map(example => `<li>${esc(example)}</li>`).join('')}</ul></section>` : ''}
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
  const heading = `${header('个人记录', '灵修笔记', '', '备份与恢复')}
    <nav class="journal-sections" aria-label="个人资料">
      <button data-journal-panel="notes" aria-pressed="${journalPanel === 'notes'}">笔记</button>
      <button data-journal-panel="favorites" aria-pressed="${journalPanel === 'favorites'}">收藏方法</button>
    </nav>`;
  if (journalPanel === 'favorites') {
    const methods = profiles.filter(profile => favorites.has(profile.id));
    return heading + `<section class="journal-favorites" aria-label="收藏方法">
      ${methods.length ? `<ul>${methods.map(profile => `<li>
        <button data-method-open="${profile.id}"><b>${esc(profile.title)}</b>
          <span>${esc(profile.description)}</span><span class="favorite-arrow" aria-hidden="true">→</span>
        </button>
      </li>`).join('')}</ul>` : …4452 tokens truncated…port-file" accept="application/json,.json"/></label>
      <p>选取备份文件后会先显示预览，确认后写入当前设备的本地记录。</p>
    </div>
    ${pendingImport ? `<div class="import-preview"><b>导入预览</b>
      <span>文件含 ${pendingImport.sessions.length} 段记录、${pendingImport.favorites.length} 项收藏。相同记录会跳过；同 ID、不同内容的记录会各自保留。</span>
      <button class="dark-button" data-action="confirm-import">确认导入</button>
    </div>` : ''}
    <div class="storage-note">清除浏览器数据可能删除笔记。${storageError ? `<p role="alert">${esc(storageError)}</p>` : ''}</div>
    <button class="text-button danger" data-action="delete-all">删除此设备上的全部笔记</button>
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
    schemaVersion: 1, exportedAt: stamp(), sessions: journal, settings: {favorites: [...favorites]}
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
  readSettings.onsuccess = () => {
    for (const id of readSettings.result?.ids ?? []) restoredFavorites.add(id);
    settings.put({id: 'favorites', ids: [...restoredFavorites]});
  };
  await completed;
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
  sessionDirty = true;
  if (!(await persist())) {
    s.status = previousStatus;
    sessionDirty = true;
    return;
  }
  endedSession = s;
  navigate(previousStatus === 'draft' ? 'ended' : 'journal');
}

async function handleClick(el: HTMLElement) {
  const { action, profile, preset, view: nextView, open, bookOpen, methodOpen,
    resourceChapter, resourceAnchor, chapter, methodTag, journalPanel: panel, favorite, delete: deleteId } = el.dataset;
  if (nextView && await persist()) navigate(nextView);
  if (bookOpen) navigate(`book-${bookOpen}`);
  if (methodOpen) navigate(`method-${methodOpen}`);
  if (resourceChapter || chapter) openResource(resourceChapter ?? chapter!, resourceAnchor);
  if (open && await persist()) openSession(open);
  if (profile) {
    const definition = profiles.find(p => p.id === profile);
    const selectedPreset = definition?.presets?.find(p => p.id === preset);
    if (definition && (!definition.presets || selectedPreset) && await persist()) await start(definition, selectedPreset);
  }
  if (panel === 'notes' || panel === 'favorites') {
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
    case 'choose':
      if (el.hasAttribute('data-reset-method-tags')) selectedMethodTags.clear();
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
    case 'draft': if (await persist()) navigate('journal'); break;
    case 'focus':
      if (await persist()) {
        focused = !focused;
        render();
      }
      break;
    case 'save': await finishSession(); break;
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
    case 'export-json': exportJSON(); break;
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

app.addEventListener('click', async event => {
  const element = (event.target as HTMLElement).closest<HTMLElement>('button');
  if (!element || busy) return;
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
    pendingImport = {sessions: raw.sessions, favorites: restored};
    if (backupOpen) render();
  } catch {
    if (backupOpen) render();
    alert('无法读取此备份。请选择昼夜思想支持的 JSON 备份文件。');
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && current) void persist();
});
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
if ('storage' in navigator && navigator.storage.persist) void navigator.storage.persist().catch(() => false);
void load();
