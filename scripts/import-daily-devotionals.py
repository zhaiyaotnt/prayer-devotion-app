#!/usr/bin/env python3
"""Import documented public-domain devotional indexes into bundled JSON.

The source files are downloaded separately and never requested at runtime.
Run with --miller-html and --daily-dir pointing at the original source files.
"""
from __future__ import annotations

import argparse
import calendar
import html
import json
import re
import struct
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MONTHS = {name: i for i, name in enumerate(calendar.month_name) if name}

BOOKS = {
    'Ge':'创世记','Gen':'创世记','Ex':'出埃及记','Exo':'出埃及记','Le':'利未记','Lev':'利未记','Nu':'民数记','Num':'民数记','De':'申命记','Deu':'申命记',
    'Jos':'约书亚记','Jdg':'士师记','Judg':'士师记','Ru':'路得记','Ruth':'路得记','1Sa':'撒母耳记上','2Sa':'撒母耳记下','1Ki':'列王纪上','2Ki':'列王纪下',
    '1Ch':'历代志上','2Ch':'历代志下','Ezr':'以斯拉记','Ne':'尼希米记','Neh':'尼希米记','Es':'以斯帖记','Est':'以斯帖记','Job':'约伯记',
    'Ps':'诗篇','Psa':'诗篇','Pro':'箴言','Pr':'箴言','Ec':'传道书','Ecc':'传道书','So':'雅歌','Song':'雅歌','Ca':'雅歌','Isa':'以赛亚书','Is':'以赛亚书',
    'Jer':'耶利米书','Je':'耶利米书','La':'耶利米哀歌','Lam':'耶利米哀歌','Eze':'以西结书','Ezk':'以西结书','Da':'但以理书','Dan':'但以理书','Ho':'何西阿书','Hos':'何西阿书',
    'Joe':'约珥书','Joel':'约珥书','Am':'阿摩司书','Ob':'俄巴底亚书','Oba':'俄巴底亚书','Jon':'约拿书','Mic':'弥迦书','Mi':'弥迦书','Na':'那鸿书','Nah':'那鸿书',
    'Hab':'哈巴谷书','Zep':'西番雅书','Zeph':'西番雅书','Hag':'哈该书','Zec':'撒迦利亚书','Zech':'撒迦利亚书','Mal':'玛拉基书',
    'Mt':'马太福音','Mat':'马太福音','Mr':'马可福音','Mk':'马可福音','Mar':'马可福音','Lu':'路加福音','Luk':'路加福音','Joh':'约翰福音','Jn':'约翰福音','Ac':'使徒行传','Act':'使徒行传',
    'Ro':'罗马书','Rom':'罗马书','1Co':'哥林多前书','2Co':'哥林多后书','Ga':'加拉太书','Gal':'加拉太书','Eph':'以弗所书','Php':'腓立比书','Phi':'腓立比书','Col':'歌罗西书',
    '1Th':'帖撒罗尼迦前书','2Th':'帖撒罗尼迦后书','1Ti':'提摩太前书','2Ti':'提摩太后书','Tit':'提多书','Phm':'腓利门书','Phile':'腓利门书','Heb':'希伯来书','He':'希伯来书','Co':'歌罗西书',
    'Jas':'雅各书','Jam':'雅各书','1Pe':'彼得前书','2Pe':'彼得后书','1Jo':'约翰一书','1Joh':'约翰一书','1John':'约翰一书','2Jo':'约翰二书','2Joh':'约翰二书','2John':'约翰二书','3Jo':'约翰三书','3Joh':'约翰三书','3John':'约翰三书','Jude':'犹大书','Jud':'士师记','Re':'启示录','Rev':'启示录',
}
BOOKS_CASEFOLD = {name.casefold(): local for name, local in BOOKS.items()}
ENGLISH_BOOKS = [
    ('1 Thessalonians','帖撒罗尼迦前书'),('2 Thessalonians','帖撒罗尼迦后书'),('1 Corinthians','哥林多前书'),('2 Corinthians','哥林多后书'),
    ('1 Chronicles','历代志上'),('2 Chronicles','历代志下'),('1 Timothy','提摩太前书'),('2 Timothy','提摩太后书'),('1 Samuel','撒母耳记上'),('2 Samuel','撒母耳记下'),
    ('1 Kings','列王纪上'),('2 Kings','列王纪下'),('1 Peter','彼得前书'),('2 Peter','彼得后书'),('1 John','约翰一书'),('2 John','约翰二书'),('3 John','约翰三书'),
    ('Song of Solomon','雅歌'),('Song of Songs','雅歌'),('Psalms','诗篇'),('Psalm','诗篇'),('Genesis','创世记'),('Exodus','出埃及记'),('Leviticus','利未记'),('Numbers','民数记'),
    ('Deuteronomy','申命记'),('Joshua','约书亚记'),('Judges','士师记'),('Ruth','路得记'),('Nehemiah','尼希米记'),('Esther','以斯帖记'),('Proverbs','箴言'),('Ecclesiastes','传道书'),
    ('Isaiah','以赛亚书'),('Jeremiah','耶利米书'),('Lamentations','耶利米哀歌'),('Ezekiel','以西结书'),('Daniel','但以理书'),('Hosea','何西阿书'),('Joel','约珥书'),('Amos','阿摩司书'),
    ('Obadiah','俄巴底亚书'),('Jonah','约拿书'),('Micah','弥迦书'),('Nahum','那鸿书'),('Habakkuk','哈巴谷书'),('Zephaniah','西番雅书'),('Haggai','哈该书'),('Zechariah','撒迦利亚书'),
    ('Malachi','玛拉基书'),('Matthew','马太福音'),('Mark','马可福音'),('Luke','路加福音'),('John','约翰福音'),('Acts','使徒行传'),('Romans','罗马书'),('Galatians','加拉太书'),
    ('Ephesians','以弗所书'),('Philippians','腓立比书'),('Colossians','歌罗西书'),('Titus','提多书'),('Philemon','腓利门书'),('Hebrews','希伯来书'),('James','雅各书'),('Jude','犹大书'),
    ('Revelation','启示录'),('Job','约伯记'),('Ezra','以斯拉记'),('Psalter','诗篇'),('Proverbs','箴言'),
]
ENGLISH_BOOKS.sort(key=lambda row: len(row[0]), reverse=True)
BOOK_PATTERN = '|'.join(re.escape(name) for name, _ in ENGLISH_BOOKS)
MILLER_REF = re.compile(rf'(?<![\w])((?:{BOOK_PATTERN}))\s+(\d{{1,3}}):([\d,\s–—-]+)\.?\s*$')


