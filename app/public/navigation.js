(() => {
  const root = document.documentElement;
  const sidebar = document.getElementById('sidebar');
  const menu = document.getElementById('menu');
  const shade = document.getElementById('shade');
  const label = document.getElementById('nav-label');
  const narrow = matchMedia('(max-width: 999px)');
  const key = 'top500.sidebar';
  let desktopCompact = true;
  try { desktopCompact = sessionStorage.getItem(key) !== 'full'; } catch { /* Storage is optional. */ }

  function hideLabel() {
    label.hidden = true;
  }

  function showLabel(target) {
    const item = target.closest('#menu, #navigation a');
    if (!item || (item !== menu && !root.classList.contains('compact'))) return;
    const box = item.getBoundingClientRect();
    label.textContent = item === menu ? menu.getAttribute('aria-label') : item.textContent.trim();
    label.style.left = (item === menu ? box.right : sidebar.getBoundingClientRect().right) + 10 + 'px';
    label.style.top = Math.max(24, Math.min(innerHeight - 24, box.top + box.height / 2)) + 'px';
    label.hidden = false;
  }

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
  sidebar.addEventListener('scroll', hideLabel);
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
      try { desktopCompact = sessionStorage.getItem(key) !== 'full'; } catch { /* Use the current setting. */ }
      restore();
    }
  });
  restore();
})();
