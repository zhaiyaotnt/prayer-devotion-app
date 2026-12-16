import type { Profile } from './profiles';
import indexData from './new_morning_mercies_index.json' with { type: 'json' };
import spurgeonIndexData from './spurgeon_morning_evening_index.json' with { type: 'json' };
import millerIndexData from './miller_come_ye_apart_index.json' with { type: 'json' };

export type ReadingSlot = 'morning' | 'evening';
export type DailyDevotionalSlot = { id: ReadingSlot; label: string; sessionLabel: string };
export type DailyDevotionalSource = {
  id: string; title: string; shortTitle?: string; author: string; description: string; bookUrl?: string; coverUrl?: string; coverIsIllustration?: boolean;
  slots?: DailyDevotionalSlot[];
  contentAsset?: string; contentAttribution?: string;
  scheduleType: 'calendar'; contentType: 'reference_only' | 'devotional_and_reference';
  scriptureRole: 'further_study' | 'primary' | 'meditation' | 'reading_plan';
  indexStatus: 'unavailable' | 'available';
};
export type DailyDevotionalEntry = { date: string; scriptureRefs: string[]; sourceReference?: string; slot?: ReadingSlot; title?: string };
export type DevotionalOrigin = { sourceId: string; sourceTitle: string; entryDate: string; originalScriptureRef: string; slot?: ReadingSlot };
export type DailySourcePolicy = 'general' | 'optional' | 'disabled';

export const dailySources: DailyDevotionalSource[] = [{
  id: 'new-morning-mercies', title: 'New Morning Mercies: A Daily Gospel Devotional', shortTitle: 'New Morning Mercies',
  author: 'Paul David Tripp', description: '每日福音灵修；应用提供日期与经文引用，灵修正文请阅读原书。',
  bookUrl: 'https://www.crossway.org/books/new-morning-mercies-tru-2/', scheduleType: 'calendar',
  coverUrl: 'https://static.crossway.org/studio-files/media/010ebdeabae5ed42f1ecb44929b57a300f8a1153.png',
  contentType: 'reference_only', scriptureRole: 'further_study', indexStatus: 'available'
}, {
  id: 'spurgeon-morning-evening', title: '清晨甘露与夜间甘露', shortTitle: '清晨甘露 · 夜间甘露', author: 'Charles Spurgeon',
  description: '查尔斯·司布真 1866 年与 1868 年每日灵修的现代英文版，含清晨与夜间读经。',
  bookUrl: 'https://commonwealpress.org/library/charles-spurgeon/morning-and-evening/',
  coverUrl: './images/spurgeon-morning-evening-cover.jpg',
  contentAsset: 'spurgeon_morning_evening_text.json',
  contentAttribution: 'Charles Spurgeon · Common Weal Press Modern English v1.1 · CC0 1.0',
  slots: [
    {id:'morning',label:'清晨甘露',sessionLabel:'清晨甘露'},
    {id:'evening',label:'夜间甘露',sessionLabel:'夜间甘露'}
  ],
  scheduleType: 'calendar', contentType: 'devotional_and_reference', scriptureRole: 'primary', indexStatus: 'available'
}, {
  id: 'miller-come-ye-apart', title: '每日默想基督生平', shortTitle: '每日默想基督生平', author: 'J. R. Miller · 美国长老会',
  description: '每日默想耶稣基督的生平与教导，学习在日常生活中效法基督。',
  bookUrl: 'https://gracegems.org/Miller/daily_bible_readings.htm',
  coverUrl: './images/miller-come-ye-apart-cover.svg',
  coverIsIllustration: true,
  contentAsset: 'miller_come_ye_apart_text.json',
  contentAttribution: 'J. R. Miller · Grace Gems 转录；缺篇据 Internet Archive 1909 扫描 OCR 补录',
  scheduleType: 'calendar', contentType: 'devotional_and_reference', scriptureRole: 'primary', indexStatus: 'available'
}, {
  id: 'daily-light', title: '每日亮光', shortTitle: '每日亮光', author: 'Bagster 家族 · 英国福音派',
  description: '清晨与夜间按主题组合圣经经文，不附灵修评论。',
  bookUrl: 'https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=Daily',
  coverUrl: './images/daily-light-cover.svg',
  coverIsIllustration: true,
  slots: [
    {id:'morning',label:'清晨',sessionLabel:'清晨'},
    {id:'evening',label:'夜间',sessionLabel:'夜间'}
  ],
  scheduleType: 'calendar', contentType: 'reference_only', scriptureRole: 'reading_plan', indexStatus: 'available'
}];
export const dailyEntriesBySource: Record<string, DailyDevotionalEntry[]> = {
  'new-morning-mercies': indexData as DailyDevotionalEntry[],
  'spurgeon-morning-evening': spurgeonIndexData as DailyDevotionalEntry[],
  'miller-come-ye-apart': (millerIndexData as {key:string;title:string;scriptureRefs:string[];sourceReference:string}[]).map(item=>({
    date:item.key,title:item.title,scriptureRefs:item.scriptureRefs,sourceReference:item.sourceReference
  })),
  'daily-light': []
};

