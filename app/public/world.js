import { ranking, describeSelection, axisLimit } from './rankings.js';
import { countryList } from './country-list.js';
import { timeline } from './timeline.js';
import { atlas, anchors, loadAtlas } from './atlas.js';

const $=s=>document.querySelector(s);
const names={
  count:'System count', cores:'Total cores', rmax:'Total Rmax', rpeak:'Total Rpeak',
  average:'Average Rmax', share:'Global share', growth:'Growth rate', efficiency:'Performance efficiency'
};
const hints={
  count:'Number of systems in the selected TOP500 edition.',
  cores:'All processor cores in the listed systems, added together.',
  rmax:'Combined measured LINPACK performance.',
  rpeak:'Combined theoretical peak performance.',
  average:'Measured performance per listed system. No systems means no average.',
  share:'Percentage of the worldwide TOP500 total in this edition.',
  growth:'Change since the previous edition. A missing or zero baseline has no growth rate.',
  efficiency:'Total Rmax as a percentage of total Rpeak. This is not a measure of energy use.'
};
const short=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
const exact=new Intl.NumberFormat('en-US',{maximumFractionDigits:4});
const percent=new Intl.NumberFormat('en-US',{maximumFractionDigits:2,signDisplay:'exceptZero'});
const $view=[...document.querySelectorAll('#views button')];
const filters=['metric','basis','unit','ranking'];
let state,frames,renderer,clock,refreshList;
const buttons=new Map();
function readState(){
  const params=new URLSearchParams(location.search);
  const choice=(key,options)=>options.includes(params.get(key))?params.get(key):options[0];
  const edition=frames.findIndex(f=>String(f.id)===params.get('edition'));
  return {
    view:choice('view',['map','globe','race']), index:edition===-1?frames.length-1:edition,
    metric:choice('metric',Object.keys(names)),basis:choice('basis',['count','rmax']),
    ranking:choice('ranking',['top','declines']),
    unit:choice('unit',['raw','tf']),country:choice('country',['',...frames[0].countries.map(c=>c.country)])
  };
}

function url(){
  const {view,index,metric,basis,unit,country}=state;
  const params=new URLSearchParams({view,edition:frames[index].id,metric,basis,unit});
  if(state.ranking==='declines')params.set('ranking',state.ranking);
  if(country)params.set('country',country);
  return '/?'+params+'#explorer';
}

