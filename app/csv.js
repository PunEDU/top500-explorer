import { catalogue } from './routes/catalogue.js';
import { world } from './queries/world.js';
import { systems } from './queries/systems.js';
import { InputError, selectedLabel } from './reports.js';

function cell(value) {
  if(value==null)return 'N/A';
  if(typeof value==='number')return String(value);
  let text=String(value);
  if(/^\s*[=+@-]/.test(text))text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}

export function encode(rows) {
  return '\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}

async function worldCsv(query,context){
  const frames=await world();
  const frame=frames.find(f=>String(f.id)===query.edition);
  const {metric='count',basis='count'}=query;
  const names={count:'System count',cores:'Total cores',rmax:'Total Rmax',rpeak:'Total Rpeak',
    average:'Average Rmax',growth:'Growth rate',share:'Global share',efficiency:'Performance efficiency'};
  if(!frame||typeof metric!=='string'||!Object.hasOwn(names,metric)||!['count','rmax'].includes(basis)){
    throw new InputError('Invalid edition, metric or basis.');
  }
  const trend=['growth','share'].includes(metric);
  const speed=['average','rmax','rpeak'].includes(metric);
  const key=trend?metric+'_'+basis:metric;
  const units=speed?context.units:trend||metric==='efficiency'?'%':metric==='count'?'systems':'cores';
  const rows=frame.countries.toSorted((a,b)=>(b[key]??-Infinity)-(a[key]??-Infinity)||a.country.localeCompare(b.country));
  return [['Edition','Country','Metric','Basis','Value','Unit','Systems','Rmax above Rpeak'],
    ...rows.map(r=>[frame.label,r.country,names[metric],trend?names[basis]:'',
      r[key]==null?null:r[key]/(speed?context.scale:1),units,r.count,r.anomalies])];
}

export async function csvData(slug,query,context){
  if(slug==='world')return worldCsv(query,context);
  const page=catalogue.find(p=>p.slug===slug);
  const load=slug==='systems'?systems:page?.load;
  if(!load)throw new InputError('Unknown report.');
  const report=await load(query,context);
  if(!report.records.length)throw new InputError('No matching rows.');
  if(slug==='search'){
    const fields=['Edition','Rank','System ID','System','Site','Manufacturer','Segment',...report.columns.slice(2)];
    const edition=selectedLabel(report.fields[0]);
    return [fields,...report.records.map(([rank,item,...values])=>
      [edition,rank,item.id,item.name,item.site,item.manufacturer,item.segment,...values])];
  }
  if(slug==='compare'){
    return [['System ID','System',...report.columns.slice(1)],
      ...report.records.map(([item,...values])=>[item.id,item.detail,...values])];
  }
  const prefix=slug==='history'?['System ID',report.systemId]:
    slug==='country'?['Country',report.fields[0].value]:null;
  const date=report.fields?.find(f=>f.name==='edition');
  const keys=[...(prefix?[prefix[0]]:[]),...(date?['Edition']:[])];
  const values=[...(prefix?[prefix[1]]:[]),...(date?[selectedLabel(date)]:[])];
  if(slug==='systems'){keys.push('Edition');values.push(report.caption.split(' · ')[1])}
  return [[...keys,...report.columns],...report.records.map(r=>[...values,...r])];
}
