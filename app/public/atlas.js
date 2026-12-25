// Country anchors locate aggregate bubbles, never individual machines.
export const anchors = {
  Argentina:[-64,-35], Australia:[134,-25], Austria:[14,47], Belgium:[4.5,50.7],
  Brazil:[-51,-12], Bulgaria:[25,43], Canada:[-106,58], China:[103,36], Czechia:[15,50],
  Denmark:[10,56], Finland:[26,65], France:[2,46], Germany:[10,51], Greece:[22,39],
  'Hong Kong':[114.2,22.3], Hungary:[19,47], Iceland:[-19,65], India:[78,21],
  Indonesia:[113,-3], Ireland:[-8,53], Israel:[35,31.5], Italy:[12.5,43], Japan:[139,36],
  Kazakhstan:[68,48], Luxembourg:[6,49.8], Morocco:[-6,32], Netherlands:[5.4,52.3],
  'New Zealand':[174,-41], Norway:[9,62], Poland:[19,52], Portugal:[-8,39], Russia:[91,61],
  'Saudi Arabia':[45,24], Singapore:[103.8,1.35], Slovakia:[19.6,48.7], Slovenia:[14.9,46.1],
  'South Africa':[25,-29], 'South Korea':[128,36], Spain:[-4,40], Sweden:[16,61],
  Switzerland:[8,47], Taiwan:[121,23.6], Thailand:[101,15], Turkey:[35,39],
  'United Arab Emirates':[54,24], 'United Kingdom':[-3,55], 'United States':[-99,39],
  Uzbekistan:[64,41], Vietnam:[107,16]
};

export async function loadAtlas() {
  const topology = await (await fetch('/countries.json')).json();
  const features = topojson.feature(topology,topology.objects.countries).features;
  for (const f of features) {
    if (f.properties.name === 'United States of America') f.properties.name = 'United States';
  }
  return features.filter(f => f.properties.name !== 'Antarctica');
}

const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
const label = (value,max) => {
  const ratio = Math.sqrt(Math.abs(value) / (max || 1));
  return Math.min(1,ratio);
};