function update(patch,mode='push'){
  if(mode!=='play')clock?.stop();
  const former=state;
  state={...state,...patch};
  const target=url();
  if(target!==location.pathname+location.search+location.hash){
    history[mode==='push'?'pushState':'replaceState']({},'',target);
  }
  if(former.country!==state.country||former.view!==state.view)renderer.reset(state.country);
  render(former.index!==state.index);
}
function selectCountry(country){
  update({country});
  if(!$('#drill').hidden && !$('#find-country').matches(':focus')) {
    $('.picked').scrollIntoView({block:'nearest'});
  }
}
function render(animate=false){
  const {view,index,metric,basis,unit,country}=state;
  const frame=frames[index];
  const trend=['share','growth'].includes(metric);
  const speed=['rmax','rpeak','average'].includes(metric);
  const percentage=trend||metric==='efficiency';
  const key=trend?metric+'_'+basis:metric;
  const title=names[metric]+(trend?' · '+names[basis]:'');
  const units=speed?(unit==='tf'?'Estimated TFlop/s':'Source values'):percentage?'%':metric==='count'?'Systems':'Cores';
  const format=(v,full=false)=>{
    if(v==null)return 'N/A';
    if(percentage)return (metric==='growth'?percent:short).format(v)+'%';
    return (full?exact:short).format(v);
  };
  const scale=speed&&unit==='tf'?1000:1;
  const rows=frame.countries.map(r=>({...r,value:r[key]==null?null:r[key]/scale}))
    .sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity)||a.country.localeCompare(b.country));
  const domain=Math.max(1,...frames.flatMap(f=>f.countries.map(r=>Math.abs(r[key]??0))))/scale;
  const selected=rows.find(r=>r.country===country);
  const race=view==='race', growth=metric==='growth';
  const declines=race && growth && state.ranking==='declines';
  const top=ranking(rows,declines);
  const mode=declines?'Biggest declines':'Top 10';
  const description=describeSelection(rows,top,selected,format,race,declines);
  const warning=selected?.anomalies?'Source warning: Rmax exceeds Rpeak for '+selected.anomalies+
    (selected.anomalies===1?' system.':' systems.'):'';
  const limit=declines?100:axisLimit(domain);
  const chartTitle=race?mode:view==='globe'?'3D globe':'2D map';
  const caption=frame.label+' · '+title+(speed?' · '+units:'');
  $('#ranking').parentElement.hidden=!(race&&growth);
  $('#atlas').setAttribute('aria-label',chartTitle+' · '+caption+'. '+description+'. Values available in Country rankings.');
  $('#visual').classList.toggle('race',race);
  $view.forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.view===view));
  for(const field of filters)$('#'+field).value=state[field];
  $('#basis').parentElement.hidden=!trend;
  $('#unit').parentElement.hidden=!speed;
  $('#metric-help').textContent=hints[metric]+(speed?' Published examples suggest a 1,000× scale. Estimated TFlop/s = source ÷ 1,000.':'');
  $('#map-help').textContent=view==='race'?'Select a bar to inspect its country. The scale stays fixed across editions.':
    'Select a country or drag to '+(view==='map'?'pan':'rotate')+'. '+(growth?'Color intensity uses a log scale. Select a marker for its value.':'Markers represent countries.');
  const list=$('#rank-rows'),active=document.activeElement,scrollOffset=list.scrollTop;
  rows.forEach((row,i)=>{
    const btn=buttons.get(row.country);
    btn.setAttribute('aria-pressed',country===row.country);
    btn.classList.toggle('loss',row.value<0);
    btn.querySelector('small').textContent=row.value==null?'—':i+1;
    btn.querySelector('b').textContent=format(row.value);
    btn.querySelector('i').style.width=100*Math.abs(row.value??0)/domain+'%';
    btn.title=row.country+' · '+format(row.value,true)+' '+(percentage?'':units);
    list.append(btn);
  });
  if(active?.closest('#rank-rows'))active.focus({preventScroll:true});
  refreshList(frame.label+' · '+(speed&&unit==='tf'?'Est. TFlop/s':units),country);
  list.scrollTop=scrollOffset;
  const summary=$('#selection'), drill=$('#drill');
  summary.replaceChildren();
  const line=(tag,text,warning=false)=>{
    const el=document.createElement(tag);el.textContent=text;
    if(warning)el.className='warning';
    summary.append(el);
  };
  if(selected){
    line('b',country+' · '+format(selected.value,true));
    line('small',title+' · '+frame.label+(speed?' · '+units:''));
    if(!selected.count)line('small','No systems listed in '+frame.label+'.');
    else line('small',short.format(selected.share_count)+'% of the 500 listed systems');
    if(metric==='growth'&&selected.value==null)line('small',!index?'No previous edition.':
      selected.count?'New listing after a zero baseline.':'Previous value was zero.');
    if(warning)line('small',warning,true);
    if(race&&selected.value!=null)line('small',description.split(' · ').slice(2).join(' · '));
    drill.hidden=!selected.count;
    drill.textContent='View '+selected.count+(selected.count===1?' system':' systems')+' in '+country+' →';
    drill.href='/search?'+new URLSearchParams({edition:frame.id,country,min:1,max:500,unit});
  }else{
    line('b','Explore 500 systems');
    line('small','Select a country to see its details and open the matching systems.');
    drill.hidden=true;
  }
  renderer.draw({top,mode,declines,limit,duration:Math.min(500,clock.delay()*.65),view,rows,selected:country,caption,format,domain,percentage,metric,chartTitle,metricTitle:title},animate);
  clock?.sync(index);
  document.dispatchEvent(new CustomEvent('worldchange',{detail:{title,units,rows,frame,url:url(),view,country,caption,description,warning,chartTitle}}));
}
function restore(){
  clock?.stop();
  state=readState();
  document.dispatchEvent(new Event('unitchange'));
  renderer.reset(state.country);
  render();
}
async function init(){
  const status=$('#load-status');
  const [payload,features]=await Promise.all([fetch('/api/world').then(r=>r.json()),loadAtlas().catch(()=>[])]);
  frames=payload;
  const missing=frames[0].countries.filter(r=>!anchors[r.country]||!features.some(f=>f.properties.name===r.country));
  status.hidden=!missing.length;
  if(missing.length)status.textContent='Some map boundaries are unavailable. Use Country rankings for all values.';
  $('#dashboard').hidden=false;
  clock=timeline(frames,update);
  renderer=atlas($('#atlas'),features,selectCountry);
  if(!features.length){$view[1].disabled=true;}
  for(const {country} of frames[0].countries){
    const b=document.createElement('button');
    b.innerHTML='<small></small><span></span><b></b>';
    b.querySelector('span').textContent=country;
    b.querySelector('span').append(document.createElement('i'));
    b.dataset.country=country;
    b.onclick=()=>selectCountry(country);
    buttons.set(country,b);
  }
  refreshList=countryList(buttons,selectCountry);
  $view.forEach(btn=>btn.onclick=()=>update({view:btn.dataset.view}));
  for(const field of filters)$('#'+field).onchange=e=>{
    update({[field]:e.target.value});
    if(field==='unit')document.dispatchEvent(new Event('unitchange'));
  };
  window.addEventListener('popstate',restore);
  window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
  window.addEventListener('pagehide',()=>clock?.stop());
  restore();
}
init().catch(error=>{
  console.error(error);
  $('#load-status').hidden=false;
  $('#load-status').textContent='Explorer unavailable. Refresh to try again or use the reports below.';
});
