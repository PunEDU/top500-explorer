import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.BASE_URL || 'http://127.0.0.1:3000';

test('home explains the archive and links all eight reports', async () => {
  const response = await fetch(base + '/', { redirect: 'error' });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<html lang="en" class="compact">/);
  assert.match(html, /supercomputers/);
  for (const count of ['1,516','49','18','9,000']) assert.ok(html.includes('<strong>' + count + '</strong>'));
  const reports = Array.from(html.matchAll(/class="report-link reveal" href="\/([a-z]+)"/g), match => match[1]);
  assert.deepEqual(reports.sort(), ['compare','continents','countries','country','history','performance','search','segments']);
  const sidebar = html.match(/<aside id="sidebar">([\s\S]*?)<\/aside>/)[1];
  assert.match(sidebar, /href="\/" aria-current="page"/);
  for (const slug of reports) assert.ok(sidebar.includes('href="/' + slug + '"'));
  assert.equal(html.match(/class="open-action">Open/g).length, reports.length);
  assert.equal(html.match(/<circle /g).length, 13);
  assert.ok(html.includes('/history?system=179397'));
});

test('all pages share the sidebar toggle and accessible menu names', async () => {
  for (const path of ['/', '/search', '/history', '/compare', '/country', '/countries', '/continents', '/performance', '/segments']) {
    const html = await (await fetch(base + path)).text();
    const sidebar = html.match(/<aside id="sidebar">([\s\S]*?)<\/aside>/)[1];
    assert.match(sidebar, /id="menu".*aria-expanded="false" aria-controls="navigation"/);
    assert.match(sidebar, /id="theme" type="button" aria-label="Switch to light mode"/);
    assert.ok(html.indexOf("localStorage.getItem('top500.theme')") > 0);
    assert.ok(html.indexOf("localStorage.getItem('top500.theme')") < html.indexOf('/style.css'));
    const links = [...sidebar.matchAll(/<a href="([^"]+)"([^>]*)>\s*<img[^>]+><span>([^<]+)<\/span>/g)];
    assert.equal(links.length, 12);
    assert.ok(links.some(link=>link[1]==='/#explorer' && link[3]==='World Explorer'));
    assert.deepEqual(links.filter(link => link[2].includes('aria-current')).map(link => link[1]), [path]);
    assert.match(html, /id="nav-label"/);
    assert.match(html, /src="\/navigation.js"/);
  }
});

test('Home shows the scroll globe and stats before the interactive explorer and reports', async () => {
  const html = await (await fetch(base + '/')).text();
  assert.equal(html.match(/<h1>/g).length, 1);
  assert.match(html, /<a class="primary" href="#explorer">World Explorer/);
  assert.match(html, /<canvas id="stars" aria-hidden="true"><\/canvas>/);
  assert.match(html, /<canvas id="world"[\s\S]*class="wrap stats"[\s\S]*<section id="explorer"[\s\S]*<canvas id="atlas"[\s\S]*<section id="reports"/);
  assert.match(html, /src="\/globe.js"/);
  const script = await (await fetch(base + '/globe.js')).text();
  assert.ok(script.includes("addEventListener('scroll'"));
  assert.ok(script.includes('prefers-reduced-motion'));
  const land = await (await fetch(base + '/land.json')).json();
  assert.ok(land.length >= 360);
});
