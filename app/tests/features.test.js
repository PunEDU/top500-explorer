import assert from 'node:assert/strict';
import {anchors} from '../public/atlas.js';
import test from 'node:test';
import { encode } from '../csv.js';

const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
async function read(path,status=200) {
  const response=await fetch(base+path);
  assert.equal(response.status,status,path);
  return response.text();
}
test('all 49 geography labels have boundaries and country anchors',async()=>{
  const [map,world]=await Promise.all(['/countries.json','/api/world'].map(path=>read(path)));
  const names=JSON.parse(map).objects.countries.geometries.map(g=>g.properties.name);
  for(const row of JSON.parse(world)[0].countries){
    assert.ok(names.includes(row.country==='United States'?'United States of America':row.country),row.country);
    assert.equal(anchors[row.country].length,2);
  }
});
test('China drill-down and combined filters match the requested edition',async()=>{
  const path='/search?edition=60&country=China&min=1&max=500';
  const html=await read(path);
  assert.equal((html.match(/data-system="/g)||[]).length,206);
  const filtered=await read(path+'&manufacturer=NUDT&continent=Asia');
  assert.match(filtered,/data-system="177999"/);
  assert.doesNotMatch(filtered,/data-system="178764"/);
  const none=await read(path+'&continent=Europe');
  assert.match(none,/No entries/);
  assert.doesNotMatch(none,/data-csv/);
  for (const key of ['country','segment','manufacturer','continent'])await read('/search?'+key+'=invalid',422);
});
test('system comparison preserves order and rejects duplicate, missing or invalid IDs',async()=>{
  const path='/systems/compare?edition=60&ids=';
  const html=await read(path+'178764,179397&unit=tf');
  assert.ok(html.indexOf('#178764')<html.indexOf('#179397'));
  assert.match(html,/122,300/);
  assert.match(await read(path+'178764,179397,177999'),/TH-IVB/);
  for(const ids of ['','179397','179397,179397','178764,0','178764,9999999','178764,179397,177999,1']){
    assert.doesNotMatch(await read(path+ids,422),/<table/);
  }
  await read('/systems/compare?ids=178764,179397',422);
});
test('CSV endpoints preserve units, identifiers and the full filtered row count',async()=>{
  const search=await read('/exports/search.csv?country=China&edition=60&max=500');
  assert.equal(search.trim().split('\r\n').length,207);
  assert.match(search,/178764/);
  assert.match(search,/Jun 2018/);
  const history=await read('/exports/history.csv?system=Summit');
  assert.equal(history.trim().split('\r\n').length,19);
  assert.match(history,/179397/);
  const compare=await read('/exports/systems.csv?edition=60&ids=179397,178764&unit=tf');
  assert.match(compare,/Estimated TFlop/);
  assert.match(compare,/122300,/);
  for(const slug of ['country','continents','segments','performance','compare','countries']){
    assert.ok((await read('/exports/'+slug+'.csv')).includes('\r\n'));
  }
  const world=await read('/exports/world.csv?edition=59&metric=growth&basis=rmax');
  assert.equal(world.trim().split('\r\n').length,50);
  assert.match(world,/"United States","Growth rate","Total Rmax",16.35/);
  await read('/exports/world.csv?edition=60&metric=invalid',422);
  await read('/exports/search.csv?max=501',422);
  await read('/exports/unknown.csv',422);
});
test('CSV quotes delimiters and formula-like text while keeping numbers numeric',()=>{
  assert.equal(encode([['x,y','"q"','=x',-2,null]]),'\uFEFF"x,y","""q""","\'=x",-2,N/A\r\n');
});
