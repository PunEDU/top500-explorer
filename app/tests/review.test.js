import test from 'node:test';
import assert from 'node:assert/strict';
import { countryQuery } from '../public/country-list.js';
import { ranking, describeSelection, axisLimit } from '../public/rankings.js';

const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
const data = fetch(base+'/api/world').then(r=>r.json());

test('country lookup accepts common aliases, case, spaces and punctuation', () => {
  for (const input of [' us ', 'USA', 'U.S.A.']) assert.equal(countryQuery(input),'united states');
  assert.equal(countryQuery('UK'),'united kingdom');
  assert.equal(countryQuery('jApAn '),'japan');
  assert.equal(countryQuery('Czech Republic'),'czechia');
});

function sorted(frame,key) {
  return frame.countries.map(r=>({country:r.country,value:r[key]}))
    .sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity)||a.country.localeCompare(b.country));
}

test('the November 2018 US export identifies rank 19 and keeps it outside the top ten',async()=>{
  const rows=sorted((await data)[1],'growth_count');
  const selected=rows.find(r=>r.country==='United States');
  assert.equal(describeSelection(rows,ranking(rows,false),selected,v=>v.toFixed(1)+'%',true,false),
    'United States · -12.1% · Rank 19 of 27 · Outside top 10');
});

test('biggest declines include only negative rates and preserve full ranking order',async()=>{
  for(const key of ['growth_count','growth_rmax']){
    for(const frame of await data) {
      const rows=sorted(frame,key);
      const copy=rows.slice();
      const losses=ranking(rows,true);
      assert.deepEqual(rows,copy);
      assert.equal(losses.length,Math.min(10,rows.filter(r=>r.value<0).length));
      assert.ok(losses.every((r,i)=>r.value<0&&(!i||losses[i-1].value<=r.value)));
      assert.ok(ranking(rows,false).every(r=>r.value!=null&&r.value>=0));
    }
  }
});

test('one scale for system growth puts the two 2019 leaders at 100% and 25% of the plot',async()=>{
  const frames=await data;
  const max=axisLimit(Math.max(...frames.flatMap(f=>f.countries.map(r=>Math.abs(r.growth_count)))));
  assert.equal(max,200);
  assert.deepEqual(frames.slice(2,4).map(f=>sorted(f,'growth_count')[0].value/max),[1,.25]);
});

test('Summit has an export identity, a labeled absence and a single history link per mobile machine',async()=>{
  const pages=await Promise.all(['/','/history?system=179397','/systems/compare?edition=60&ids=179397,178764,179398']
    .map(path=>fetch(base+path).then(r=>r.text())));
  assert.match(pages[0],/>Not listed<\/text>/);
  assert.match(pages[1],/data-identity="#179397 · Summit/);
  const links=pages[2].match(/class="history-links"[\s\S]*?<\/div>/)[0];
  assert.equal((links.match(/href="\/history\?system=/g)||[]).length,3);
  assert.equal((pages[2].match(/<span class="mobile-id">/g)||[]).length,27);
});
