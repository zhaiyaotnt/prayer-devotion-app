import test from 'node:test';
import assert from 'node:assert/strict';
import { profiles } from '../src/profiles.ts';
import { dailyEntriesBySource, dailyEntryForDate, dailyEntryReferenceLabel, dailyEntryReferencesAllowed, dailyReferenceAllowed, dailyShelfKey, dailySourcePolicy, dailySources, freeDevotionId, isDevotionalOrigin, localCalendarDate, methodCategories, profileCategory, profileCategoryTitle, scriptureGuidanceLabel, sourceEntryForDate, validDailyShelfKeys } from '../src/devotional-sources.ts';

test('three method categories and a separate free method map every existing profile once', () => {
  const mapped = methodCategories.flatMap(section => section.ids);
  assert.equal(methodCategories.length, 3);
  assert.deepEqual(methodCategories.map(category=>category.title),['综合灵修','祷告操练','内心预备与省察']);
  assert.deepEqual(methodCategories.map(category=>category.ids),[
    ['keller-daily-prayer','luther-fourfold','muller-morning-devotion','owen-scripture-meditation','psalm-prayer','keller-christ-love-meditation'],
    ['lords-prayer-expansion','cranmer-collect','matthew-henry-scripture-prayer','packer-deep-petition'],
    ['calvin-prayer-orientation','augustine-prayer','owen-killing-sin','keller-daily-examination']
  ]);
  assert.deepEqual(methodCategories.map(category=>category.ids.length),[6,4,4]);
  assert.equal(new Set([...mapped,freeDevotionId]).size, 15);
  assert.deepEqual([...mapped,freeDevotionId].sort(), profiles.map(p => p.id).sort());
  assert.equal(profileCategoryTitle(freeDevotionId),'自由灵修');
  assert.equal(profileCategory(freeDevotionId),undefined);
  assert.ok(profiles.every(profile=>profile.shortDescription.trim().length>0));
});

test('scripture necessity labels stay separate from existing requirement and passage constraints',()=>{
  const byId=new Map(profiles.map(profile=>[profile.id,profile]));
  const required=['keller-daily-prayer','luther-fourfold','muller-morning-devotion','owen-scripture-meditation','psalm-prayer','keller-christ-love-meditation','lords-prayer-expansion'];
  const recommended=['matthew-henry-scripture-prayer','owen-killing-sin','keller-daily-examination'];
  const optional=['cranmer-collect','packer-deep-petition','calvin-prayer-orientation','augustine-prayer',freeDevotionId];
  for(const id of required){assert.equal(byId.get(id).scripture,'required');assert.equal(byId.get(id).scriptureGuidance,'required');assert.equal(scriptureGuidanceLabel(byId.get(id)),'需要经文');}
  for(const id of recommended){assert.equal(byId.get(id).scripture,'optional');assert.equal(scriptureGuidanceLabel(byId.get(id)),'推荐经文');}
  for(const id of optional){assert.equal(byId.get(id).scripture,'optional');assert.equal(scriptureGuidanceLabel(byId.get(id)),'经文可选');}
  assert.equal(byId.get('keller-daily-prayer').scriptureScopeLabel,'晚祷限诗篇');
  assert.equal(byId.get('psalm-prayer').scriptureScopeLabel,'限诗篇');
  assert.equal(byId.get('psalm-prayer').psalmsOnly,true);
  assert.equal(byId.get('keller-christ-love-meditation').defaultScripture,'以弗所书 3:14–19');
  assert.equal(byId.get('keller-christ-love-meditation').scriptureScopeLabel,'以弗所书 3:14–19');
  assert.equal(byId.get('lords-prayer-expansion').defaultScripture,'马太福音 6:9–13');
  assert.equal(byId.get('lords-prayer-expansion').scriptureScopeLabel,'主祷文');
});

test('policies preserve scripture modes and preset-specific evening constraint', () => {
  assert.equal(dailySourcePolicy(profiles.find(p => p.id === 'luther-fourfold')), 'general');
  assert.equal(dailySourcePolicy(profiles.find(p => p.id === 'free-devotion')), 'optional');
  assert.equal(dailySourcePolicy(profiles.find(p => p.id === 'lords-prayer-expansion')), 'disabled');
  const keller = profiles.find(p => p.id === 'keller-daily-prayer');
  assert.equal(dailySourcePolicy(keller, 'starter'), 'general');
  assert.equal(dailySourcePolicy(keller, 'morning'), 'general');
  assert.equal(dailySourcePolicy(keller, 'evening'), 'general');
  assert.equal(dailyReferenceAllowed('general', true, true, true), true);
  assert.equal(dailyReferenceAllowed('general', true, true, false), false);
  assert.equal(dailyReferenceAllowed('general', true, false, false), true);
  assert.equal(dailyReferenceAllowed('disabled', true, false, true), false);
  assert.equal(dailyReferenceAllowed('optional', false, false, false), false);
});

