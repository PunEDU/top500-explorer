const toggle = document.querySelector('#nav-toggle');
const links = [...document.querySelectorAll('#links a')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const progress = document.querySelector('#progress');
const sections = links.map(link => document.querySelector(link.hash));
try {
  sessionStorage.setItem('guideLanguage', document.documentElement.lang);
} catch { /* Navigation works without session storage. */ }

function closeMenu() {
  toggle.setAttribute('aria-expanded', 'false');
}
document.addEventListener('click', event => {
  if (toggle.contains(event.target)) {
    toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true');
  } else closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.bar')) closeMenu();
});

function updateLocation() {
  const height = document.documentElement.scrollHeight - innerHeight;
  const active = scrollY >= height - 2 ? links.length - 1 :
    sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .3);
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  progress.style.transform = 'scaleX(' + scrollY / Math.max(1, height) + ')';
}
addEventListener('scroll', updateLocation, { passive:true });
addEventListener('resize', updateLocation);
updateLocation();

// Keep everything readable before JS, on anchor jumps and with reduced motion.
const observer = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    observer.unobserve(target);
    if (motion.matches) continue;
    target.animate([{opacity:.12, transform:'translateY(16px)'}, {opacity:1, transform:'none'}],
      { duration:380, easing:'ease-out' });
    target.querySelector('polyline')?.animate([
      {strokeDasharray:'1', strokeDashoffset:1}, {strokeDasharray:'1', strokeDashoffset:0}
    ], { duration:1150, easing:'ease-in-out' });
  }
}, { threshold:.1 });
document.querySelectorAll('.reveal').forEach(item => observer.observe(item));
