import test from 'node:test';
import assert from 'node:assert/strict';
import { profiles } from '../src/profiles.ts';
import { dailyEntriesBySource, dailyEntryForDate, dailyEntryReferenceLabel, dailyReferenceAllowed, dailySourcePolicy, dailySources, isDevotionalOrigin, localCalendarDate, methodCategories, sourceEntryForDate } from '../src/devotional-sources.ts';

test('six categories include all current profiles once and preserve method count', () => {
  const mapped = methodCategories.flatMap(section => section.ids);
  assert.equal(methodCategories.length, 6);
  assert.equal(new Set(mapped).size, 15);
  assert.deepEqual([...mapped].sort(), profiles.map(p => p.id).sort());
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
