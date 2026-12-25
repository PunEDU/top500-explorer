(() => {
  const root = document.documentElement;
  const sidebar = document.getElementById('sidebar');
  const menu = document.getElementById('menu');
  const theme = document.getElementById('theme');
  const shade = document.getElementById('shade');
  const label = document.getElementById('nav-label');
  const narrow = matchMedia('(max-width: 999px)');
  const key = 'top500.sidebar';
  const nav=document.getElementById('navigation');
  const more=document.getElementById('nav-more');
  function updateOverflow(){
    const free=nav.clientHeight+(more.hidden?0:more.offsetHeight);
    more.hidden=nav.scrollHeight<=free+1;
    const last=nav.scrollHeight-nav.clientHeight-nav.scrollTop<2;
    more.firstChild.nodeValue=last?'↑':'↓';
    more.querySelector('span').textContent=last?' Back to top':' More reports';
    more.setAttribute('aria-label',last?'Back to top of menu':'Show more menu items');
  }
  more.onclick=()=>{
    nav.scrollTop=nav.scrollTop+nav.clientHeight>=nav.scrollHeight-2?0:nav.scrollTop+nav.clientHeight-45;
  };
  nav.addEventListener('scroll',updateOverflow,{passive:true});
  new ResizeObserver(updateOverflow).observe(nav);
  let desktopCompact = true;
  try { desktopCompact = sessionStorage.getItem(key) !== 'full'; } catch { /* Storage is optional. */ }

  function hideLabel() {
    label.hidden = true;
  }

  function showLabel(target) {
    const item = target.closest('#menu, #theme, #navigation a');
    if (!item || (item !== menu && !root.classList.contains('compact'))) return;
    const box = item.getBoundingClientRect();
    label.textContent = item.getAttribute('aria-label') || item.textContent.trim();
    label.style.left = (item === menu ? box.right : sidebar.getBoundingClientRect().right) + 10 + 'px';
    label.style.top = Math.max(24, Math.min(innerHeight - 24, box.top + box.height / 2)) + 'px';
    label.hidden = false;
  }

  function setTheme(mode) {
    const light = mode === 'light';
    root.dataset.theme = light ? 'light' : 'dark';
    theme.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    theme.querySelector('img').src = light ? '/icons/moon.svg' : '/icons/sun.svg';
    theme.querySelector('span').textContent = light ? 'Dark mode' : 'Light mode';
    hideLabel();
    document.dispatchEvent(new Event('themechange'));
  }

  setTheme(root.dataset.theme);
  theme.addEventListener('click', () => {
    setTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
    try { localStorage.setItem('top500.theme', root.dataset.theme); } catch { /* Storage is optional. */ }
  });
  window.addEventListener('storage', event => {
    if (event.key === 'top500.theme') setTheme(event.newValue);
  });

  function setCompact(compact) {
    hideLabel();
    root.classList.toggle('compact', compact);
    menu.setAttribute('aria-expanded', String(!compact));
    menu.setAttribute('aria-label', compact ? 'Expand sidebar' : 'Collapse sidebar');
    menu.querySelector('img').src = compact ? '/icons/panel-left-open.svg' : '/icons/panel-left-close.svg';
    shade.classList.toggle('visible', !compact && narrow.matches);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.dispatchEvent(new Event('sidebarresize'));
    }
  }

  function restore() {
    setCompact(narrow.matches || desktopCompact);
  }

  menu.addEventListener('click', () => {
    root.classList.add('nav-motion');
    const compact = !root.classList.contains('compact');
    setCompact(compact);
    if (!narrow.matches) {
      desktopCompact = compact;
      try { sessionStorage.setItem(key, compact ? 'compact' : 'full'); } catch { /* Keep the in-page setting. */ }
    }
  });
  sidebar.addEventListener('pointerover', event => {
    if (event.pointerType !== 'touch') showLabel(event.target);
  });
  sidebar.addEventListener('pointerout', hideLabel);
  sidebar.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible')) showLabel(event.target);
  });
  sidebar.addEventListener('focusout', hideLabel);
  sidebar.addEventListener('scroll', hideLabel, true);
  window.addEventListener('resize', hideLabel);
  shade.addEventListener('click', () => setCompact(true));
  sidebar.addEventListener('click', event => {
    if (shade.classList.contains('visible') && event.target.closest('a')) setCompact(true);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (shade.classList.contains('visible')) {
      setCompact(true);
      menu.focus();
    }
    hideLabel();
  });
  document.addEventListener('focusin', event => {
    if (shade.classList.contains('visible') && !sidebar.contains(event.target)) setCompact(true);
  });
  // Notify charts and the globe after the content has reached its final width.
  sidebar.addEventListener('transitionend', event => {
    if (event.target === sidebar && event.propertyName === 'width') {
      document.dispatchEvent(new Event('sidebarresize'));
    }
  });
  narrow.addEventListener('change', () => {
    root.classList.remove('nav-motion');
    restore();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      try { setTheme(localStorage.getItem('top500.theme')); } catch { /* Keep the current theme. */ }
      try { desktopCompact = sessionStorage.getItem(key) !== 'full'; } catch { /* Use the current setting. */ }
      restore();
    }
  });
  restore();

  // Carry the selected scale through internal links, including Home and the guide.
  function updateLinks() {
    const estimated = new URLSearchParams(location.search).get('unit') === 'tf';
    for (const link of document.querySelectorAll('a[href^="/"]')) {
      const url = new URL(link.href);
      if (estimated) url.searchParams.set('unit', 'tf');
      else url.searchParams.delete('unit');
      link.href = url.pathname + url.search + url.hash;
    }
  }
  document.addEventListener('unitchange', updateLinks);
  document.addEventListener('DOMContentLoaded', updateLinks);
  document.addEventListener('htmx:afterSwap', updateLinks);
  document.addEventListener('htmx:historyRestore', updateLinks);
})();
