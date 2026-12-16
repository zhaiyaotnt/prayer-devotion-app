#!/usr/bin/env python3
"""Convert the CC0 Common Weal Press EPUB to the app's static devotional JSON."""
import argparse
import hashlib
import json
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

BOOK_NAMES = {
    'Genesis':'创世记','Exodus':'出埃及记','Leviticus':'利未记','Numbers':'民数记','Deuteronomy':'申命记',
    'Joshua':'约书亚记','Judges':'士师记','Ruth':'路得记','1 Samuel':'撒母耳记上','2 Samuel':'撒母耳记下',
    '1 Kings':'列王纪上','2 Kings':'列王纪下','1 Chronicles':'历代志上','2 Chronicles':'历代志下',
    'Ezra':'以斯拉记','Nehemiah':'尼希米记','Esther':'以斯帖记','Job':'约伯记','Psalm':'诗篇','Proverbs':'箴言',
    'Ecclesiastes':'传道书','Song of Solomon':'雅歌','Isaiah':'以赛亚书','Jeremiah':'耶利米书',
    'Lamentations':'耶利米哀歌','Ezekiel':'以西结书','Daniel':'但以理书','Hosea':'何西阿书','Joel':'约珥书',
    'Amos':'阿摩司书','Obadiah':'俄巴底亚书','Jonah':'约拿书','Micah':'弥迦书','Nahum':'那鸿书',
    'Habakkuk':'哈巴谷书','Zephaniah':'西番雅书','Haggai':'哈该书','Zechariah':'撒迦利亚书','Malachi':'玛拉基书',
    'Matthew':'马太福音','Mark':'马可福音','Luke':'路加福音','John':'约翰福音','Acts':'使徒行传',
    'Romans':'罗马书','1 Corinthians':'哥林多前书','2 Corinthians':'哥林多后书','Galatians':'加拉太书',
    'Ephesians':'以弗所书','Philippians':'腓立比书','Colossians':'歌罗西书',
    '1 Thessalonians':'帖撒罗尼迦前书','2 Thessalonians':'帖撒罗尼迦后书',
    '1 Timothy':'提摩太前书','2 Timothy':'提摩太后书','Titus':'提多书','Philemon':'腓利门书',
    'Hebrews':'希伯来书','James':'雅各书','1 Peter':'彼得前书','2 Peter':'彼得后书','1 John':'约翰一书',
    '2 John':'约翰二书','3 John':'约翰三书','Jude':'犹大书','Revelation':'启示录',
}
SINGLE_CHAPTER = {'Obadiah', 'Philemon', '2 John', '3 John', 'Jude'}
NS = {'x': 'http://www.w3.org/1999/xhtml'}
READING_FILE = re.compile(r'OEBPS/readings-(\d{4})-(morning|evening)\.xhtml$')
REFERENCE = re.compile(r'^(\d+):(\d+)(?:\s*[–—-]\s*(?:(\d+):)?(\d+))?(?:\s*,\s*(\d+(?:\s*,\s*\d+)*))?$')


def normalize_reference(source: str) -> list[str]:
    source = source.strip()
    books = sorted(BOOK_NAMES, key=len, reverse=True)
    book = next((name for name in books if source.startswith(name + ' ')), None)
    if book is None:
        raise ValueError(f'Unknown scripture book: {source}')
    citation = source[len(book):].strip()
    if ':' not in citation and book in SINGLE_CHAPTER:
        if not citation.isdigit():
            raise ValueError(f'Invalid single-chapter reference: {source}')
        return [f'{BOOK_NAMES[book]} 1:{citation}']
    match = REFERENCE.fullmatch(citation)
    if not match:
        raise ValueError(f'Unsupported scripture reference: {source}')
    chapter, verse, end_chapter, end_verse, extra = match.groups()
    base = f'{BOOK_NAMES[book]} {chapter}:{verse}'
    if end_verse:
        base += f'–{end_chapter + ":" if end_chapter else ""}{end_verse}'
    refs = [base]
    if extra:
        refs.extend(f'{BOOK_NAMES[book]} {chapter}:{v.strip()}' for v in extra.split(','))
    return refs


