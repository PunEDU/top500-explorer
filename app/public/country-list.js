const aliases = new Map([
  ['usa','united states'], ['us','united states'], ['uk','united kingdom'],
  ['uae','united arab emirates'], ['korea, south','south korea'], ['czech republic','czechia']
]);
export function countryQuery(value) {
  const query=value.toLowerCase().trim().replaceAll('.','');
  return aliases.get(query) || query;
}

// Keep one tab stop in the country list. The next Tab reaches the selected country's action.
export function countryList(buttons, choose) {
  const input=document.querySelector('#find-country');
  const list=document.querySelector('#rank-rows');
  const scope=document.querySelector('#scope');
  const none=document.querySelector('#no-countries');
  const clear=document.querySelector('#clear-country');
  let context='', selected='', matches=[];
  const visible=()=>Array.from(list.querySelectorAll('button:not([hidden])'));
  function mark(next) {
    for(const b of buttons.values()) b.tabIndex=b===next ? 0 : -1;
  }
  function focus(next) {
    if(!next)return;
    mark(next);
    next.focus({preventScroll:true});
    next.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function refresh(label=context,country=selected) {
    context=label;
    selected=country;
    const query=countryQuery(input.value);
    for(const [name,b] of buttons)b.hidden=!name.toLowerCase().includes(query);
    matches=visible();
    clear.hidden=!input.value;
    none.hidden=matches.length!==0;
    scope.textContent=label+(query?' · '+matches.length+' of '+buttons.size+' countries':'');
    const current=buttons.get(selected);
    mark(matches.includes(document.activeElement)?document.activeElement:
      matches.includes(current)?current:matches[0]);
  }
  input.oninput=()=>{refresh();list.scrollTop=0};
  clear.onclick=()=>{input.value='';refresh();list.scrollTop=0;input.focus()};
  input.onkeydown=e=>{
    if(e.key==='ArrowDown'){e.preventDefault();focus(matches[0]);return}
    if(e.key!=='Enter'||e.isComposing)return;
    e.preventDefault();
    const exact=countryQuery(input.value);
    const name=[...buttons.keys()].find(n=>n.toLowerCase()===exact);
    const match=name?buttons.get(name):matches.length===1?matches[0]:null;
    if(!match){focus(matches[0]);return}
    focus(match);
    choose(match.dataset.country);
  };
  list.addEventListener('keydown',e=>{
    const index=matches.indexOf(e.target);
    if(index<0)return;
    const targets={ArrowDown:Math.min(index+1,matches.length-1),ArrowUp:Math.max(0,index-1),Home:0,End:matches.length-1};
    if(Object.hasOwn(targets,e.key)){e.preventDefault();focus(matches[targets[e.key]])}
  });
  return refresh;
}