test('date lookup uses MM-DD, never rolls missing dates, and accepts synthetic fixtures only in tests', () => {
  const fixture = [{date:'02-29', scriptureRefs:['诗篇 1:1']}];
  assert.deepEqual(dailyEntryForDate(fixture, '2028-02-29'), fixture[0]);
  assert.equal(dailyEntryForDate(fixture, '2027-02-28'), undefined);
  assert.equal(dailyEntryForDate([], '2026-12-15'), undefined);
});

test('daily shelf preferences support individual slots, empty selection, and newly available sources',()=>{
  assert.deepEqual(validDailyShelfKeys([]),[]);
  assert.deepEqual(validDailyShelfKeys(['spurgeon-morning-evening:morning','spurgeon-morning-evening:evening','new-morning-mercies:all','unknown:all','new-morning-mercies:all']),[
    'spurgeon-morning-evening:morning','spurgeon-morning-evening:evening','new-morning-mercies:all'
  ]);
  const added=[...dailySources,{id:'future',title:'Future',author:'Author',description:'',slots:[{id:'morning',label:'Morning',sessionLabel:'AM'}],scheduleType:'calendar',contentType:'reference_only',scriptureRole:'primary',indexStatus:'available'}];
  assert.deepEqual(validDailyShelfKeys(['future:morning'],added),['future:morning']);
  assert.equal(dailyShelfKey('new-morning-mercies'),'new-morning-mercies:all');
});

test('daily passage compatibility checks every reference in a multi-reference entry',()=>{
  const entry={scriptureRefs:['诗篇 1:1','马太福音 5:1']};
  assert.equal(dailyEntryReferencesAllowed(entry,'general',false,ref=>({valid:true,isPsalm:ref.startsWith('诗篇')})),true);
  assert.equal(dailyEntryReferencesAllowed(entry,'general',true,ref=>({valid:true,isPsalm:ref.startsWith('诗篇')})),false);
  assert.equal(dailyEntryReferencesAllowed(entry,'general',false,ref=>({valid:ref.startsWith('诗篇'),isPsalm:true})),false);
});

test('provided New Morning Mercies index covers every calendar date including leap day', () => {
  const entries=dailyEntriesBySource['new-morning-mercies'];
  assert.equal(dailySources[0].indexStatus, 'available');
  assert.equal(entries.length, 366);
  assert.equal(new Set(entries.map(entry=>entry.date)).size, 366);
  assert.equal(entries[0].date, '01-01');
  assert.equal(entries.at(-1).date, '12-31');
  assert.equal(dailyEntryForDate(entries,'2028-02-29').scriptureRefs[0], '彼得前书 3:18-22');
  assert.equal(dailyEntryForDate(entries,'2027-02-29'), undefined);
  assert.equal(dailyEntryForDate(entries,'2026-03-01').scriptureRefs.length, 2);
  assert.equal(dailyEntryForDate(entries,'2026-03-01').sourceReference, '路加福音 6:27-36；马太福音 18:21-35');
  assert.equal(dailyEntryReferenceLabel(dailyEntryForDate(entries,'2026-03-01')), '路加福音 6:27-36；马太福音 18:21-35');
  assert.equal(dailyEntryReferenceLabel(dailyEntryForDate(entries,'2026-01-01')), '诗篇 115');
  assert.equal(dailyEntryForDate(entries,'2026-06-15').scriptureRefs[0], '使徒行传 3:11-26');
  assert.equal(dailyEntryForDate(entries,'2026-06-15').sourceReference, '使徒行传 3:11-26');
});

