import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.BASE_URL || 'http://127.0.0.1:3000';

async function report(path, status = 200) {
  const response = await fetch(base + path, { headers: { 'HX-Request': 'true' } });
  assert.equal(response.status, status, path);
  const html = await response.text();
  assert.ok(!html.includes('<html'), 'HTMX requests should return just the report');
  const records = Array.from(html.matchAll(/<tr>([\s\S]*?)<\/tr>/g), match =>
    Array.from(match[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g), cell =>
      cell[1].replace(/<[^>]*>/g, '').trim()
    )
  ).filter(row => row.length);
  return { html, records };
}

// Expected values are calculated independently from the pinned exam file.
test('segment totals are sorted inside each edition and support unit changes', async () => {
  const { records } = await report('/segments');
  assert.equal(records.length, 107);
  assert.deepEqual(records[0], ['Nov 2026', 'Research', '150', '17,136,328,924']);
  const editions = Map.groupBy(records, row => row[0]);
  assert.equal(editions.size, 18);
  for (const group of editions.values()) {
    const peaks = group.map(row => Number(row[3].replaceAll(',', '')));
    assert.deepEqual(peaks, peaks.toSorted((a, b) => b - a));
  }
  const converted = await report('/segments?unit=tf');
  assert.equal(converted.records[0][3], '17,136,328.924');
});

test('each continent breakdown accounts for all 500 ranks', async () => {
  for (let edition = 43; edition <= 60; edition++) {
    const { records } = await report('/continents?edition=' + edition);
    const counts = records.map(row => Number(row[1]));
    assert.equal(counts.reduce((a, b) => a + b, 0), 500);
    assert.deepEqual(counts, counts.toSorted((a, b) => b - a));
    if (edition === 60) assert.deepEqual(records[0], ['Asia', '261', '52.2%']);
  }
});

test('Summit has 13 appearances and five missing editions', async () => {
  const { records } = await report('/history?system=179397');
  assert.equal(records.length, 18);
  assert.deepEqual(records.slice(0, 13).map(row => Number(row[1])), [1,1,1,1,2,2,2,2,4,5,5,7,9]);
  assert.ok(records.slice(13).every(row => row[1] === 'Not listed'));
  await report('/history?system=0', 422);
});

test('country segments match the source, including a missing country', async () => {
  const { records } = await report('/country?edition=43&country=United%20States');
  assert.deepEqual(records.map(row => Number(row[1])), [56,46,30,15,13,3]);
  const empty = await report('/country?edition=43&country=New%20Zealand');
  assert.equal(empty.records.length, 0);
});

test('rank endpoints are inclusive and checked server-side', async () => {
  const one = await report('/search?edition=60&min=1&max=1');
  assert.equal(one.records.length, 1);
  assert.match(one.records[0][1], /179397/);
  const full = await report('/search?min=1&max=500');
  assert.equal(full.records.length, 500);
  assert.equal(full.records.at(-1)[0], '500');
  for (const invalid of ['min=', 'min=0', 'max=501', 'min=4&max=2', 'min=1.5', 'edition=999']) {
    await report('/search?' + invalid, 422);
  }
});

test('rank comparison uses chronological order and keeps both sides', async () => {
  const { records } = await report('/compare?first=43&second=44');
  assert.equal(records.length, 528);
  assert.equal(records.filter(row => row[3] === 'Entered').length, 28);
  assert.equal(records.filter(row => row[3] === 'Left list').length, 28);
  for (const [, before, after, movement] of records) {
    if (before === '—' || after === '—') continue;
    const delta = Number(before) - Number(after);
    assert.equal(movement, delta > 0 ? 'Up ' + delta : delta < 0 ? 'Down ' + -delta : 'Unchanged');
  }
  await report('/compare?first=43&second=43', 422);
});

test('annual performance uses November snapshots without double counting', async () => {
  const all = await report('/performance');
  const annual = await report('/performance?interval=year');
  assert.equal(all.records.length, 18);
  assert.equal(annual.records.length, 9);
  assert.deepEqual(annual.records, all.records.filter(row => row[0].startsWith('Nov')));
  assert.deepEqual(all.records[0], ['Jun 2018', '1,921,664,802', '1,210,914,864.1']);
  assert.deepEqual(annual.records.at(-1), ['Nov 2026', '28,510,382,886.5', '19,710,576,813.9']);
});

