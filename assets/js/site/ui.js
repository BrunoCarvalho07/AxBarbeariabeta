/** Cabeçalho, menu, revelação ao rolar e inicialização do site. */
document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  window.AXRender.init();
  window.AXBooking.init();
  window.AXEffects.init();
  window.AXStore.onChange(() => { window.AXRender.all(); window.AXBooking.refresh(); });
  window.AXScenes.initOrbit($('orbitCanvas'));
  window.AXEffects.intro(() => {
    document.body.classList.add('ready');
    window.AXChair?.init($('chairCanvas'), $('inicio'));
  });

  const dark = [...document.querySelectorAll('.paper')];
  const onScroll = () => {
    $('mainHeader').classList.toggle('scrolled', scrollY > 40);
    $('mainHeader').classList.toggle('on-paper', dark.some(s => { const r = s.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36; }));
    document.body.classList.toggle('past-hero', scrollY > innerHeight * 0.6);
    const max = document.documentElement.scrollHeight - innerHeight;
    $('scrollProgress').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Paralaxe das palavras e inclinação dos cartões com o mouse
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    addEventListener('pointermove', e => {
      const hero = $('inicio');
      hero.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3));
      hero.style.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3));
      document.querySelectorAll('.tilt').forEach(card => {
        const r = card.getBoundingClientRect();
        const inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
        card.style.setProperty('--rx', inside ? `${((e.clientY - r.top) / r.height - 0.5) * -6}deg` : '0deg');
        card.style.setProperty('--ry', inside ? `${((e.clientX - r.left) / r.width - 0.5) * 6}deg` : '0deg');
      });
    }, { passive: true });
  }

  const nav = $('mobileNav'), toggle = $('menuToggle');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    nav.inert = !open;
    toggle.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  setMenu(false);
  toggle.addEventListener('click', () => setMenu(true));
  nav.addEventListener('click', e => { if (e.target.closest('a, #mobileNavClose')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.08 });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('in'));
});
