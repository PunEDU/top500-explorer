import test from 'node:test';
import assert from 'node:assert/strict';
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';

test('all 18 frames use the same 49 country labels and preserve totals and missing values', async () => {
  const frames = await (await fetch(base + '/api/world')).json();
  assert.equal(frames.length, 18);
  let anomalies = 0;
  for (const [i, frame] of frames.entries()) {
    const rows = frame.countries;
    assert.equal(new Set(rows.map(r => r.country)).size, 49);
    assert.equal(frame.id, 60-i);
    assert.equal(rows.reduce((a,b) => a+b.count,0),500);
    for (const key of ['share_count','share_rmax']) {
      assert.ok(Math.abs(rows.reduce((a,b) => a+b[key],0)-100)<1e-8);
    }
    for (const r of rows) {
      anomalies += r.anomalies;
      assert.equal(r.average,r.count ? r.rmax/r.count : null);
      assert.equal(r.efficiency,r.rpeak ? 100*r.rmax/r.rpeak : null);
      if (!i) assert.equal(r.growth_count,null);
    }
  }
  assert.equal(anomalies,2);
  const us = frames[1].countries.find(r => r.country === 'United States');
  assert.equal(us.growth_count.toFixed(1),'-12.1');
  assert.equal(us.growth_rmax.toFixed(1),'16.4');
  const china = frames[0].countries.find(r => r.country === 'China');
  assert.equal(china.count,206);
  assert.equal(china.share_count,41.2);
});
