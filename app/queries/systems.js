import { rows } from '../db.js';
import { edition, InputError, power, selectedLabel, systemName } from '../reports.js';

export async function systems(query,{units,scale}) {
  if(typeof query.edition!=='string')throw new InputError('Choose an edition in Advanced search.');
  const list=await edition(query);
  const ids=typeof query.ids==='string'?query.ids.split(','):[];
  if(ids.length<2||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>!/^[1-9]\d{0,8}$/.test(id))){
    throw new InputError('Select two or three different systems from one edition.');
  }
  const data=await rows(`SELECT system_id, position, manufacturer, computer, site_name, country,
    segment_name, total_cores, rmax, rpeak FROM observations
    WHERE edition_id=? AND system_id IN (${ids.map(()=>'?').join(',')})`,[list.value,...ids]);
  if(data.length!==ids.length)throw new InputError('One or more systems are not listed in this edition.');
  const ordered=ids.map(id=>data.find(r=>String(r.system_id)===id));
  const metrics=[
    ['Rank',r=>r.position], ['Manufacturer',r=>r.manufacturer], ['Hardware',systemName],
    ['Site',r=>r.site_name], ['Country',r=>r.country], ['Segment',r=>r.segment_name],
    ['Total cores',r=>r.total_cores], ['Rmax ('+units+')',r=>power(r.rmax,scale)],
    ['Rpeak ('+units+')',r=>power(r.rpeak,scale)]
  ];
  return {caption:'System comparison · '+selectedLabel(list)+' · '+units,
    ids, edition:list.value, columns:['Attribute',...ids.map(id=>'#'+id)],
    records:metrics.map(([name,get])=>[name,...ordered.map(get)])};
}
