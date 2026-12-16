import type { Profile } from './profiles';
import indexData from './new_morning_mercies_index.json' with { type: 'json' };
import spurgeonIndexData from './spurgeon_morning_evening_index.json' with { type: 'json' };

export type ReadingSlot = 'morning' | 'evening';
export type DailyDevotionalSlot = { id: ReadingSlot; label: string; sessionLabel: string };
export type DailyDevotionalSource = {
  id: string; title: string; author: string; description: string; bookUrl?: string; coverUrl?: string;
  slots?: DailyDevotionalSlot[];
  scheduleType: 'calendar'; contentType: 'reference_only' | 'devotional_and_reference';
  scriptureRole: 'further_study' | 'primary' | 'meditation' | 'reading_plan';
  indexStatus: 'unavailable' | 'available';
};
export type DailyDevotionalEntry = { date: string; scriptureRefs: string[]; sourceReference?: string; slot?: ReadingSlot };
export type DevotionalOrigin = { sourceId: string; sourceTitle: string; entryDate: string; originalScriptureRef: string; slot?: ReadingSlot };
export type DailySourcePolicy = 'general' | 'optional' | 'disabled';

export const dailySources: DailyDevotionalSource[] = [{
  id: 'new-morning-mercies', title: 'New Morning Mercies: A Daily Gospel Devotional',
  author: 'Paul David Tripp', description: '每日福音灵修；应用提供日期与经文引用，灵修正文请阅读原书。',
  bookUrl: 'https://www.crossway.org/books/new-morning-mercies-tru-2/', scheduleType: 'calendar',
  coverUrl: 'https://static.crossway.org/studio-files/media/010ebdeabae5ed42f1ecb44929b57a300f8a1153.png',
  contentType: 'reference_only', scriptureRole: 'further_study', indexStatus: 'available'
}, {
  id: 'spurgeon-morning-evening', title: '清晨甘露与夜间甘露', author: 'Charles Spurgeon',
  description: '查尔斯·司布真 1866 年与 1868 年每日灵修的现代英文版，含清晨与夜间读经。',
  bookUrl: 'https://commonwealpress.org/library/charles-spurgeon/morning-and-evening/',
  coverUrl: './images/spurgeon-morning-evening-cover.jpg',
  slots: [
    {id:'morning',label:'清晨甘露',sessionLabel:'清晨甘露'},
    {id:'evening',label:'夜间甘露',sessionLabel:'夜间甘露'}
  ],
  scheduleType: 'calendar', contentType: 'devotional_and_reference', scriptureRole: 'primary', indexStatus: 'available'
}];
export const dailyEntriesBySource: Record<string, DailyDevotionalEntry[]> = {
  'new-morning-mercies': indexData as DailyDevotionalEntry[],
  'spurgeon-morning-evening': spurgeonIndexData as DailyDevotionalEntry[]
};

export const methodCategories = [
  {id:'comprehensive', title:'综合灵修', description:'建立完整而规律的灵修生活。', ids:['keller-daily-prayer','free-devotion']},
  {id:'prepare', title:'预备内心', description:'带着敬畏、谦卑与信靠来到神面前。', ids:['augustine-prayer','calvin-prayer-orientation']},
  {id:'scripture-meditation', title:'经文默想', description:'深入思想神的话语，并转化为祷告。', ids:['luther-fourfold','muller-morning-devotion','owen-scripture-meditation']},
  {id:'themed-scripture', title:'专题默想与经文祷告', description:'围绕特定经文或属灵主题操练。', ids:['lords-prayer-expansion','keller-christ-love-meditation','psalm-prayer']},
  {id:'prayer-practice', title:'祷告操练', description:'学习赞美、感恩、祈求与代祷。', ids:['cranmer-collect','matthew-henry-scripture-prayer','packer-deep-petition']},
  {id:'repentance', title:'悔改与生命省察', description:'在福音的光照下寻求生命更新。', ids:['owen-killing-sin','keller-daily-examination']}
] as const;

const policyById: Record<string, DailySourcePolicy> = {
  'keller-daily-prayer':'general','free-devotion':'optional','augustine-prayer':'optional','calvin-prayer-orientation':'optional',
  'luther-fourfold':'general','muller-morning-devotion':'general','owen-scripture-meditation':'general',
  'lords-prayer-expansion':'disabled','keller-christ-love-meditation':'disabled','psalm-prayer':'general',
  'cranmer-collect':'optional','matthew-henry-scripture-prayer':'optional','packer-deep-petition':'optional',
  'owen-killing-sin':'optional','keller-daily-examination':'optional'
};
export function dailySourcePolicy(profile: Pick<Profile,'id'>, presetId?: string): DailySourcePolicy {
  if (profile.id === 'keller-daily-prayer' && presetId === 'evening') return 'general';
  return policyById[profile.id] ?? 'disabled';
}
export function dailyReferenceAllowed(policy: DailySourcePolicy, valid: boolean, psalmsOnly: boolean, isPsalm: boolean): boolean {
  return policy !== 'disabled' && valid && (!psalmsOnly || isPsalm);
}
export function dailyEntryForDate(entries: DailyDevotionalEntry[], day: string, slot?: ReadingSlot): DailyDevotionalEntry | undefined {
  const parts=day.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!parts)return undefined;
  const date=new Date(Date.UTC(Number(parts[1]),Number(parts[2])-1,Number(parts[3])));
  if(date.getUTCFullYear()!==Number(parts[1])||date.getUTCMonth()+1!==Number(parts[2])||date.getUTCDate()!==Number(parts[3]))return undefined;
  const mmdd = day.slice(5);
  return entries.find(entry => entry.date === mmdd && (slot ? entry.slot === slot : entry.slot === undefined));
}
export function sourceEntryForDate(sourceId: string, day: string, slot?: ReadingSlot): DailyDevotionalEntry | undefined {
  return dailyEntryForDate(dailyEntriesBySource[sourceId] ?? [], day, slot);
}
export function dailyEntryReferenceLabel(entry: Pick<DailyDevotionalEntry,'scriptureRefs'>): string {
  return entry.scriptureRefs.join('；');
}
export function localCalendarDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function profileCategory(id: string): string | undefined { return methodCategories.find(section => (section.ids as readonly string[]).includes(id))?.id; }
export function isDevotionalOrigin(value: unknown): value is DevotionalOrigin {
  if (!value || typeof value !== 'object') return false;
  const origin = value as Partial<DevotionalOrigin>;
  return typeof origin.sourceId === 'string' && typeof origin.sourceTitle === 'string'
    && typeof origin.entryDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(origin.entryDate)
    && typeof origin.originalScriptureRef === 'string'
    && (origin.slot === undefined || origin.slot === 'morning' || origin.slot === 'evening');
}
