import { esc } from './html.ts';

// 每天 is the existing storage key for long-term items; 按需 is read-only legacy data.
const frequencies = ['当天', '近期', '每天'] as const;
type Frequency = typeof frequencies[number];
export type Prayer = {id:string; originalId?:string; title:string; frequency:Frequency|'按需'; days:string[]; archived:boolean; startsOn?:string; until?:string; selectedDays?:string[]};
const category = (p:Prayer):Frequency => p.frequency === '按需' ? '当天' : p.frequency;
const label = (f:Frequency) => f === '每天' ? '长期' : f;
export function isFrequency(v:unknown): v is Frequency { return frequencies.some(f => f === v); }
function isDay(d:unknown): d is string {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const date = new Date(`${d}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(d);
}
const dayList = (v:unknown) => Array.isArray(v) && v.every(isDay);
export function isPrayer(v:unknown): v is Prayer {
  if (!v || typeof v !== 'object') return false;
  const p = v as Partial<Prayer>;
  return typeof p.id === 'string' && !!p.id && (p.originalId === undefined || typeof p.originalId === 'string') && typeof p.title === 'string' && !!p.title.trim() && (isFrequency(p.frequency) || p.frequency === '按需') && (p.frequency !== '当天' || isDay(p.until)) && typeof p.archived === 'boolean' && dayList(p.days) && (p.startsOn === undefined || isDay(p.startsOn)) && (p.until === undefined || isDay(p.until)) && (p.selectedDays === undefined || dayList(p.selectedDays));
}
export function mergePrayers(existing:Prayer[], incoming:Prayer[]) {
  const result = [...existing];
  for (const p of incoming) {
    const root = p.originalId ?? p.id;
    if (result.some(q => (q.originalId ?? q.id) === root && q.title === p.title && q.frequency === p.frequency && q.archived === p.archived && q.startsOn === p.startsOn && q.until === p.until && JSON.stringify(q.days) === JSON.stringify(p.days) && JSON.stringify(q.selectedDays ?? []) === JSON.stringify(p.selectedDays ?? []))) continue;
    result.push(result.some(q => q.id === p.id) ? {...p, id:crypto.randomUUID(), originalId:root} : p);
  }
  return result;
}
export function todayItems(items:Prayer[], day:string) {
  return items.filter(p => {
    if (p.archived || (p.until && p.until < day)) return false;
    if (p.frequency === '当天') return p.until === day;
    if (p.frequency === '按需') return p.selectedDays?.includes(day);
    return !p.startsOn || p.startsOn <= day;
  }).sort((a,b) => frequencies.indexOf(category(a)) - frequencies.indexOf(category(b)));
}
// A recorded prayer remains part of history even if its schedule is edited later.
function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}
export function checklistItems(items:Prayer[], day:string, today = localToday()) {
  const due = todayItems(items, day).filter(p =>
    day >= today || p.startsOn || p.frequency === '当天' || p.frequency === '按需' ||
    // No creation date in legacy backups: do not project an item into history
    // before there is evidence that it existed. Never rewrite its checkmarks.
    p.days.some(recorded => recorded <= day)
  );
  const ids = new Set(due.map(p => p.id));
  return [...due, ...items.filter(p => !ids.has(p.id) && p.days.includes(day))];
}
export function todayPrayerStatus(items:Prayer[], day:string) {
  const visible = checklistItems(items, day, day);
  const total = visible.length;
  const completed = visible.filter(p => p.days.includes(day)).length;
  const title = !completed ? '开始祷告' : `${completed === total ? '祷告完成' : '继续祷告'} · ${completed}/${total}`;
  return {title, completed, total};
}
export const toggleDay = (days:string[], day:string) => days.includes(day) ? days.filter(d => d !== day) : [...days, day].sort();
export const prayerDateLabel = (frequency:string) => frequency === '当天' ? '祷告日期' : frequency === '近期' ? '截止日期' : '截止日期（可选）';
function prayerForm(day:string, p?:Prayer) {
  const frequency = p ? category(p) : '当天';
  const date = p?.frequency === '按需' ? p.selectedDays?.at(-1) : p?.until;
  return `<form class="prayer-form" data-prayer-form="${esc(p?.id ?? '')}"><label>事项名称<input name="title" required maxlength="200" value="${esc(p?.title ?? '')}" autocomplete="off"></label><label>类别<select name="frequency">${frequencies.map(f => `<option value="${f}" ${f === frequency ? 'selected' : ''}>${label(f)}</option>`).join('')}</select></label><label><span data-date-label>${prayerDateLabel(frequency)}</span><input type="date" name="until" ${frequency !== '每天' ? 'required' : ''} value="${esc(date ?? (frequency === '当天' ? day : ''))}"></label><button class="outline-button" type="submit">${p ? '保存修改' : '添加事项'}</button></form>`;
}
export function managePrayers(items:Prayer[], day:string) {
  function row(p:Prayer) {
    const id = esc(p.id);
    const date = p.frequency === '按需' ? p.selectedDays?.at(-1) ?? '待设祷告日期' : p.frequency === '当天' ? p.until : p.until ? `${p.until < day ? '已到期' : '截至'} · ${p.until}` : p.frequency === '近期' ? '尚未设置截止日' : '不限期';
    return `<article class="prayer-row"><div class="prayer-row-main"><strong>${esc(p.title)}</strong><small>${esc(date ?? '')} · ${p.days.length ? `已记录 ${p.days.length} 天，最近 ${esc(p.days.at(-1)!)}` : '尚无祷告记录'}</small></div><details><summary>管理</summary>${prayerForm(day,p)}<button class="text-button" data-prayer-archive="${id}">${p.archived ? '恢复事项' : '归档事项'}</button><button class="text-button danger" data-prayer-delete="${id}">永久删除</button></details></article>`;
  }
  const groups = frequencies.map(f => {
    const group = items.filter(p => !p.archived && category(p) === f);
    return group.length ? `<section><h3>${label(f)}</h3>${group.map(row).join('')}</section>` : '';
  }).join('');
  const archived = items.filter(p => p.archived);
  return `<section class="prayer-manager"><button class="text-button" data-action="return-to-checklist">← 返回祷告</button><div class="prayer-manager-intro"><h2>祷告事项</h2><div class="prayer-manager-stats"><span><b>${items.filter(p=>!p.archived).length}</b>进行中</span><span><b>${archived.length}</b>已归档</span></div></div>${groups || '<p class="prayer-empty">还没有进行中的事项。</p>'}${archived.length ? `<details class="prayer-archive"><summary>已归档事项 <span>${archived.length}</span></summary>${archived.map(row).join('')}</details>` : ''}</section>`;
}
export function dailyPrayers(items:Prayer[], day:string) {
  const visible = checklistItems(items, day);
  const rows = visible.map(p => {
    const marked = p.days.includes(day);
    return `<li><label class="prayer-check"><input type="checkbox" data-prayer-mark="${esc(p.id)}" aria-label="${esc(p.title)}" ${marked ? 'checked' : ''}><span class="check-box" aria-hidden="true">${marked ? '✓' : ''}</span><span class="check-copy"><span class="check-title">${esc(p.title)}</span></span><span class="check-state">${marked ? '已记录' : '记录祷告'}</span></label></li>`;
  }).join('');
  const completed = visible.filter(p=>p.days.includes(day)).length;
  const logDays = [...new Set(items.flatMap(p=>p.days))].filter(d=>d!==day).sort((a,b)=>b.localeCompare(a)).slice(0,6);
  const history = logDays.length ? `<section class="prayer-history"><div class="prayer-section-heading"><h2>最近祷告</h2></div><div class="prayer-history-list">${logDays.map(d=>{const count=items.filter(p=>p.days.includes(d)).length;return `<button data-prayer-date="${d}" class="prayer-history-row"><time>${new Date(`${d}T12:00:00`).toLocaleDateString('zh-CN',{month:'short',day:'numeric',weekday:'short'})}</time><span>${count} 项</span><b>→</b></button>`;}).join('')}</div></section>` : '';
  const todayKey = localToday();
  return `<section class="prayer-day-card"><div class="prayer-day-top"><div><h2 data-checklist-heading tabindex="-1">${day===todayKey ? '今天的祷告' : `${day} 的祷告`}</h2></div><label class="prayer-date-picker"><span>日期</span><input type="date" data-prayer-day value="${day}" max="${todayKey}"></label></div><div class="prayer-progress"><span><b>${completed}</b> / ${visible.length} 项已记录</span><div><i style="width:${visible.length ? Math.round(completed/visible.length*100) : 0}%"></i></div>${visible.length ? `<button class="prayer-select-all" data-action="prayer-select-all" data-select-all-day="${day}" aria-label="将当天所有祷告事项标记为已记录" ${completed === visible.length ? 'disabled' : ''}>${completed === visible.length ? '已全选' : '全选'}</button>` : ''}</div><section class="prayer-list" data-list-day="${day}">${rows ? `<ul class="prayer-checklist" aria-label="${day}祷告事项">${rows}</ul>` : '<p class="prayer-empty">这一天还没有祷告事项</p>'}</section><details class="prayer-add"><summary><span>＋</span> 添加祷告事项</summary>${prayerForm(day)}</details></section>${history}<div class="prayer-manage-link"><button class="outline-button" data-view="prayer-management">管理全部事项 →</button></div>`;
}