class Paragraphs(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.items: list[str] = []
        self.active = False
        self.parts: list[str] = []

    def handle_starttag(self, tag, attrs):
        if tag == 'p':
            self.active, self.parts = True, []
        elif tag == 'br' and self.active:
            self.parts.append(' ')

    def handle_data(self, data):
        if self.active:
            self.parts.append(data)

    def handle_entityref(self, name):
        if self.active:
            self.parts.append(html.unescape(f'&{name};'))

    def handle_charref(self, name):
        if self.active:
            self.parts.append(html.unescape(f'&#{name};'))

    def handle_endtag(self, tag):
        if tag == 'p' and self.active:
            value = re.sub(r'\s+', ' ', ''.join(self.parts)).strip()
            self.items.append(value)
            self.active = False


class TextParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []

    def handle_starttag(self, tag, attrs):
        if tag == 'br': self.parts.append(' ')

    def handle_data(self, data): self.parts.append(data)


def plain(fragment: str) -> str:
    parser = TextParser(); parser.feed(fragment)
    return re.sub(r'\s+', ' ', ''.join(parser.parts)).strip()


def normalize_english_reference(book: str, chapter: str, verses: str) -> list[str]:
    local = dict(ENGLISH_BOOKS).get(book)
    if not local: raise ValueError(f'Unsupported English Bible book {book!r}')
    pieces = re.split(r'[,，]', re.sub(r'\s+', '', verses))
    ranges: list[tuple[int, int]] = []
    for piece in pieces:
        piece = piece.strip().replace('–', '-').replace('—', '-')
        if '-' in piece:
            first, last = piece.split('-', 1)
        else:
            first = last = piece
        start, end = int(first), int(last)
        if ranges and start == ranges[-1][1] + 1:
            ranges[-1] = (ranges[-1][0], end)
        else:
            ranges.append((start, end))
    return [f'{local} {chapter}:{start}' + (f'-{end}' if end != start else '') for start, end in ranges]


def extract_miller(path: Path) -> tuple[list[dict], list[dict]]:
    parser = Paragraphs()
    parser.feed(path.read_bytes().decode('cp1252'))
    date_re = re.compile(r'^(' + '|'.join(MONTHS) + r')\s+(\d{1,2})(?:\.|\s)+\s*(.*)$')
    found: list[tuple[str, int, str, list[str]]] = []
    i = 0
    while i < len(parser.items):
        text = parser.items[i]
        match = date_re.match(text)
        if not match:
            i += 1; continue
        month, day, title = match.group(1), int(match.group(2)), match.group(3).strip()
        j = i + 1
        while j < len(parser.items) and not date_re.match(parser.items[j]): j += 1
        found.append((month, day, title, parser.items[i + 1:j]))
        i = j

    # These two duplicate dates are corroborated by the original 1909 scan's
    # page headings and by the sequence of adjacent readings.
    march = [row for row in found if row[0] == 'March' and row[1] == 26]
    september = [row for row in found if row[0] == 'September' and row[1] == 2]
    if len(march) != 2 or len(september) != 2: raise ValueError('Expected source duplicate dates changed')
    seen_march = seen_september = 0
    corrected = []
    for month, day, title, paras in found:
        if month == 'March' and day == 26:
            seen_march += 1
            if seen_march == 1: day = 25
        if month == 'September' and day == 2:
            seen_september += 1
            if seen_september == 2: day = 21
        corrected.append((month, day, title, paras))

    readings: list[dict] = []
    for month, day, title, paragraphs in corrected:
        if not paragraphs: raise ValueError(f'Missing text for {month} {day}: {title}')
        citation_index = next((n for n, paragraph in enumerate(paragraphs)
                               if MILLER_REF.search(paragraph)), None)
        if citation_index is None:
            raise ValueError(f'Could not parse Miller reference for {month} {day}: {paragraphs[0][-100:]}')
        quote = ' '.join(paragraphs[:citation_index + 1])
        match = MILLER_REF.search(paragraphs[citation_index])
        assert match is not None
        book, chapter, verses = match.groups()
        source_ref = f'{book} {chapter}:{verses.rstrip(".")}'
        quote_text = (' '.join(paragraphs[:citation_index]) + ' ' + paragraphs[citation_index][:match.start()]).strip(' .\u2014-')
        key = f'{MONTHS[month]:02d}-{day:02d}'
        readings.append({'key': key, 'title': title, 'scriptureQuote': quote_text,
                         'scriptureRefs': normalize_english_reference(book, chapter, verses.rstrip('.')),
                         'sourceReference': source_ref, 'text': [p for p in paragraphs[citation_index + 1:] if p]})

    supplements = json.loads((ROOT / 'scripts/miller-scan-supplement.json').read_text())
    by_key = {reading['key']: reading for reading in readings}
    for row in supplements:
        if row['key'] in by_key: raise ValueError(f'Supplement overlaps Grace Gems {row["key"]}')
        readings.append(row)
    readings.sort(key=lambda r: (int(r['key'][:2]), int(r['key'][3:])))
    expected = {f'{month:02d}-{day:02d}' for month in range(1, 13) for day in range(1, calendar.monthrange(2024, month)[1] + 1)}
    counts = Counter(row['key'] for row in readings)
    if set(counts) != expected or any(count != 1 for count in counts.values()):
        raise ValueError(f'Miller coverage gap or duplicate. Missing={sorted(expected-set(counts))}, dupes={[k for k,v in counts.items() if v!=1]}')
    return readings, supplements


def parse_sword_ref_tokens(value: str) -> list[str]:
    tokens = value.split()
    book: str | None = None
    chapter: int | None = None
    out: list[str] = []
    index = 0
    while index < len(tokens):
        token = tokens[index].rstrip('.,;')
        index += 1
        if token.casefold() in BOOKS_CASEFOLD:
            book = BOOKS_CASEFOLD[token.casefold()]
            if index >= len(tokens): raise ValueError(f'Missing passage after {token}')
            token = tokens[index].rstrip('.,;'); index += 1
            m = re.fullmatch(r'(\d+)[:.]([\d,\-]+)', token)
            if not m: raise ValueError(f'Invalid SWORD reference token {token!r} in {value!r}')
            chapter = int(m.group(1)); verses = m.group(2)
        else:
            if book is None: raise ValueError(f'Passage starts without book in {value!r}')
            m = re.fullmatch(r'(\d+)[:.]([\d,\-]+)', token)
            if m:
                chapter, verses = int(m.group(1)), m.group(2)
            elif re.fullmatch(r'[\d,\-]+', token) and chapter is not None:
                verses = token
            else:
                raise ValueError(f'Unrecognized SWORD reference token {token!r} in {value!r}')
        ranges: list[tuple[int,int]] = []
        for part in verses.split(','):
            if '-' in part:
                start, end = part.split('-', 1)
            else:
                start = end = part
            start_num, end_num = int(start), int(end)
            if ranges and start_num == ranges[-1][1] + 1:
                ranges[-1] = (ranges[-1][0], end_num)
            else:
                ranges.append((start_num, end_num))
        out.extend(f'{book} {chapter}:{start}' + (f'-{end}' if end != start else '') for start, end in ranges)
    return out


def clean_theme(section: str) -> str:
    section = re.sub(r'^\s*<i>(?:Morning|Evening)</i>\s*:\s*<br\s*/?>\s*', '', section, flags=re.I)
    section = re.sub(r'^(?:<br\s*/?>\s*)+', '', section, flags=re.I)
    section = re.split(r'<br\s*/?>\s*<br\s*/?>', section, maxsplit=1, flags=re.I)[0]
    return plain(section).strip(' .')


def extract_daily_light(directory: Path) -> list[dict]:
    dat = (directory / 'daily.dat').read_bytes()
    index = (directory / 'daily.idx').read_bytes()
    if len(index) % 6: raise ValueError('Invalid SWORD .idx size')
    rows: list[dict] = []
    for i in range(1, len(index) // 6):
        offset, size = struct.unpack_from('<IH', index, i * 6)
        record = dat[offset:offset + size].decode('cp1252')
        date_match = re.match(r'(\d{2})\.(\d{2})\r?\n', record)
        if not date_match: raise ValueError(f'Invalid SWORD date header at record {i}')
        date = f'{date_match.group(1)}-{date_match.group(2)}'
        body = record[date_match.end():]
        boundaries = list(re.finditer(r'<i>(Morning|Evening)</i>\s*:', body, re.I))
        if [m.group(1).lower() for m in boundaries] != ['morning', 'evening']:
            raise ValueError(f'Expected morning and evening labels for {date}')
        for slot_index, boundary in enumerate(boundaries):
            end = boundaries[slot_index + 1].start() if slot_index + 1 < len(boundaries) else len(body)
            section = body[boundary.start():end]
            groups = re.findall(r'<scripRef[^>]*\bpassage="([^"]+)"', section, re.I)
            if not groups: raise ValueError(f'No passage references for {date} {boundary.group(1)}')
            refs = [ref for group in groups for ref in parse_sword_ref_tokens(group)]
            if not refs: raise ValueError(f'Empty references for {date} {boundary.group(1)}')
            rows.append({'date': date, 'slot': boundary.group(1).lower(), 'title': clean_theme(section),
                         'scriptureRefs': refs, 'sourceReference': ' | '.join(groups)})
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--miller-html', type=Path, required=True)
    ap.add_argument('--daily-dir', type=Path, required=True, help='SWORD module folder containing daily.dat and daily.idx')
    args = ap.parse_args()
    miller, supplements = extract_miller(args.miller_html)
    daily = extract_daily_light(args.daily_dir)
    output = ROOT / 'public/data'
    output.mkdir(exist_ok=True)
    (output / 'miller_come_ye_apart_text.json').write_text(json.dumps(miller, ensure_ascii=False, indent=2) + '\n')
    (output / 'daily_light_index.json').write_text(json.dumps(daily, ensure_ascii=False, indent=2) + '\n')
    miller_index = [{key: row[key] for key in ('key', 'title', 'scriptureRefs', 'sourceReference')} for row in miller]
    (ROOT / 'src/miller_come_ye_apart_index.json').write_text(json.dumps(miller_index, ensure_ascii=False, indent=2) + '\n')
    print(f'Wrote {len(miller)} Miller readings, including {len(supplements)} scan OCR supplements.')
    print(f'Wrote {len(daily)} Daily Light slot entries.')


if __name__ == '__main__': main()
