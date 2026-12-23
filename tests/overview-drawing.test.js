// The drawing of the four steps on the start pages: assets/vehicle-brief-overview.svg and .ja.svg. tests/brief-browser.mjs checks that its texts fit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const drawings = { en: read('assets/vehicle-brief-overview.svg'), ja: read('assets/vehicle-brief-overview.ja.svg') };
// The elements that are drawn, without what depends on the length of the words.
const shapes = svg => [...svg.split('</style>')[1].matchAll(/<([a-z]+)([^>]*)>/gi)].map(([, name, attributes]) => name + attributes.replaceAll(/ (?:x|d|width|xml:lang)="[^"]*"/g, ''));

test('both drawings can be read on a phone and need nothing from elsewhere', () => {
  for (const [lang, svg] of Object.entries(drawings)) {
    assert.match(svg, /viewBox="0 0 340 \d+"/, 'one unit is one pixel on a small phone');
    const sizes = [...svg.matchAll(/font(?:-size)?: (\d+)px/g)].map(([, size]) => Number(size));
    assert.ok(sizes.length > 1 && Math.min(...sizes) >= 14, `${lang}: ${sizes}`);
    // GitHub shows it as a picture: no other file, font or script would load there.
    assert.doesNotMatch(svg, /<(?:image|script|use|foreignObject)|href=|url\(|@import|@font-face|data:/i, lang);
    // The card has its own background in both schemes, so the page around it can have any color.
    const [light, dark] = svg.split('@media (prefers-color-scheme: dark)');
    for (const part of [light, dark]) assert.match(part, /\.card \{ fill: #/, lang);
    for (const part of ['title', 'desc']) assert.match(svg, new RegExp(`<${part} id="${part}">[^<]{12,}</${part}>`), lang);
    assert.equal(svg.match(/class="head"/g).length, 4, lang);
  }
  assert.ok(shapes(drawings.en).length > 30);
  assert.deepEqual(shapes(drawings.en), shapes(drawings.ja), 'only the words and their boxes differ');
});
test('the example in the drawing is true', () => {
  const { cars, entries } = JSON.parse(read('_data/cars.json'));
  for (const [lang, name, danger] of [['en', 'Honda N-BOX', 'gasoline may leak'], ['ja', 'ホンダ N-BOX', 'ガソリン漏れのおそれ']]) {
    const [, number] = drawings[lang].match(/<tspan class="strong">(\d+)<\/tspan>/);
    const { entry } = cars.nbox.items.find(({ groups }) => groups.some(({ notices }) => notices.some(({ id }) => id === number)));
    assert.ok(cars.nbox.label[lang].startsWith(name) && entries[entry][lang].event.includes(danger), number);
    for (const words of [name, number, danger]) assert.ok(drawings[lang].split('</desc>')[1].includes(words) && drawings[lang].split('</desc>')[0].includes(words), `${lang}: ${words}`);
  }
});
test('each start page has the drawing in its language, with a text for those who do not see it', () => {
  for (const [page, file, alt] of [['README.md', 'overview.svg', /four steps/], ['README.ja.md', 'overview.ja.svg', /4つの手順/], ['index.html', 'overview.svg', /four steps/]]) {
    const uses = [...read(page).matchAll(/!\[([^\]]*)\]\([^)]*(overview[\w.]*svg)\)|<img [^>]*?(overview[\w.]*svg)[^>]*? alt="([^"]*)"/g)].map(([, a, f, g, b]) => [f ?? g, a ?? b]);
    assert.equal(uses.length, 1, page);
    assert.equal(uses[0][0], file, page);
    assert.match(uses[0][1], alt, page);
  }
});
