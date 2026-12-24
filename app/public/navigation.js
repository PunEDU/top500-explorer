(() => {
  const root = document.documentElement;
  const sidebar = document.getElementById('sidebar');
  const menu = document.getElementById('menu');
  const shade = document.getElementById('shade');
  const label = document.getElementById('nav-label');
  const narrow = matchMedia('(max-width: 999px)');
  const key = 'top500.sidebar';
  let desktopCompact = false;
  try { desktopCompact = localStorage.getItem(key) === 'compact'; } catch { /* Storage is optional. */ }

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
    shade.hidden = compact || !narrow.matches;
  }

  function restore() {
    setCompact(narrow.matches || desktopCompact);
  }

  menu.addEventListener('click', () => {
    const compact = !root.classList.contains('compact');
    setCompact(compact);
    if (!narrow.matches) {
      desktopCompact = compact;
      try { localStorage.setItem(key, compact ? 'compact' : 'full'); } catch { /* Keep the in-page setting. */ }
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
    if (!shade.hidden && event.target.closest('a')) setCompact(true);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!shade.hidden) {
      setCompact(true);
      menu.focus();
    }
    hideLabel();
  });
  document.addEventListener('focusin', event => {
    if (!shade.hidden && !sidebar.contains(event.target)) setCompact(true);
  });
  narrow.addEventListener('change', restore);
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      try { desktopCompact = localStorage.getItem(key) === 'compact'; } catch { /* Use the current setting. */ }
      restore();
    }
  });
  restore();
})();