async function loadBundledBible(){
  const {readFile}=await import('node:fs/promises');
  return JSON.parse(await readFile(new URL('../public/bible/cuvs.json',import.meta.url),'utf8')).books;
}
function assertValidLocalizedReferences(entries,bible,sourceName){
  const byName=new Map(bible.map(book=>[book.name,book]));
  for(const entry of entries)for(const ref of entry.scriptureRefs){
    const match=ref.match(/^(.+) (\d+):(\d+)(?:-(\d+))?$/);
    assert.ok(match,`${sourceName} ${entry.date??entry.key}: ${ref}`);
    const [,name,chapterText,verseText,endText]=match;
    const book=byName.get(name),chapter=Number(chapterText),verse=Number(verseText),end=Number(endText??verseText);
    assert.ok(book,`${sourceName} ${ref} book`);
    assert.ok(chapter>=1&&chapter<=book.chapters.length,`${sourceName} ${ref} chapter`);
    assert.ok(verse>=1&&verse<=book.chapters[chapter-1].length,`${sourceName} ${ref} start verse`);
    assert.ok(end>=verse&&end<=book.chapters[chapter-1].length,`${sourceName} ${ref} end verse`);
  }
}

test('Come Ye Apart contains a complete leap-year calendar and full source readings',async()=>{
  const {readFile}=await import('node:fs/promises');
  const index=JSON.parse(await readFile(new URL('../src/miller_come_ye_apart_index.json',import.meta.url),'utf8'));
  const readings=JSON.parse(await readFile(new URL('../public/data/miller_come_ye_apart_text.json',import.meta.url),'utf8'));
  const source=dailySources.find(item=>item.id==='miller-come-ye-apart');
  assert.equal(source.indexStatus,'available');
  assert.equal(source.contentType,'devotional_and_reference');
  assert.equal(source.contentAsset,'miller_come_ye_apart_text.json');
  assert.equal(index.length,366);
  assert.equal(new Set(index.map(item=>item.key)).size,366);
  assert.equal(readings.length,366);
  assert.equal(new Set(readings.map(item=>item.key)).size,366);
  assert.ok(readings.every(item=>item.title&&item.scriptureQuote&&item.text.length&&item.text.join('').length>100));
  assert.equal(index.find(item=>item.key==='01-31').sourceReference,'Luke 2:30');
  assert.equal(index.find(item=>item.key==='03-25').title,'The First Disciples');
  assert.equal(index.find(item=>item.key==='09-21').title,"The Beggar's Escort");
  assert.equal(dailyEntryForDate(dailyEntriesBySource[source.id],'2028-02-29').title,'The Wedding Feast');
  assertValidLocalizedReferences(index.map(item=>({...item,date:item.key})),await loadBundledBible(),'Miller');
});

