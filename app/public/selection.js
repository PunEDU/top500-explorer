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
  if(!document.querySelector('.tray'))return;
  let selection=new Map(saved?.items||[]),edition=saved?.edition;
  // HTMX can replace the entire main element when restoring a history entry.
  const compareLink=()=>document.getElementById('compare-selected');
  function render(){
    const tray=document.querySelector('.tray'), go=compareLink(), form=document.getElementById('filters');
    if(!tray||!go||!form)return;
    go.title='Press Enter on a comparison checkbox to compare';
    go.setAttribute('aria-keyshortcuts','Enter');
    document.getElementById('clear-selected').onclick=()=>{selection.clear();render()};
    const current=document.getElementById('results')?.dataset.edition;
    if(current&&current!==edition){selection.clear();edition=current}
    tray.hidden=!selection.size;
    document.getElementById('selected-count').textContent=selection.size+' of 3 selected';
    const items=document.getElementById('selected-items');
    items.replaceChildren();
    for(const [id,name] of selection){
      const button=document.createElement('button');
      const label=document.createElement('span');
      label.textContent=name.replace('#'+id+' · ','');
      button.append(label,'#'+id+' ×');button.title=name;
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
  document.addEventListener('click',event=>{
    const go=event.target.closest('#compare-selected');
    if(!go?.href||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const wrap=document.querySelector('#results .table-wrap');
    if(wrap)history.replaceState({...history.state,position:{compare:true,top:wrap.scrollTop,left:wrap.scrollLeft,y:scrollY}},'');
  });
  document.addEventListener('keydown',event=>{
    const go=compareLink();
    if(event.target.matches('[data-pick]')&&event.key==='Enter'&&go?.href){
      event.preventDefault();
      go.click();
    }
  });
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