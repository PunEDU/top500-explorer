import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.BASE_URL || 'http://127.0.0.1:3000';

test('home explains the archive in both languages and links all reports', async () => {
  for (const [path, lang] of [['/', 'en'], ['/?lang=th', 'th']]) {
    const response = await fetch(base + path, { redirect: 'error' });
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.ok(html.includes('<html lang="' + lang + '">'));
    assert.match(html, lang === 'th' ? /ซูเปอร์คอมพิวเตอร์/ : /supercomputers/);
    for (const count of ['1,516','49','18','9,000']) assert.ok(html.includes('<strong>' + count + '</strong>'));
    const reports = Array.from(html.matchAll(/class="tile reveal" href="\/([a-z]+)"/g), match => match[1]);
    assert.deepEqual(reports.sort(), ['compare','continents','countries','country','history','performance','search','segments']);
    assert.equal(html.match(/<circle /g).length, 13);
    assert.ok(html.includes('/history?system=179397'));
  }
});
