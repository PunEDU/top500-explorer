(() => {
  const sidebar = document.getElementById('sidebar');
  const menu = document.getElementById('menu');
  const shade = document.getElementById('shade');
  const narrow = matchMedia('(max-width: 999px)');

  function setMenu(open) {
    sidebar.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.querySelector('img').src = open ? '/icons/x.svg' : '/icons/menu.svg';
    menu.querySelector('span').textContent = open ? 'Close' : 'Menu';
    shade.hidden = !open;
  }

  menu.addEventListener('click', () => setMenu(shade.hidden));
  shade.addEventListener('click', () => setMenu(false));
  sidebar.addEventListener('click', event => {
    if (!shade.hidden && event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (!shade.hidden && event.key === 'Escape') {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!shade.hidden && !sidebar.contains(event.target)) setMenu(false);
  });
  narrow.addEventListener('change', () => setMenu(false));
  window.addEventListener('pageshow', () => setMenu(false));
})();
