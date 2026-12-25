const links = [...document.querySelectorAll('#links a')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const progress = document.querySelector('#progress');
const sections = links.map(link => document.querySelector(link.hash));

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
document.addEventListener('sidebarresize', updateLocation);
updateLocation();

// Loading the dashboard changes the position of every section below it.
// Keep direct links aligned unless the visitor has already started scrolling.
const landing = new AbortController();
const cancelLanding = () => landing.abort();
for (const type of ['wheel', 'touchmove', 'keydown']) {
  window.addEventListener(type, cancelLanding, { passive:true, signal:landing.signal });
}
document.addEventListener('worldchange', () => {
  if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
    cancelLanding();
    return;
  }
  if (['#explorer', '#reports', '#guide', '#glossary'].includes(location.hash)) {
    const target = document.getElementById(location.hash.slice(1));
    document.fonts.ready.then(() => {
      if (!landing.signal.aborted && '#' + target.id === location.hash) target.scrollIntoView({ behavior:'instant' });
      updateLocation();
      cancelLanding();
    });
  } else {
    updateLocation();
    cancelLanding();
  }
}, { once:true, signal:landing.signal });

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
