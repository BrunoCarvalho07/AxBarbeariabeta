/** Abertura com o pente, texto revelado na rolagem, espelhos, nota e depoimentos. */
window.AXEffects = (() => {
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Fios desalinhados que o pente alinha da esquerda para a direita. Uma vez por sessão. */
  function intro(done) {
    const el = $('intro'), canvas = $('introCanvas');
    let seen = false;
    try { seen = sessionStorage.getItem('ax_intro') === '1'; sessionStorage.setItem('ax_intro', '1'); } catch { /* sem armazenamento */ }
    const finish = () => {
      if (el.classList.contains('out')) return;
      el.classList.add('out');
      setTimeout(() => el.remove(), 900);
      done();
    };
    const ctx = canvas.getContext('2d');
    if (seen || still || !ctx) { el.remove(); return done(); }
    const w = canvas.width = innerWidth, h = canvas.height = innerHeight;
    const hairs = Array.from({ length: Math.min(1100, w) }, () => ({ x: Math.random() * w, y: Math.random() * h, a: Math.random() * Math.PI * 2, len: 30 + Math.random() * 90, c: 0.1 + Math.random() * 0.4 }));
    let start;
    el.addEventListener('click', finish);
    setTimeout(finish, 3200);
    const draw = now => {
      start ||= now;
      const k = Math.min(1, (now - start) / 1800), comb = -80 + (w + 160) * (k * k * (3 - 2 * k));
      ctx.clearRect(0, 0, w, h);
      for (const hair of hairs) {
        const combed = Math.min(1, Math.max(0, (comb - hair.x) / 120));
        const a = hair.a * (1 - combed) + 0.12 * combed;
        ctx.strokeStyle = `rgba(255,255,255,${hair.c})`;
        ctx.beginPath();
        ctx.moveTo(hair.x, hair.y);
        ctx.quadraticCurveTo(hair.x + Math.cos(a + (1 - combed)) * hair.len / 2, hair.y + Math.sin(a + (1 - combed)) * hair.len / 2, hair.x + Math.cos(a) * hair.len, hair.y + Math.sin(a) * hair.len);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.fillRect(comb, 0, 3, h);
      for (let y = 4; y < h; y += 14) ctx.fillRect(comb - 34, y, 34, 3);
      if (k < 1) requestAnimationFrame(draw); else finish();
    };
    requestAnimationFrame(draw);
  }

  function words() {
    const el = document.querySelector('[data-words]');
    const spans = [];
    const wrap = node => [...node.childNodes].forEach(child => {
      if (child.nodeType !== 3) return wrap(child);
      const frag = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach(part => {
        if (!part.trim()) return frag.append(part);
        const span = document.createElement('span');
        span.className = 'word'; span.textContent = part;
        spans.push(span); frag.append(span);
      });
      child.replaceWith(frag);
    });
    wrap(el);
    const section = el.closest('.manifesto');
    const update = () => {
      const r = section.getBoundingClientRect();
      const p = still ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / (r.height - innerHeight * 0.55)));
      spans.forEach((s, i) => s.classList.toggle('lit', i < p * spans.length * 1.15));
    };
    addEventListener('scroll', update, { passive: true });
    update();

    const fact = $('fact'), facts = fact.dataset.facts.split(';').map(f => f.split('|'));
    let n = 0;
    const show = () => {
      const [title, text] = facts[n++ % facts.length];
      fact.innerHTML = '<b></b><span></span>';
      fact.firstChild.textContent = title;
      fact.lastChild.textContent = text;
    };
    show();
    if (!still) setInterval(show, 3200);
  }

  function mirrors() {
    const all = document.querySelectorAll('.mirror');
    const open = m => all.forEach(x => x.classList.toggle('open', x === m));
    all.forEach(m => ['mouseenter', 'focusin', 'click'].forEach(ev => m.addEventListener(ev, () => open(m))));
    // Sem a foto (offline), o espelho continua elegante.
    document.querySelectorAll('.glass img').forEach(img => img.addEventListener('error', () => img.remove()));
  }

  function score() {
    const el = $('score'), target = Number(el.dataset.value);
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      if (still) return;
      let start;
      const tick = now => {
        start ||= now;
        const k = Math.min(1, (now - start) / 1400);
        el.textContent = (target * (1 - (1 - k) ** 3)).toFixed(1).replace('.', ',');
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
  }

  const REVIEWS = [
    ['Melhor barbearia da Penha sem dúvidas! Atendimento nota mil, pontualidade e o degradê navalhado ficou perfeito.', 'Matheus Santana · Google Maps'],
    ['A barboterapia é fantástica. A toalha quente e os produtos deixam a pele lisa sem irritar em nada.', 'Rodrigo Carvalho · Cliente frequente'],
    ['Sempre faço o combo corte e barba. Saio renovado! Agendar e falar direto no WhatsApp facilita demais.', 'Gabriel Almeida · Google Maps']
  ];
  function quotes() {
    let n = 0;
    const show = () => {
      const [text, by] = REVIEWS[n++ % REVIEWS.length];
      const card = $('quote').parentElement;
      card.classList.remove('flip'); void card.offsetWidth; card.classList.add('flip');
      $('quote').textContent = `“${text}”`;
      $('quoteBy').textContent = by;
    };
    $('quoteNext').addEventListener('click', show);
    show();
  }

  return { intro, init() { words(); mirrors(); score(); quotes(); } };
})();