export async function loadDailyLightIndex(): Promise<void> {
  const response=await fetch('./data/daily_light_index.json');
  if(!response.ok)throw new Error('Daily Light index could not be loaded');
  dailyEntriesBySource['daily-light']=await response.json() as DailyDevotionalEntry[];
}

export const methodCategories = [
  {id:'comprehensive', title:'综合灵修', description:'从圣经出发，经过默想，以祷告回应神的话。', ids:['keller-daily-prayer','luther-fourfold','muller-morning-devotion','owen-scripture-meditation','psalm-prayer','keller-christ-love-meditation']},
  {id:'prayer-practice', title:'祷告操练', description:'学习如何赞美、感恩、认罪、祈求与代祷。', ids:['lords-prayer-expansion','cranmer-collect','matthew-henry-scripture-prayer','packer-deep-petition']},
  {id:'inner-preparation', title:'内心预备与省察', description:'整理自己的内心、反思生命，在福音的光照下寻求改变。', ids:['calvin-prayer-orientation','augustine-prayer','owen-killing-sin','keller-daily-examination']}
] as const;
export const freeDevotionId = 'free-devotion';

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
export function dailyEntryReferencesAllowed(
  entry: Pick<DailyDevotionalEntry,'scriptureRefs'>,
  policy: DailySourcePolicy,
  psalmsOnly: boolean,
  resolve: (reference:string) => {valid:boolean; isPsalm:boolean}
): boolean {
  return entry.scriptureRefs.length>0 && entry.scriptureRefs.every(reference=>{
    const parsed=resolve(reference);
    return dailyReferenceAllowed(policy,parsed.valid,psalmsOnly,parsed.isPsalm);
  });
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
export function dailyShelfKey(sourceId:string, slot?:ReadingSlot): string {
  return `${sourceId}:${slot??'all'}`;
}
export function validDailyShelfKeys(value:unknown,sources:readonly DailyDevotionalSource[]=dailySources): string[] {
  if(!Array.isArray(value))return [];
  const valid=new Set(sources.flatMap(source=>source.slots?.length
    ? source.slots.map(slot=>dailyShelfKey(source.id,slot.id))
    : [dailyShelfKey(source.id)]));
  return [...new Set(value.filter((key):key is string=>typeof key==='string'&&valid.has(key)))];
}
export function localCalendarDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function profileCategory(id: string): string | undefined { return methodCategories.find(section => (section.ids as readonly string[]).includes(id))?.id; }
export function profileCategoryTitle(id: string): string | undefined {
  if (id === freeDevotionId) return '自由灵修';
  return methodCategories.find(section => (section.ids as readonly string[]).includes(id))?.title;
}
export function scriptureGuidanceLabel(profile: Pick<Profile,'scriptureGuidance'>): string {
  if (profile.scriptureGuidance === 'required') return '需要经文';
  return profile.scriptureGuidance === 'recommended' ? '推荐经文' : '经文可选';
}
export function isDevotionalOrigin(value: unknown): value is DevotionalOrigin {
  if (!value || typeof value !== 'object') return false;
  const origin = value as Partial<DevotionalOrigin>;
  return typeof origin.sourceId === 'string' && typeof origin.sourceTitle === 'string'
    && typeof origin.entryDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(origin.entryDate)
    && typeof origin.originalScriptureRef === 'string'
    && (origin.slot === undefined || origin.slot === 'morning' || origin.slot === 'evening');
}
