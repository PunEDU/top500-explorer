(() => {
  const key='top500.comparison';
  let saved;
  try{ saved=JSON.parse(sessionStorage.getItem(key)) }catch{}
  const back=document.getElementById('return-search');
  if(back){
    if(saved?.path?.startsWith('/search?')&&saved.edition===new URLSearchParams(location.search).get('edition')){
      const target=new URL(saved.path,location.origin);
      target.searchParams.set('unit',new URLSearchParams(location.search).get('unit')==='tf'?'tf':'raw');
      back.href=target.href;
    }
    return;
  }
  const tray=document.querySelector('.tray');
  if(!tray)return;
  const form=document.getElementById('filters');
  let selection=new Map(saved?.items||[]),edition=saved?.edition;
  const clear=document.getElementById('clear-selected'),go=document.getElementById('compare-selected');
  function render(){
    const current=document.getElementById('results')?.dataset.edition;
    if(current&&current!==edition){selection.clear();edition=current}
    tray.hidden=!selection.size;
    document.getElementById('selected-count').textContent=selection.size+' of 3 selected';
    const items=document.getElementById('selected-items');
    items.replaceChildren();
    for(const [id,name] of selection){
      const button=document.createElement('button');
      button.textContent='#'+id+' ×';button.title=name;
      button.setAttribute('aria-label','Remove '+name);
      button.onclick=()=>{selection.delete(id);render()};
      items.append(button);
    }
    if(selection.size>=2){
      go.href='/systems/compare?'+new URLSearchParams({edition,ids:[...selection.keys()].join(','),unit:form.elements.unit.value});
      go.removeAttribute('aria-disabled');
    }else{go.removeAttribute('href');go.setAttribute('aria-disabled','true')}
    for(const box of document.querySelectorAll('[data-pick]')){
      box.checked=selection.has(box.dataset.pick);
      box.disabled=!box.checked&&selection.size===3;
    }
    const path=location.pathname+(location.search||'?edition='+edition);
    try{sessionStorage.setItem(key,JSON.stringify({edition,items:[...selection],path}))}catch{}
  }
  clear.onclick=()=>{selection.clear();render()};
  document.addEventListener('change',event=>{
    const box=event.target;
    if(!box.matches('[data-pick]'))return;
    if(box.checked)selection.set(box.dataset.pick,box.dataset.label);
    else selection.delete(box.dataset.pick);
    render();
  });
  document.addEventListener('input',event=>{
    if(event.target.name!=='edition'||!selection.size||event.target.value===edition)return;
    if(confirm('Changing the edition clears your selected systems. Continue?')){
      selection.clear();render();
    }else{
      event.target.value=edition;
      event.stopImmediatePropagation();
    }
  },true);
  for(const type of ['htmx:afterSwap','htmx:historyRestore'])document.addEventListener(type,render);
  window.addEventListener('pageshow',render);
  render();
})();