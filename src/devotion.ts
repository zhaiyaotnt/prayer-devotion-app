export function localDate(stamp: string) {
  const date = new Date(stamp);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-');
}

export type HomeDraft = {id:string; status:'draft'|'saved'; createdAt:string; updatedAt?:string; completedAt?:string; profileTitle:string; presetTitle?:string; scripture?:string};

// The home link only counts drafts created on the current local calendar day.
export function todayDraftSessions(journal: readonly HomeDraft[], day: string) {
  return journal.filter(session => session.status === 'draft' && localDate(session.createdAt) === day)
    .sort((a, b) => Date.parse(b.updatedAt ?? b.createdAt) - Date.parse(a.updatedAt ?? a.createdAt));
}

// A sync acknowledgement can arrive just after autosave clears the dirty flag.
// Never replace the live editor DOM, even between keystrokes or during IME composition.
export function renderAfterSync(view: string, render: () => void) {
  if (view !== 'session') render();
}