export function atlas(canvas, features, choose) {
  const ctx = canvas.getContext('2d');
  const tip = document.querySelector('#map-tip');
  const tools = document.querySelector('#map-tools');
  let data, zoom, rotation, offset, drag, hits, shapes, lastKey, drawing, previous = new Map();
  const coords = e => {
    const rect=canvas.getBoundingClientRect();
    return [e.clientX-rect.left,e.clientY-rect.top];
  };
  function reset(country) {
    zoom=1;
    offset=[0,0];
    const [lon,lat]=anchors[country] || [70,25];
    rotation=[-lon,-lat];
    tip.hidden=true;
  }
  reset();

  function project(w,h,globe) {
    const d = Math.min(w*.43,h*.425);
    const projection = globe
      ? d3.geoOrthographic().scale(d*zoom).rotate(rotation).clipAngle(90)
      : d3.geoNaturalEarth1().fitExtent([[7,27],[w-7,h-14]],{type:'Sphere'});
    if (!globe) projection.scale(projection.scale()*zoom);
    projection.translate([w/2+offset[0],h/2+offset[1]+(globe?0:12)]);
    const key=[w,h,globe,zoom,...offset,...rotation].join(',');
    if (lastKey !== key) {
      const path=d3.geoPath(projection);
      shapes=features.map(f=>({name:f.properties.name,path:new Path2D(path(f)||'')}));
      lastKey=key;
    }
    return {projection,d};
  }

  function paint(progress=1) {
    const {rows,view,selected,caption,format,domain,percentage,metric,chartTitle}=data;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    const dpi=Math.min(2,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)) {
      canvas.width=Math.round(w*dpi); canvas.height=Math.round(h*dpi);
    }
    const light=document.documentElement.dataset.theme==='light';
    const ink=light?'#162f58':'#e6eeff',grey=light?'#475f83':'#b0c6ea';
    const teal=light?'#007661':'#61efd0',blue=light?'#265ada':'#88b5ff',red=light?'#b63637':'#ff9682';
    ctx.setTransform(dpi,0,0,dpi,0,0);
    const sea=ctx.createRadialGradient(w/2,h/2,10,w/2,h/2,w*.65);
    sea.addColorStop(0,light?'#e2efff':'#122b55');sea.addColorStop(1,light?'#f7faff':'#070f22');
    ctx.fillStyle=sea;ctx.fillRect(0,0,w,h);
    hits=[];
    tools.hidden=view==='race';
    const text=(s,x,y,color,size=12,align='left',max=w-24)=>{
      ctx.fillStyle=color;ctx.font='600 '+size+'px "DM Sans",sans-serif';ctx.textAlign=align;
      ctx.fillText(s,x,y,max);
    };
    if(view==='race'){
      const top=rows.filter(r=>r.value!=null).slice(0,10);
      const height=(h-60)/10,barX=Math.min(w*.36,154);
      const barWidth=w-barX-Math.min(w*.3,136);
      const min=Math.min(0,...top.map(r=>r.value)),max=Math.max(0,...top.map(r=>r.value));
      const scale=x=>barX+barWidth*(x-min)/(max-min||1);
      const next=new Map();
      if(!top.length)text('No previous values for this edition',w/2,h/2,grey,14,'center');
      for(const [i,r] of top.entries()){
        const old=previous.get(r.country);
        const from=old?.position??i;
        const y=34+height*(from+(i-from)*progress+.5);
        const length=scale(r.value)-scale(0);
        const width=length*progress+(old?.length??0)*(1-progress);
        next.set(r.country,{position:i,length});
        const color=r.value<0?red:r.country===selected?teal:blue;
        text(r.country,12,y+4,r.country===selected?teal:ink,w<500?11:14,'left',barX-19);
        ctx.fillStyle=color;
        ctx.fillRect(scale(0),y-height*.25,width,height*.5);
        text(format(r.value),w-10,y+4,ink,w<500?11:13,'right',w-barX-barWidth-14);
        hits.push({r,y,half:height/2});
      }
      if(min<0){
        ctx.fillStyle=grey;ctx.fillRect(scale(0),32,1,h-53);
      }
      if(progress===1) previous=next;
      text('Top 10 · '+chartTitle,12,h-10,grey);
    }else{
      const globe=view==='globe';
      const {projection,d}=project(w,h,globe);
      const byName=new Map(rows.map(r=>[r.country,r]));
      if(globe){
        const ocean=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,d*zoom);
        ocean.addColorStop(0,light?'#daecfc':'#132e56');ocean.addColorStop(.9,light?'#bfdbfa':'#173871');
        ocean.addColorStop(1,light?'#a9ccfe':'#4c88eb');
        ctx.save();ctx.shadowColor='#5188ff99';ctx.shadowBlur=34;ctx.fillStyle=ocean;
        ctx.beginPath();ctx.arc(w/2,h/2,d*zoom,0,2*Math.PI);ctx.fill();ctx.restore();
      }
      ctx.strokeStyle=light?'#668db531':'#9abaff26';ctx.lineWidth=.6;
      ctx.beginPath();d3.geoPath(projection,ctx)(d3.geoGraticule().step([30,30])());ctx.stroke();
      for(const {name,path} of shapes){
        const r=byName.get(name);
        ctx.fillStyle=light?'#c2d5ee':'#213e68';
        if(r && r.value!=null){
          const color=r.value<0?red:blue;
          ctx.fillStyle=percentage?color:(light?'#94b6ed':'#315993');
          if(percentage)ctx.globalAlpha=.2+.75*label(r.value,domain);
        }
        if(selected===name){ctx.globalAlpha=1;ctx.fillStyle=light?'#88dbcb':'#166c72'}
        ctx.fill(path);ctx.globalAlpha=1;
        ctx.strokeStyle=selected===name?teal:(light?'#eff6ff':'#608bba');
        ctx.lineWidth=selected===name?1.3:.52;ctx.stroke(path);
      }
      const ordered=rows.filter(r=>anchors[r.country]).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value));
      const active=ordered.find(r=>r.country===selected);
      const centered=projection.invert([w/2,h/2]);
      for(const r of [...ordered.filter(r=>r!==active),...(active?[active]:[])]){
        const point=anchors[r.country];
        if(globe&&d3.geoDistance(point,centered)>Math.PI/2)continue;
        const [x,y]=projection(point),on=r===active;
        const radius=r.value==null||r.value===0?2:Math.max(2.5,label(r.value,domain)*Math.min(w*.043,24));
        const color=r.value==null?grey:r.value<0?red:on?teal:blue;
        ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);
        ctx.fillStyle=color;ctx.globalAlpha=on?1:.75;
        if(r.value)ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=color;ctx.lineWidth=1.1;ctx.stroke();
        if(on){
          ctx.strokeStyle=teal;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,radius+4,0,Math.PI*2);ctx.stroke();
          const name=r.country+' · '+format(r.value);
          ctx.font='600 13px "DM Sans",sans-serif';
          const width=Math.min(w-56,ctx.measureText(name).width+22);
          const left=clamp(x-width/2,6,w-width-48),bottom=y-radius-13;
          const above=bottom>60?bottom-27:y+radius+13;
          ctx.fillStyle=light?'#fff':'#0d1c37';ctx.lineWidth=1;
          ctx.beginPath();ctx.roundRect(left,above,width,28,7);ctx.fill();ctx.stroke();
          text(name,left+width/2,above+18,ink,13,'center',width-10);
        }
        hits.push({r,x,y,radius});
      }
      text(metric==='growth'?'− Decline    + Growth    ○ Zero or N/A':percentage?'Darker values: see ranking for exact figures':'Circle area shows '+chartTitle.toLowerCase(),12,h-10,grey,11);
    }
    text(caption,12,21,ink,13,'left',w-(w<480?22:68));
  }

  function draw(state,animate=false){
    cancelAnimationFrame(drawing);
    data=state;tip.hidden=true;
    if(animate&&state.view==='race'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const start=performance.now();
      const tick=now=>{
        const t=clamp((now-start)/state.duration,0,1);
        paint(1-(1-t)**3);
        if(t<1)drawing=requestAnimationFrame(tick);
      };
      drawing=requestAnimationFrame(tick);
    }else paint();
  }
  function hit(x,y){
    if(data.view==='race')return hits.find(p=>Math.abs(p.y-y)<p.half)?.r;
    const nearest=hits.map(p=>({...p,dist:Math.hypot(p.x-x,p.y-y)}))
      .filter(p=>p.dist<=Math.max(6,p.radius)).sort((a,b)=>a.dist-b.dist)[0];
    if(nearest)return nearest.r;
    const name=shapes.find(s=>ctx.isPointInPath(s.path,x*canvas.width/canvas.clientWidth,y*canvas.height/canvas.clientHeight))?.name;
    return data.rows.find(r=>r.country===name);
  }
  canvas.onpointerdown=e=>{
    if(!data)return;
    drag={start:coords(e),rotation:[...rotation],offset:[...offset]};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!data)return;
    const [x,y]=coords(e);
    if(drag&&data.view!=='race'){
      const dx=x-drag.start[0],dy=y-drag.start[1];
      if(Math.hypot(dx,dy)<4)return;
      drag.moved=true;
      if(data.view==='globe'){
        rotation=[drag.rotation[0]+dx*.4/zoom,clamp(drag.rotation[1]-dy*.4/zoom,-90,90)];
      }else offset=[clamp(drag.offset[0]+dx,-canvas.clientWidth*zoom/2,canvas.clientWidth*zoom/2),
        clamp(drag.offset[1]+dy,-canvas.clientHeight*zoom/2,canvas.clientHeight*zoom/2)];
      cancelAnimationFrame(drawing);tip.hidden=true;drawing=requestAnimationFrame(()=>paint());return;
    }
    const row=hit(x,y);
    tip.hidden=!row;
    if(row){
      tip.textContent=row.country+' · '+data.format(row.value);
      tip.style.left=clamp(x+10,0,canvas.clientWidth-tip.offsetWidth)+'px';
      tip.style.top=Math.max(0,y-46)+'px';
    }
  };
  canvas.onpointerleave=()=>tip.hidden=true;
  canvas.onpointercancel=()=>{drag=null};
  canvas.onpointerup=e=>{
    if(!drag)return;
    const row=!drag.moved&&hit(...coords(e));drag=null;
    if(row)choose(row.country);
  };
  for(const [id,factor] of [['zoom-in',1.4],['zoom-out',1/1.4]]){
    document.getElementById(id).onclick=()=>{zoom=clamp(zoom*factor,1,5);if(zoom===1)offset=[0,0];paint()};
  }
  document.querySelector('#recenter').onclick=()=>{reset(data.selected);paint()};
  new ResizeObserver(()=>{if(data)paint()}).observe(canvas);
  document.addEventListener('themechange',()=>{if(data)paint()});
  document.addEventListener('freezeview',()=>{cancelAnimationFrame(drawing);if(data)paint()});
  return {draw,reset};
}
