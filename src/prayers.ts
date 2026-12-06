import { esc } from './html';

const frequencies = ['每天', '近期', '按需'] as const;
type Frequency = typeof frequencies[number];
export type Prayer = {id:string; originalId?:string; title:string; frequency:Frequency; days:string[]; archived:boolean};
export function isFrequency(v:unknown): v is Frequency { return frequencies.some(f => f === v); }
export function isPrayer(v:unknown): v is Prayer {
  if (!v || typeof v !== 'object') return false;
  const p = v as Partial<Prayer>;
  return typeof p.id === 'string' && !!p.id && (p.originalId === undefined || typeof p.originalId === 'string') && typeof p.title === 'string' && !!p.title.trim() && isFrequency(p.frequency) && typeof p.archived === 'boolean' && Array.isArray(p.days) && p.days.every(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d));
}
export function mergePrayers(existing:Prayer[], incoming:Prayer[]) {
  const result = [...existing];
  for (const p of incoming) {
    const root = p.originalId ?? p.id;
    if (result.some(q => (q.originalId ?? q.id) === root && q.title === p.title && q.frequency === p.frequency && q.archived === p.archived && JSON.stringify(q.days) === JSON.stringify(p.days))) continue;
    result.push(result.some(q => q.id === p.id) ? {...p, id:crypto.randomUUID(), originalId:root} : p);
  }
  return result;
}
function prayerForm(p?:Prayer) {
  return `<form class="prayer-form" data-prayer-form="${esc(p?.id ?? '')}"><label>事项名称<input name="title" required maxlength="200" value="${esc(p?.title ?? '')}" autocomplete="off"></label><label>频率<select name="frequency">${frequencies.map(f => `<option ${f === (p?.frequency ?? '按需') ? 'selected' : ''}>${f}</option>`).join('')}</select></label><button class="outline-button" type="submit">${p ? '保存修改' : '添加事项'}</button></form>`;
}
export function prayerList(items:Prayer[], day:string, manage:boolean) {
  const row = (p:Prayer) => {
    const id = esc(p.id), marked = p.days.includes(day);
    return `<article class="prayer-row"><div><strong>${esc(p.title)}</strong>${!p.archived ? `<button class="outline-button" data-prayer-mark="${id}" aria-pressed="${marked}">${marked ? '今天已祷告' : '记为今天已祷告'}</button>` : ''}</div>${manage ? `<details><summary>管理事项</summary><p>最近祷告：${esc(p.days.at(-1) ?? '尚未记录')}</p>${prayerForm(p)}<button class="text-button" data-prayer-archive="${id}">${p.archived ? '恢复事项' : '归档事项'}</button>${p.archived ? `<button class="text-button danger" data-prayer-delete="${id}">永久删除</button>` : ''}</details>` : ''}</article>`;
  };
  const groups = frequencies.map(f => {
    const group = items.filter(p => !p.archived && p.frequency === f);
    if (!group.length) return '';
    const rows = group.map(row).join('');
    return f === '按需' && !manage ? `<details><summary>按需查看（${group.length}）</summary>${rows}</details>` : `<section><h3>${f}</h3>${rows}</section>`;
  }).join('');
  const archived = items.filter(p => p.archived);
  return `<div class="prayer-list">${manage ? `<h2>祷告事项</h2><p>每天：常常记念。近期：这段时间特别挂念，不会自动到期。按需：想起时再打开。</p>${prayerForm()}` : ''}${groups || `<p>${manage ? '还没有进行中的事项。添加一次，以后就能继续记念。' : '还没有进行中的事项。可以在「灵修笔记 → 祷告事项」中添加。'}</p>`}${manage && archived.length ? `<details><summary>已归档（${archived.length}）</summary>${archived.map(row).join('')}</details>` : ''}</div>`;
}
