import { esc } from './html';
import { profiles } from './profiles';

const sources = import.meta.glob('../chapters/CHAPTER_*.md', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;

// Section IDs are independent of the headings displayed to readers.
const anchors: Record<number, Record<string, string>> = {
  6: {
    '一、奥古斯丁': 'augustine-prayer-source',
    '2. 借经文预备心': 'luther-prayer-source',
    '3. 展开主祷文': 'lords-prayer-source'
  },
  7: { '1. 喜乐的敬畏': 'calvin-prayer-source' },
  8: { '2. 我们在天上的父': 'lords-prayer-chapter-source' },
  9: { '一、祷告是什么': 'prayer-touchstones' },
  10: { '4. 专注思想': 'owen-meditation-source', '5. 使心归向': 'luther-meditation-source' },
  11: { '4. 抓住基督的爱': 'christ-love-source', '5. 基督的面': 'owen-contemplation-source' },
  12: { '3. 重整爱的次序': 'ordered-loves-source', '5. 赞美的习惯': 'praise-habit-source' },
  13: { '4. 约翰·欧文论治死罪': 'owen-killing-sin-source', '5. 自省与悔改': 'examination-source' },
  14: { '3. 我们应当怎样求': 'packer-petition-source', '4. 祈求的两个目的': 'evening-trust-source' },
  15: {
    '1. 每日祷告的历史': 'muller-source',
    '3. 每日祷告的模式': 'daily-prayer-source',
    '4. 以诗篇祷告': 'psalm-prayer-source'
  }
};

function inline(text: string) {
  return esc(text).replace(/\*\*([^*]+)\*\*|\*([^*]+)\*/g, (_, bold, italic) =>
    bold ? `<strong>${bold}</strong>` : `<em>${italic}</em>`);
}

// The companion files use headings, paragraphs, ordered lists and nested bullets.
const listItem = /^( *)([-*]|\d+\.) (.+)$/;
function renderList(lines: string[], start: number): [string, number] {
  const [, indent, marker] = lines[start].match(listItem)!;
  const tag = marker.endsWith('.') ? 'ol' : 'ul';
  let html = `<${tag}>`;
  let index = start;
  for (let item = lines[index]?.match(listItem); item?.[1] === indent; item = lines[index]?.match(listItem)) {
    html += `<li>${inline(item[3])}`;
    index++;
    const next = lines[index]?.match(listItem);
    if (next && next[1].length > indent.length) {
      const [nested, end] = renderList(lines, index);
      html += nested;
      index = end;
    }
    html += '</li>';
  }
  return [html + `</${tag}>`, index];
}

function loadChapter(number: number, markdown: string) {
  const [heading, ...rawLines] = markdown.trim().split(/\r?\n/);
  const titleLine = heading.replace(/^# 第[^： ]+章[： ]+/, '');
  const bilingual = titleLine.match(/^(.*)（([^）]+)）$/);
  const title = bilingual?.[1] ?? titleLine;
  const subtitle = bilingual?.[2] ?? rawLines[0].replace(/^\*|\*$/g, '');
  const end = rawLines.findIndex(line => /^# 第二部分|^## (?:Practice Profile|(?:Codex )?(?:内容)?导入说明)/.test(line));
  const lines = rawLines.slice(bilingual ? 0 : 1, end < 0 ? undefined : end);
  const html: string[] = [];
  const sections: {id: string; label: string; level: number}[] = [];
  let sectionIndex = 0;
  const openSections: {level: number; links: string}[] = [];
  function finishSections(nextLevel: number) {
    while (openSections.length && openSections[openSections.length - 1].level >= nextLevel) {
      const {links} = openSections.pop()!;
      html.push(`<nav class="chapter-methods" aria-label="本节相关灵修方法"><span>相关灵修方法</span>${links}</nav>`);
    }
  }
  for (let index = 0; index < lines.length;) {
    const line = lines[index++];
    if (!line.trim() || line === '---' || line.startsWith('# 第一部分')) continue;
    const heading = line.match(/^(#{2,4}) (.+)$/);
    if (heading) {
      const [, hashes, label] = heading;
      const anchor = Object.entries(anchors[number] ?? {}).find(([prefix]) => label.startsWith(prefix))?.[1];
      const level = hashes.length;
      finishSections(level);
      const tag = `h${level}`;
      const displayLabel = label === 'Summary' ? '章节概览' : label === 'Deep Dive' ? '深入阅读' : label;
      const id = anchor ?? `sec-${number}-${sectionIndex++}`;
      html.push(`<${tag} id="${id}">${inline(displayLabel)}</${tag}>`);
      if (level <= 3) sections.push({id, label: displayLabel, level});
      if (anchor) {
        const related = profiles.filter(profile => profile.sources.some(([chapter, section]) => chapter === number && section === anchor));
        if (related.length) openSections.push({level, links: related.map(profile =>
          `<button class="chapter-method-link" data-method-open="${profile.id}">${esc(profile.title)} <span aria-hidden="true">→</span></button>`
        ).join('')});
      }
    } else if (listItem.test(line)) {
      const [list, next] = renderList(lines, index - 1);
      html.push(list);
      index = next;
    } else {
      html.push(line.startsWith('来源：')
        ? `<p class="chapter-source-note">Timothy Keller《祷告》第${number}章 · 中文伴读</p>`
        : `<p>${inline(line)}</p>`);
    }
  }
  finishSections(0);
  return { number, title, subtitle, sections, content: `<article class="chapter-content">${html.join('')}</article>` };
}

export const chapters = Object.entries(sources).map(([path, markdown]) =>
  loadChapter(Number(path.match(/CHAPTER_(\d+)\.md$/)![1]), markdown)
).sort((a, b) => a.number - b.number);
