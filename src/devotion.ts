import { esc } from './html.ts';

export function localDate(stamp: string) {
  const date = new Date(stamp);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-');
}

type HomeSession = {id:string; status:'draft'|'saved'; createdAt:string; updatedAt?:string; completedAt?:string; profileTitle:string};

// The home routine summarizes today's sessions and resumes the most recently
// edited open session. Completed sessions count toward progress but are not reopened.
export function homeDevotion(journal: readonly HomeSession[], day: string) {
  const today = journal.filter(s => localDate(s.completedAt ?? s.createdAt) === day);
  const open = today.filter(s => s.status === 'draft')
    .sort((a, b) => Date.parse(b.updatedAt ?? b.createdAt) - Date.parse(a.updatedAt ?? a.createdAt));
  const completed = today.filter(s => s.status === 'saved').length;
  const total = today.length;
  if (!total) return {action:'data-view="practices"', detail:'选择一个方法开始', completed, total, open:0};
  const detail = open.length
    ? `${open[0].profileTitle}${open.length > 1 ? ` · 另有 ${open.length - 1} 项待继续` : ''}`
    : '今天的灵修已完成 · 可再选方法';
  return {action:open.length ? `data-open="${esc(open[0].id)}"` : 'data-view="practices"', detail, completed, total, open:open.length};
}

// A sync acknowledgement can arrive just after autosave clears the dirty flag.
// Never replace the live editor DOM, even between keystrokes or during IME composition.
export function renderAfterSync(view: string, render: () => void) {
  if (view !== 'session') render();
}
