/** Desenha cardápio, combos, planos e textos dinâmicos a partir do estado central. */
window.AXRender = (() => {
  const U = window.AXUtils, S = window.AXSchedule, Store = window.AXStore, C = window.AXConfig || window.AX_CONFIG;
  const $ = id => document.getElementById(id);
  const DAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  let activeId = null, locked = 0;

  function activate(id) {
    const row = document.querySelector(`.menu-row[data-id="${CSS.escape(id || '')}"]`);
    if (!row) return;
    activeId = id;
    document.querySelectorAll('.menu-row').forEach(r => r.classList.toggle('active', r === row));
    window.AXScenes.showTool(row.dataset.tool, $('toolLabel'));
    // No computador a ferramenta acompanha a linha ativa; no celular ela fica fixa no topo.
    const float = $('toolFloat');
    float.style.setProperty('--y', `${row.offsetTop + row.offsetHeight / 2}px`);
  }

  function services(data) {
    const list = data.services.filter(s => s.active);
    $('serviceMenu').innerHTML = list.map((s, i) => `
      <li class="menu-row" data-id="${U.esc(s.id)}" data-tool="${U.esc(s.tool)}">
        <span class="menu-num">#${i}</span>
        <button type="button" class="menu-main"><span class="menu-name">${U.esc(s.name)}</span><span class="menu-desc">${U.esc(s.desc)}</span></button>
        <span class="menu-time">${s.duration} min</span>
        <span class="menu-price">${U.money(s.price)}</span>
        <button type="button" class="pill pill-solid pill-sm" data-book="service:${U.esc(s.id)}">Agendar <span class="arrow">↗</span></button>
      </li>`).join('');
    activate(list.some(s => s.id === activeId) ? activeId : list[0]?.id);
  }

  function combos(data) {
    const list = data.combos.filter(c => c.active);
    $('combos').hidden = !list.length;
    $('comboGrid').innerHTML = list.map(c => {
      const full = Store.originalPrice(c, data);
      return `<article class="card tilt">
        ${full > c.price ? `<span class="tag">Economize ${U.money(full - c.price)}</span>` : ''}
        <h3>${U.esc(c.name)}</h3><p class="card-desc">${U.esc(c.desc)}</p>
        <div class="card-price">${full > c.price ? `<s>${U.money(full)}</s>` : ''}<b>${U.money(c.price)}</b></div>
        <button type="button" class="pill pill-solid" data-book="combo:${U.esc(c.id)}">Agendar este combo <span class="arrow">↗</span></button>
      </article>`;
    }).join('');
  }

  function plans(data) {
    const list = data.plans.filter(p => p.active);
    $('planos').hidden = !list.length;
    $('planGrid').innerHTML = list.map(p => `
      <article class="card tilt ${p.featured ? 'featured' : ''}">
        ${p.featured ? '<span class="badge">Mais assinado</span>' : ''}
        <h3>${U.esc(p.name)}</h3><p class="card-desc">${U.esc(p.desc)}</p>
        <div class="card-price"><b>${U.money(p.price)}</b><small>/mês</small></div>
        <ul class="benefits">${p.benefits.map(b => `<li>${U.esc(b)}</li>`).join('')}</ul>
        <button type="button" class="pill ${p.featured ? 'pill-solid' : 'pill-ghost'}" data-book="plan:${U.esc(p.id)}">Assinar e agendar</button>
      </article>`).join('');
  }

  /** Status "aberto agora" e próximo horário livre, calculados pela agenda. */
  function availability(data) {
    const now = new Date(), minutes = now.getHours() * 60 + now.getMinutes();
    const today = S.slotsFor(U.toDateStr(now));
    const open = today.length && minutes >= U.toMinutes(today[0]) && minutes <= U.toMinutes(today.at(-1));
    let next = null;
    const barber = data.barbers.find(b => b.active);
    for (let i = 0; i < 14 && !next; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), date = U.toDateStr(day);
      const time = S.slotsFor(date).find(t => !Store.check({ date, time: t, duration: C.slotMinutes, barberId: barber?.id }));
      if (time) next = `${i === 0 ? 'hoje' : i === 1 ? 'amanhã' : DAYS[day.getDay()]} às ${time}`;
    }
    $('openStatus').textContent = open ? '● Aberto agora' : `○ Fechado agora${next ? ` · próximo horário ${next}` : ''}`;
    $('nextSlot').textContent = next || 'consulte no WhatsApp';
  }

  function all() {
    const data = Store.catalog();
    services(data); combos(data); plans(data); availability(data);
    $('footerServices').innerHTML = data.services.filter(s => s.active).map(s => `<li><a href="#servicos">${U.esc(s.name)}</a></li>`).join('');
  }

  function init() {
    window.AXScenes.initTool($('toolCanvas'));
    const menu = $('serviceMenu');
    ['mouseover', 'focusin', 'click'].forEach(type => menu.addEventListener(type, e => {
      const row = e.target.closest('.menu-row');
      if (row) { locked = performance.now() + 900; if (row.dataset.id !== activeId) activate(row.dataset.id); }
    }));
    addEventListener('scroll', () => {
      if (performance.now() < locked) return;
      const rows = [...menu.children];
      const line = innerHeight * (innerWidth < 900 ? 0.65 : 0.55);
      const row = rows.find(r => r.getBoundingClientRect().bottom > line) || rows.at(-1);
      const top = menu.getBoundingClientRect().top;
      if (row && top < innerHeight && row.dataset.id !== activeId) activate(row.dataset.id);
    }, { passive: true });
    addEventListener('resize', () => activate(activeId));
    document.fonts?.ready.then(() => activate(activeId));
    all();
  }
  return { init, all };
})();
