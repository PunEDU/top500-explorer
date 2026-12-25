// Optional independent check against the original TSV. No MySQL or report helpers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const base = process.env.BASE_URL || 'http://127.0.0.1:18500';
const bytes = readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(bytes).digest('hex'),
  '11d70b63250769e313c12e99f3330ab398e7bb0ea768531298a94cce3a99c18f');
const names = new Map([['Korea, South','South Korea'],['Czech Republic','Czechia']]);
const source = bytes.toString('utf8').trimEnd().split(/\r?\n/).slice(1).map(line => {
  const row = line.split('\t');
  assert.equal(row.length,17);
  const country = row[9].trim();
  return { id:+row[0], date:row[1]+row[2], rank:+row[3], system:+row[4],
    country:names.get(country) || country, measured:+row[7], peak:+row[8], cores:+row[11] };
});
assert.equal(source.length,9000);
assert.equal(new Set(source.map(s=>s.system)).size,1516);
const dates = [...new Set(source.map(s=>s.date))].sort();
const countries = [...new Set(source.map(s=>s.country))].sort();
assert.equal(countries.length,49);
const frames = await (await fetch(base+'/api/world')).json();
assert.equal(frames.length,18);
assert.equal(dates.length,18);
const sum = (rows,key) => rows.reduce((total,r)=>total+r[key],0);
const growth = (now,then) => then ? (now/then-1)*100 : null;

for (const [i,frame] of frames.entries()) {
  const current = source.filter(s=>s.date===dates[i]).sort((a,b)=>a.rank-b.rank);
  const prior = source.filter(s=>s.date===dates[i-1]);
  assert.equal(current.length,500);
  assert.equal(+frame.id,current[0].id);
  assert.deepEqual(frame.countries.map(r=>r.country).sort(),countries);
  for (const row of frame.countries) {
    const local = current.filter(s=>s.country===row.country);
    const last = prior.filter(s=>s.country===row.country);
    const count = local.length, rmax = sum(local,'measured'), rpeak = sum(local,'peak');
    const values = { count, rmax, rpeak, cores:sum(local,'cores'),
      average:count ? rmax/count : null, efficiency:rpeak ? 100*rmax/rpeak : null,
      share_count:count/5, share_rmax:rmax/sum(current,'measured')*100,
      growth_count:growth(count,last.length), growth_rmax:growth(rmax,sum(last,'measured')),
      anomalies:local.filter(r=>r.measured>r.peak).length };
    for (const [key,v] of Object.entries(values)) {
      const actual = row[key];
      assert.ok(v===null ? actual===null : Number.isFinite(actual) &&
        Math.abs(actual-v)<1e-10*Math.max(1,Math.abs(v)),
        [frame.label,row.country,key,actual,'expected',v].join(' '));
    }
  }
  const result = await fetch(base+'/exports/search.csv?min=1&max=500&edition='+frame.id);
  assert.equal(result.status,200);
  const csv = (await result.text()).trim().split('\r\n').slice(1);
  assert.equal(csv.length,500);
  for (const [j,line] of csv.entries()) {
    const { rank,system,measured,peak } = current[j];
    assert.ok(line.startsWith('"'+frame.label+'",'+rank+','+system+','));
    assert.deepEqual(line.split(',').slice(-2).map(Number),[measured,peak]);
  }
}
console.log('Verified all 882 country-edition combinations, both trend bases and 9,000 exported ranks, IDs, Rmax and Rpeak values.');