def plain_text(element: ET.Element) -> str:
    return ''.join(element.itertext()).strip()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('epub', type=Path)
    parser.add_argument('--bible', type=Path, default=Path('public/bible/cuvs.json'))
    parser.add_argument('--output', type=Path, default=Path('src/spurgeon_morning_evening_index.json'))
    parser.add_argument('--content-output', type=Path, default=Path('public/data/spurgeon_morning_evening_text.json'))
    args = parser.parse_args()
    digest = hashlib.sha256(args.epub.read_bytes()).hexdigest()
    bible = json.loads(args.bible.read_text())['books']
    bible_names = {book['name']: book for book in bible}
    entries = []
    readings = []
    with zipfile.ZipFile(args.epub) as archive:
        files = sorted((name for name in archive.namelist() if READING_FILE.fullmatch(name)))
        for filename in files:
            match = READING_FILE.fullmatch(filename)
            date, slot = match.groups()
            root = ET.fromstring(archive.read(filename))
            paragraphs = root.findall('.//x:p', NS)
            if len(paragraphs) < 2:
                raise ValueError(f'Missing quoted scripture or devotional text: {filename}')
            reference_spans = paragraphs[0].findall('.//x:span', NS)
            source_ref = plain_text(reference_spans[-1]).removeprefix('—').strip() if reference_spans else ''
            scripture_refs = normalize_reference(source_ref)
            quote = ' '.join(plain_text(em) for em in paragraphs[0].findall('.//x:em', NS)).strip()
            devotional = [plain_text(p) for p in paragraphs[1:]]
            devotional = [text for text in devotional if text]
            if not quote or not devotional:
                raise ValueError(f'Empty reading content: {filename}')
            for ref in scripture_refs:
                bookname, rest = ref.rsplit(' ', 1)
                book = bible_names.get(bookname)
                citation = re.fullmatch(r'(\d+):(\d+)(?:[–—-](?:(\d+):)?(\d+))?', rest)
                if book is None or citation is None:
                    raise ValueError(f'Reference is not supported by bundled Bible parser: {ref}')
                chapter, verse, end_chapter, end_verse = citation.groups()
                start_chapter, start_verse = int(chapter), int(verse)
                finish_chapter = int(end_chapter or chapter)
                finish_verse = int(end_verse or verse)
                if start_chapter < 1 or finish_chapter > len(book['chapters']) or finish_chapter < start_chapter:
                    raise ValueError(f'Invalid chapter range: {ref}')
                if start_verse < 1 or start_verse > len(book['chapters'][start_chapter - 1]):
                    raise ValueError(f'Invalid start verse: {ref}')
                if finish_verse < 1 or finish_verse > len(book['chapters'][finish_chapter - 1]):
                    raise ValueError(f'Invalid end verse: {ref}')
            entries.append({
                'date': date[:2] + '-' + date[2:],
                'slot': slot,
                'scriptureRefs': scripture_refs,
                'sourceReference': source_ref,
            })
            readings.append({'key':f'{date[:2]}-{date[2:]}:{slot}','scriptureQuote':quote,'text':devotional})
    expected = {(f'{month:02d}-{day:02d}', slot) for month, days in enumerate(
        [31,29,31,30,31,30,31,31,30,31,30,31], 1) for day in range(1, days + 1)
        for slot in ('morning', 'evening')}
    actual = {(entry['date'], entry['slot']) for entry in entries}
    if len(entries) != 732 or actual != expected:
        missing, extra = expected - actual, actual - expected
        raise ValueError(f'Expected all 732 date/slot readings; got {len(entries)}. Missing={sorted(missing)[:5]}, extra={sorted(extra)[:5]}')
    args.output.write_text(json.dumps(entries, ensure_ascii=False, separators=(',', ':')) + '\n')
    args.content_output.parent.mkdir(parents=True, exist_ok=True)
    args.content_output.write_text(json.dumps(readings, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(f'Wrote {len(entries)} readings, {sum(len(e["scriptureRefs"]) for e in entries)} selectable references')
    print(f'Wrote full text for {len(readings)} readings')
    print(f'Source EPUB SHA-256: {digest}')


if __name__ == '__main__':
    main()
