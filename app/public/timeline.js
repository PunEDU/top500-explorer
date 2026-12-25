export function timeline(frames, update) {
  const slot=document.querySelector('#time-slot');
  slot.innerHTML=`<div>
    <button id="prev" aria-label="Previous edition" title="Previous edition"><img src="/icons/skip-back.svg" alt=""></button>
    <button id="play"></button>
    <button id="next" aria-label="Next edition" title="Next edition"><img src="/icons/skip-forward.svg" alt=""></button>
    <select id="speed" aria-label="Playback speed" title="Playback speed">
      <option value="1">1×</option><option value="1.5">1.5×</option>
      <option value="2" selected>2×</option><option value="3">3×</option><option value="4">4×</option>
    </select>
    <div class="track">
      <input aria-label="Timeline" type="range" min="0" max="${frames.length-1}" step="1">
      <div><span>${frames[0].label}</span><span>${frames.at(-1).label}</span></div>
    </div>
    <select id="edition" aria-label="Edition"></select>
  </div>`;
  const range=slot.querySelector('input'),select=slot.querySelector('#edition');
  const speed=slot.querySelector('#speed');
  const preference='top500.speed';
  try {
    const stored=localStorage.getItem(preference);
    if([...speed.options].some(o=>o.value===stored))speed.value=stored;
  } catch {}
  const delay=()=>1500/Number(speed.value);
  const play=slot.querySelector('#play'),prev=slot.querySelector('#prev'),next=slot.querySelector('#next');
  frames.forEach((f,i)=>select.add(new Option(f.label,i)));
  let timer,index;
  function show(playing) {
    const action=playing?'Pause':'Play';
    play.title=action+' timeline';
    play.setAttribute('aria-label',play.title);
    play.innerHTML='<img src="/icons/'+action.toLowerCase()+'.svg" alt="">';
  }
  function stop(){
    clearInterval(timer);
    timer=null;
    show(false);
  }
  play.onclick=()=>{
    if(timer)return stop();
    if(index===frames.length-1)update({index:0});
    start();
  };
  function start(){
    clearInterval(timer);
    show(true);
    timer=setInterval(()=>{
      update({index:index+1},'play');
      if(index===frames.length-1)stop();
    },delay());
  }
  speed.onchange=()=>{
    try {localStorage.setItem(preference,speed.value)} catch {}
    if(timer)start();
  };
  prev.onclick=()=>update({index:index-1});
  next.onclick=()=>update({index:index+1});
  select.onchange=()=>update({index:Number(select.value)});
  range.oninput=()=>update({index:Number(range.value)},'replace');
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  document.addEventListener('freezeview',stop);
  show(false);
  return {stop, delay, sync(i){
    index=i;
    range.value=select.value=i;
    range.setAttribute('aria-valuetext',frames[i].label);
    prev.disabled=i===0;
    next.disabled=i===frames.length-1;
  }};
}