test('country metrics distinguish zero systems from zero average', async () => {
  const { records } = await report('/countries?edition=43&b=New%20Zealand');
  assert.equal(records.length, 5);
  assert.deepEqual(records.map(row => row[2]), ['0', '0', '0', 'N/A', 'N/A']);
  assert.deepEqual(records.slice(0, 3).map(row => row[1]), ['163','11,732,806,923.4','7,400,086,730']);
  assert.equal(records[3][1], (11732806923.4 / 163).toLocaleString('en-US', { maximumFractionDigits: 4 }));
  await report('/countries?a=China&b=China', 422);
});

test('rejected filters preserve input without returning a fallback report or pushing a URL', async () => {
  for (const [path, input] of [
    ['/history?system=0', 'name="system" list="systems" autocomplete="off" value="0"'],
    ['/countries?a=China&b=China', 'value="China" selected'],
    ['/compare?first=45&second=45', 'value="45" selected'],
    ['/search?min=12&max=4', 'value="12"'],
  ]) {
    for (const headers of [{}, { 'HX-Request': 'true', 'HX-Target': 'results' }]) {
      const response = await fetch(base + path, { headers });
      assert.equal(response.status, 422);
      assert.equal(response.headers.get('HX-Push-Url'), 'false');
      const html = await response.text();
      assert.match(html, /role="alert"/);
      assert.doesNotMatch(html, /<table|<canvas|class="summary"/);
      if (!headers['HX-Request']) assert.ok(html.includes(input), path);
    }
  }
});

test('name, hash and ID find Summit, while shared names require disambiguation', async () => {
  for (const input of ['summit', '%23179397', '179397']) {
    const { html, records } = await report('/history?system=' + input);
    assert.match(html, /13 appearances in 18 editions/);
    assert.match(html, /#179397 · Summit/);
    assert.equal(records.filter(row => row[1] === 'Not listed').length, 5);
  }
  const other = await report('/history?system=178610');
  const count = other.records.filter(row => row[1] !== 'Not listed').length;
  assert.ok(other.html.includes(count + (count === 1 ? ' appearance' : ' appearances') + ' in 18 editions'));
  const ambiguous = await report('/history?system=IBM', 422);
  assert.match(ambiguous.html, /Several systems match/);
  assert.equal(ambiguous.records.length, 0);
});

test('performance tables label date and scale and convert exactly once', async () => {
  for (const path of ['/countries', '/performance', '/segments', '/search']) {
    for (const [unit, label] of [['raw', 'Source values'], ['tf', 'Estimated TFlop/s']]) {
      const { html } = await report(path + '?unit=' + unit);
      const title = html.match(/id="result-title"[^>]*>([^<]+)/)[1];
      assert.ok(title.includes('Nov 2026') && title.includes(label), path);
      assert.ok(html.includes('Rpeak (' + label + ')'));
    }
  }
  const estimated = await report('/countries?unit=tf');
  assert.equal(estimated.records[2][1], '7,400,086.73');
  const missing = await report('/countries?edition=60&b=Argentina');
  assert.match(missing.html, /Argentina — No systems listed in Jun 2018/);
  assert.deepEqual(missing.records.map(row => row[2]), ['0','0','0','N/A','N/A']);
});

test('movement filters and numeric sort keep the full comparison available', async () => {
  const path = '/compare?first=45&second=44';
  const all = await report(path);
  assert.equal(all.records.length, 543);
  for (const [filter, order] of [['up', 'gained'], ['down', 'lost']]) {
    const { records } = await report(path + '&movement=' + filter + '&sort=' + order);
    const expected = all.records.filter(row => row[3].toLowerCase().startsWith(filter));
    assert.ok(expected.length);
    const places = row => Number(row[3].split(' ')[1]);
    assert.deepEqual(records, expected.sort((a,b) => places(b) - places(a)));
  }
  assert.deepEqual((await report(path + '&movement=all')).records, all.records);
});

test('continent bars label every value directly and match the data table', async () => {
  const { html, records } = await report('/continents?edition=60');
  const bars = [...html.matchAll(/<li><span>([^<]+)<\/span>.*?<strong>(\d+)<\/strong>/g)];
  assert.equal(bars.length, 6);
  assert.deepEqual(bars.map(match => match.slice(1)), records.map(row => row.slice(0, 2)));
});