test('Daily Light preserves both ordered daily scripture slots and validates all references',async()=>{
  const {readFile}=await import('node:fs/promises');
  const entries=JSON.parse(await readFile(new URL('../public/data/daily_light_index.json',import.meta.url),'utf8'));
  const source=dailySources.find(item=>item.id==='daily-light');
  assert.equal(source.indexStatus,'available');
  assert.equal(source.contentType,'reference_only');
  assert.deepEqual(source.slots.map(slot=>slot.id),['morning','evening']);
  assert.equal(entries.length,732);
  assert.equal(new Set(entries.map(item=>`${item.date}:${item.slot}`)).size,732);
  assert.ok(entries.every(item=>item.title&&item.sourceReference&&item.scriptureRefs.length));
  for(let month=1;month<=12;month++)for(let day=1;day<=new Date(Date.UTC(2024,month,0)).getUTCDate();day++){
    const date=`${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    for(const slot of ['morning','evening'])assert.ok(entries.some(item=>item.date===date&&item.slot===slot),`${date} ${slot}`);
  }
  assert.equal(entries.find(item=>item.date==='02-29'&&item.slot==='morning').sourceReference,
    ' Pr 27:1 2Co 6:2 Joh 12:35,36 Ec 9:10 Lu 12:19-21 Jas 4:14 |  1Jo 2:17');
  assert.ok(entries.find(item=>item.date==='01-01'&&item.slot==='morning').scriptureRefs.includes('腓立比书 3:13-14'));
  assertValidLocalizedReferences(entries,await loadBundledBible(),'Daily Light');
});

test('all four daily reading resources have matching cards and offline artwork',async()=>{
  const {readFile,access}=await import('node:fs/promises');
  const illustrated=dailySources.filter(item=>item.coverIsIllustration);
  assert.deepEqual(illustrated.map(item=>item.id),['miller-come-ye-apart','daily-light']);
  for(const source of dailySources){
    assert.ok(source.coverUrl,`${source.id} card cover`);
    if(source.coverIsIllustration)await access(new URL(`../public/${source.coverUrl.replace(/^\.\//,'')}`,import.meta.url));
  }
  const sw=await readFile(new URL('../public/sw.js',import.meta.url),'utf8');
  for(const source of illustrated)assert.ok(sw.includes(source.coverUrl.replace(/^\.\//,'./')));
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/<h2>今日灵修<\/h2>/);
  assert.match(main,/<h2>足迹<\/h2>/);
  assert.match(main,/calendar-legend-group">祷告 /);
  assert.doesNotMatch(main,/calendar-legend-group">事项祷告/);
  assert.match(main,/<section class="library-area"><h2>灵修指南<\/h2>/);
  assert.match(main,/scriptureGuidanceLabel\(profile\)/);
  assert.match(main,/scriptureScopeLabel\?`\$\{label\} · \$\{profile\.scriptureScopeLabel\}`:label/);
  assert.match(main,/esc\(scriptureHint\(option\.profile\)\)/);
  const sources=await readFile(new URL('../src/devotional-sources.ts',import.meta.url),'utf8');
  assert.match(sources,/scriptureGuidanceLabel\(profile: Pick<Profile,'scriptureGuidance'>\)/);
});

test('default-resource controls appear on resource cards, not daily reading details',async()=>{
  const {readFile}=await import('node:fs/promises');
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/dailySourceCard\(source:DailyDevotionalSource\)[\s\S]*?defaultResourceActions\(source,true\)/);
  const detailStart=main.indexOf('function dailySourceDetail()');
  const detail=main.slice(detailStart,main.indexOf('\nfunction ',detailStart+10));
  assert.doesNotMatch(detail,/defaultResourceActions\(source/);
  assert.match(main,/data-default-resource=/);
  assert.match(main,/取消默认/);
  assert.match(main,/设为默认/);
  assert.doesNotMatch(main,/shelfSettingsOpen|dailyHomeShelfMarkup/);
});

test('home offers scripture-first and method-first flows with a lightweight draft link',async()=>{
  const {readFile}=await import('node:fs/promises');
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  const home=main.slice(main.indexOf('function home()'),main.indexOf('\nconst resourceBooks',main.indexOf('function home()')));
  assert.match(home,/entry\('data-view="scripture-practice"','从经文开始'/);
  assert.match(home,/entry\('data-view="practices"','从方法开始'/);
  assert.match(home,/entry\('data-view="today-prayer"', '祷告清单'/);
  assert.match(home,/继续未完成 \(\$\{drafts\.length\}\)/);
  assert.doesNotMatch(home,/继续灵修|开始灵修操练/);
  assert.match(main,/function scripturePreparationPage\(\)[\s\S]*?rangePointFields\('start'[\s\S]*?details class="scripture-preparation-preview"[\s\S]*?data-scripture-method/);
  assert.match(main,/if\(action==='start-scripture-practice'\)[\s\S]*?await start\(profile,preset,undefined,range\)/);
  assert.match(main,/function compatibleMethodsForReferences\(scriptureRefs:string\[\]\)[\s\S]*?dailyEntryReferencesAllowed/);
  assert.match(main,/async function start\(profile: Profile, preset\?: Preset, dailyContext\?:DailyStartContext, scriptureRange\?:PassageRange\)/);
  assert.match(main,/view === 'today-drafts' \? todayDraftsPage\(\)/);
});

test('scripture-first sessions lead with selected scripture and keep source controls tucked away',async()=>{
  const {readFile}=await import('node:fs/promises');
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/const scriptureFirstSession=sessionReturn==='scripture-practice'/);
  assert.match(main,/scripture-step-compact[\s\S]*?本次经文[\s\S]*?passage-preview[\s\S]*?data-action="expand-scripture"/);
  assert.match(main,/data-action="collapse-scripture"[\s\S]*?经文来源/);
  assert.match(main,/case 'expand-scripture': scripturePanelExpanded=true/);
  assert.match(main,/case 'collapse-scripture': scripturePanelExpanded=false/);
  assert.match(main,/async function backFromSession\(\)[\s\S]*?scripturePreparation=\{range:structuredClone\(current\.passageRange\),methodKey:/);
});

test('scripture preparation groups compatible methods in method-library category order',async()=>{
  const {readFile}=await import('node:fs/promises');
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/function methodOptionsMarkup\([\s\S]*?methodCategories\.map\(section=>[\s\S]*?ids\.includes\(option\.profile\.id/);
  assert.match(main,/<optgroup label="\$\{esc\(section\.title\)\}"/);
  assert.match(main,/<optgroup label="自由灵修">/);
});

test('common controls share the method metadata row and resource defaults stay compact in the card heading',async()=>{
  const {readFile}=await import('node:fs/promises');
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  const css=await readFile(new URL('../src/reading.css',import.meta.url),'utf8');
  assert.match(main,/method-card-footer.*commonPresetControl\(p\)/s);
  assert.match(main,/data-common-preset-menu=/);
  assert.match(main,/data-common-preset-id=/);
  assert.match(main,/class="common-preset-choice/);
  assert.match(main,/aria-label="收起常用方案选项"/);
  assert.match(main,/daily-source-heading.*defaultResourceActions\(source,true\)/s);
  assert.match(main,/class="daily-source-open" data-daily-source=/);
  assert.doesNotMatch(main,/default-resource-badge/);
  assert.match(main,/清晨.*默认/);
  assert.match(css,/\.method-card-footer \{ display:flex; align-items:flex-end/);
  assert.match(css,/\.default-resource-actions\.in-card \{ position:relative/);
  assert.match(css,/\.daily-source-frame \.daily-source-card \{ position:relative; display:grid/);
});

test('Keller common setting applies to the method group and stores a preferred plan',async()=>{
  const keller=profiles.find(profile=>profile.id==='keller-daily-prayer');
  assert.deepEqual(keller.presets.map(preset=>preset.title),['入门','晨祷','晚祷']);
  assert.equal(keller.presets.some(preset=>preset.title.includes('分钟')),false);
  const main=await (await import('node:fs/promises')).readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  const detailStart=main.indexOf('function methodDetail()');
  const detail=main.slice(detailStart,main.indexOf('\nfunction ',detailStart+10));
  assert.match(detail,/method-common-setting.*commonPresetControl\(p\)/s);
  assert.doesNotMatch(detail,/commonMethodButton\(p,guide\)/);
  const settings=await (await import('node:fs/promises')).readFile(new URL('../src/personal-devotional-settings.ts',import.meta.url),'utf8');
  assert.match(settings,/Preferred preset for the common method, not a second common method/);
});

test('Spurgeon Modern English data includes all dates and both complete reading slots', () => {
  const entries=dailyEntriesBySource['spurgeon-morning-evening'];
  const source=dailySources.find(item=>item.id==='spurgeon-morning-evening');
  assert.equal(source.indexStatus, 'available');
  assert.equal(source.contentType, 'devotional_and_reference');
  assert.deepEqual(source.slots.map(slot=>slot.id), ['morning','evening']);
  assert.equal(entries.length, 732);
  assert.equal(new Set(entries.map(entry=>`${entry.date}:${entry.slot}`)).size, 732);
  assert.ok(entries.every(entry=>entry.scriptureRefs.length>0 && entry.sourceReference && entry.slot));
  for (let month=1; month<=12; month++) {
    const days=new Date(Date.UTC(2024,month,0)).getUTCDate();
    for (let day=1; day<=days; day++) {
      const date=`${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      for (const slot of ['morning','evening']) assert.ok(entries.some(entry=>entry.date===date&&entry.slot===slot), `${date} ${slot}`);
    }
  }
  assert.equal(sourceEntryForDate(source.id,'2028-02-29','morning').date, '02-29');
  assert.equal(sourceEntryForDate(source.id,'2028-02-29','evening').slot, 'evening');
  assert.equal(sourceEntryForDate(source.id,'2027-02-29','morning'), undefined);
  assert.equal(sourceEntryForDate(source.id,'2026-01-01','morning').sourceReference, 'Joshua 5:12');
});

test('every Spurgeon reference is a distinct parseable CUVS range', async () => {
  const {readFile} = await import('node:fs/promises');
  const bible=JSON.parse(await readFile(new URL('../public/bible/cuvs.json', import.meta.url), 'utf8')).books;
  const byName=new Map(bible.map(book=>[book.name,book]));
  for (const entry of dailyEntriesBySource['spurgeon-morning-evening']) for (const ref of entry.scriptureRefs) {
    const match=ref.match(/^(.+) (\d+):(\d+)(?:[–—-](?:(\d+):)?(\d+))?$/);
    assert.ok(match, `${entry.date} ${entry.slot}: ${ref}`);
    const [,name,chapter,verse,endChapter,endVerse]=match;
    const book=byName.get(name);
    assert.ok(book, `${ref} book`);
    const lastChapter=Number(endChapter||chapter), lastVerse=Number(endVerse||verse);
    assert.ok(Number(chapter)>=1&&lastChapter<=book.chapters.length&&lastChapter>=Number(chapter), ref);
    assert.ok(Number(verse)>=1&&Number(verse)<=book.chapters[Number(chapter)-1].length, ref);
    assert.ok(lastVerse>=1&&lastVerse<=book.chapters[lastChapter-1].length, ref);
  }
});

test('full Spurgeon reading text is bundled locally for all 732 date slots', async () => {
  const {readFile} = await import('node:fs/promises');
  const readings=JSON.parse(await readFile(new URL('../public/data/spurgeon_morning_evening_text.json', import.meta.url), 'utf8'));
  assert.equal(readings.length, 732);
  assert.equal(new Set(readings.map(reading=>reading.key)).size, 732);
  assert.ok(readings.every(reading=>reading.scriptureQuote && reading.text?.length && reading.text.join('').trim().length>100));
  assert.ok(readings.some(reading=>reading.key==='02-29:morning'));
  assert.ok(readings.some(reading=>reading.key==='02-29:evening'));
});

test('Spurgeon devotional typography matches the Prayer chapter reader', async () => {
  const {readFile} = await import('node:fs/promises');
  const [readingCss, styleCss]=await Promise.all([
    readFile(new URL('../src/reading.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/style.css', import.meta.url), 'utf8'),
  ]);
  assert.match(readingCss, /\.chapter-content \{ font-size: 1\.125rem; line-height: 1\.95; \}/);
  assert.match(readingCss, /\.chapter-content \{ font-family:var\(--sans\); color:var\(--ink\); line-height:1\.9; \}/);
  assert.match(readingCss, /\.chapter-content \{ font-size:1\.03rem; \}/);
  assert.match(styleCss, /\.devotional-reading>div\{font:1\.125rem\/1\.9 var\(--sans\);/);
  assert.match(styleCss, /\.devotional-reading blockquote\{[^}]*font:italic 1\.125rem\/1\.9 var\(--sans\)/);
  assert.match(styleCss, /\.devotional-reading blockquote,\.devotional-reading>div\{font-size:1\.03rem;line-height:1\.9\}/);
  assert.match(readingCss, /\.daily-home-heading h3 \{[^}]*font:600 22px\/1\.4 var\(--serif\);/);
  assert.match(readingCss, /\.daily-library \.daily-source-card b \{ font:500 19px\/1\.55 var\(--serif\);/);
  assert.match(readingCss, /\.resource-info h2 \{ font-size:26px; \}/);
  assert.match(readingCss, /\.resource-cn-title \{ font:500 19px\/1\.55 var\(--serif\);/);
  assert.match(readingCss, /\.calendar-head h2 \{ flex:1 0 100%; font-size:21px; \}/);
});

test('daily devotional choices show scripture text without range selectors', async () => {
  const {readFile}=await import('node:fs/promises');
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/value="custom"[\s\S]*?> 自定义经文<\/label>/);
  assert.doesNotMatch(main,/value="custom"[\s\S]*?> 自定义经文（默认）<\/label>/);
  assert.match(main,/s\.devotionalOrigin \? `<div class="selected-daily-scripture"/);
  assert.match(main,/p\.scripture==='optional'&&!s\.scripture&&s\.scriptureOriginChoice!=='custom' \? '<p class="translation-credit">本次操练不使用经文。<\/p>'/);
  assert.match(main,/entry\.scriptureRefs\.map\(reference =>/);
});

test('calendar date formatting follows local date fields', () => {
  assert.equal(localCalendarDate(new Date(2026, 0, 2, 23, 59)), '2026-01-02');
});

test('optional devotional origin is validated while old sessions remain compatible', () => {
  assert.equal(isDevotionalOrigin(undefined), false);
  assert.equal(isDevotionalOrigin({sourceId:'new-morning-mercies',sourceTitle:'NMM',entryDate:'2026-12-15',originalScriptureRef:'约翰福音 1:1'}), true);
  assert.equal(isDevotionalOrigin({sourceId:'spurgeon-morning-evening',sourceTitle:'Spurgeon · 清晨甘露',entryDate:'2026-02-29',originalScriptureRef:'约书亚记 5:12',slot:'morning'}), true);
  assert.equal(isDevotionalOrigin({sourceId:'spurgeon-morning-evening',sourceTitle:'Spurgeon',entryDate:'2026-02-29',originalScriptureRef:'约书亚记 5:12',slot:'noon'}), false);
  assert.equal(isDevotionalOrigin({sourceId:'x',sourceTitle:'x',entryDate:'2026-2-3',originalScriptureRef:'x'}), false);
});
