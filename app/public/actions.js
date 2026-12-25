(() => {
  let world;
  document.addEventListener('worldchange',e=>{
    world=e.detail;
    document.getElementById('world-actions').hidden=false;
  });
  const activeUrl=()=>world?new URL(world.url,location.origin):new URL(location.href);
  function addShare(){
    const tools=document.querySelector('.file-tools');
    if(!tools||tools.querySelector('[data-share]'))return;
    const button=document.createElement('button');
    button.className='report-action';
    button.dataset.share='';
    const isSearch=tools.dataset.report==='search',isCompare=tools.dataset.report==='systems';
    const label=isSearch?'Share filtered results':isCompare?'Share comparison':'Share';
    button.innerHTML='<img src="/icons/share-2.svg" alt=""> '+label;
    button.title='Copy link to the current results';
    button.onclick=async()=>{
      document.dispatchEvent(new Event('freezeview'));
      const url=activeUrl();
      const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
      const dialog=document.createElement('dialog');
      dialog.className='share-dialog';
      dialog.innerHTML='<h2 id="share-title">Share results</h2><p role="status">Select and copy this link.</p>'+
        '<input aria-label="Result link" readonly><p class="hint"></p><form method="dialog"><button class="apply">Done</button></form>';
      dialog.setAttribute('aria-labelledby','share-title');
      if(isSearch||isCompare)dialog.querySelector('h2').textContent=label;
      if(isSearch){
        const info=document.createElement('p');
        info.textContent='This link shares the filters only. To share selected systems, open Compare systems and choose Share comparison.';
        dialog.querySelector('h2').after(info);
      }
      document.body.append(dialog);
      dialog.querySelector('.hint').textContent=local?'This local link requires the same app running at '+url.origin+'. Send a CSV or PNG to someone without the app.':'The recipient needs access to this site.';
      const input=dialog.querySelector('input');
      input.value=url.href;
      dialog.onclose=()=>dialog.remove();
      dialog.showModal();
      input.select();
      try{
        await navigator.clipboard.writeText(url.href);
        dialog.querySelector('[role=status]').textContent='Link copied to clipboard.';
      }catch{ input.focus();input.select() }
    };
    tools.append(button);
  }
  addShare();
  document.addEventListener('htmx:afterSwap',addShare);
  document.addEventListener('htmx:historyRestore',addShare);

  function save(url,name) {
    const link=document.createElement('a');
    link.download=name;link.href=url;link.click();
  }
  function png(button){
    const panel=button.closest('.panel');
    const chart=panel?.querySelector('canvas')||document.getElementById('atlas');
    const title=world?world.chartTitle+' · '+world.caption:
      panel.querySelector('h2').textContent+' · '+panel.querySelector('.panel-head span').textContent;
    const identity=panel?.dataset.identity;
    const sub=world?world.description:
      (identity?identity+' · ':'')+document.getElementById('result-title').textContent;
    const note=world?world.warning:panel?.querySelector('.chart-note')?.textContent||'';
    const light=document.documentElement.dataset.theme==='light';
    const canvas=document.createElement('canvas');
    const w=canvas.width=1600;
    const h=chart?Math.round(w*chart.height/chart.width):500;
    canvas.height=h+260;
    const c=canvas.getContext('2d');
    c.fillStyle=light?'#fff':'#10182c';c.fillRect(0,0,w,h+260);
    c.fillStyle=light?'#12203d':'#eff5ff';
    c.font='bold 43px "DM Sans",sans-serif';c.fillText(title,42,64,w-84);
    c.font='30px "DM Sans",sans-serif';c.fillText(sub,42,119,w-84);
    if(chart)c.drawImage(chart,0,148,w,h);
    else{
      const bars=[...panel.querySelectorAll('.distribution li')];
      bars.forEach((bar,i)=>{
        const y=180+i*76;
        c.fillStyle=light?'#163769':'#cad7fc';
        c.fillText(bar.querySelector('span').textContent,42,y);
        c.fillText(bar.querySelector('strong').textContent,1440,y);
        c.fillStyle=light?'#3557cb':'#8cabff';
        c.fillRect(370,y-24,parseFloat(bar.querySelector('i').style.width)*10,26);
      });
    }
    c.fillStyle=light?'#394d70':'#aab9d4';c.font='24px "DM Sans",sans-serif';
    c.fillText(note,42,h+189,w-84);
    c.fillText('TOP500 Explorer  /  Course dataset · Jun 2018 – Nov 2026',42,h+229);
    canvas.toBlob(blob=>{
      if(!blob){alert('Could not save the chart. Please try again.');return}
      const url=URL.createObjectURL(blob);
      const suffix=world?world.view+'-'+world.frame.id:location.pathname.slice(1)+(identity?'-'+identity.match(/\d+/)[0]:'');
      save(url,'top500-'+suffix+'.png');
      setTimeout(()=>URL.revokeObjectURL(url),15000);
    });
  }
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-csv],[data-png]');
    if(!button)return;
    document.dispatchEvent(new Event('freezeview'));
    if(button.hasAttribute('data-csv')){
      const slug=button.closest('[data-report]').dataset.report;
      save('/exports/'+slug+'.csv'+activeUrl().search,'top500-'+slug+'.csv');
    }else{
      await document.fonts.ready;
      png(button);
    }
  });
})();
