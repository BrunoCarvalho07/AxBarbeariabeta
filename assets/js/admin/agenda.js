/** Resumo, grade de horários, lista de agendamentos, registro manual e assinantes. */
window.AXAgenda = (() => {
  const U = window.AXUtils, S = window.AXSchedule, Store = window.AXStore;
  const $ = id => document.getElementById(id);
  const STATUS = { pending: 'Pendente', done: 'Concluído', cancelled: 'Cancelado' };
  const SUB_STATUS = { pending: 'Aguardando', active: 'Ativo', cancelled: 'Cancelado' };
  const options = (map, current) => Object.entries(map).map(([v, l]) => `<option value="${v}" ${v === current ? 'selected' : ''}>${l}</option>`).join('');
  const waLink = phone => phone
    ? `<a class="pill pill-ghost pill-sm" target="_blank" rel="noopener noreferrer" href="https://wa.me/55${U.phoneDigits(phone)}"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>` : '';
  const selectedDate = () => $('adminDate').value || U.toDateStr();

  function metrics() {
    const today = U.toDateStr(), month = today.slice(0, 7);
    const valid = Store.appointments().filter(a => a.status !== 'cancelled');
    const active = Store.subscribers().filter(s => s.status === 'active');
    // Planos entram pela mensalidade do assinante, não pela visita.
    const sum = list => list.filter(a => a.itemType !== 'plan').reduce((t, a) => t + a.price, 0);
    const cards = [
      ['Agendamentos hoje', valid.filter(a => a.date === today).length],
      ['Estimado hoje', U.money(sum(valid.filter(a => a.date === today)))],
      ['Estimado no mês', U.money(sum(valid.filter(a => a.date.startsWith(month))) + active.reduce((t, s) => t + s.price, 0))],
      ['Assinantes ativos', active.length]
    ];
    $('metrics').innerHTML = cards.map(([label, value]) => `<div class="metric"><p>${label}</p><strong>${value}</strong></div>`).join('');
  }

  function slots() {
    const date = selectedDate(), times = S.slotsFor(date);
    const list = Store.appointments().filter(a => a.date === date && a.status !== 'cancelled');
    const blocked = Store.blocked();
    let free = 0;
    const html = times.map(time => {
      const start = U.toMinutes(time);
      const here = list.filter(a => start >= U.toMinutes(a.time) && start < U.toMinutes(a.time) + S.span(a.duration));
      const isBlocked = blocked.some(b => b.date === date && b.time === time);
      if (!here.length && !isBlocked) free++;
      const info = here.length ? here.map(a => U.esc(a.clientName)).join(', ') : isBlocked ? 'Bloqueado' : 'Livre';
      return `<div class="slot-card ${here.length ? 'busy' : isBlocked ? 'blocked' : ''}">
        <b>${time}</b><span>${info}</span>
        ${!here.length || isBlocked ? `<button type="button" class="pill pill-ghost pill-sm" data-block="${time}">${isBlocked ? 'Liberar' : 'Bloquear'}</button>` : ''}
      </div>`;
    }).join('');
    $('slotGrid').innerHTML = html || '<p class="empty">Barbearia fechada neste dia.</p>';
    $('slotCount').textContent = times.length ? `${free} livres` : '';
  }

  function appointments() {
    const mode = $('filter').value, today = U.toDateStr(), date = selectedDate();
    const filters = {
      date: a => a.date === date,
      upcoming: a => a.date >= today && a.status !== 'cancelled',
      cancelled: a => a.status === 'cancelled',
      all: () => true
    };
    const list = Store.appointments().filter(filters[mode]).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const barbers = Object.fromEntries(Store.catalog().barbers.map(b => [b.id, b.name]));
    $('appointments').innerHTML = list.map(a => `
      <article class="row ${a.status}" data-id="${U.esc(a.id)}">
        <div class="when"><b>${U.esc(a.time)}</b><span>${U.esc(U.dateBR(a.date))}</span></div>
        <div class="who">
          <strong>${U.esc(a.clientName)}</strong>
          <span>${U.esc(a.service)} · ${U.money(a.price)}${a.itemType === 'plan' ? '/mês' : ''}${barbers[a.barberId] ? ' · ' + U.esc(barbers[a.barberId]) : ''}</span>
          <span>${U.esc(a.phone || 'sem telefone')}${a.notes ? ' · ' + U.esc(a.notes) : ''}</span>
        </div>
        <div class="actions">
          ${waLink(a.phone)}
          <select data-status aria-label="Status">${options(STATUS, a.status)}</select>
          ${a.status !== 'cancelled'
            ? '<button type="button" class="pill pill-ghost pill-sm" data-cancel>Cancelar</button>'
            : '<button type="button" class="pill pill-ghost pill-sm" data-delete>Excluir</button>'}
        </div>
      </article>`).join('') || '<p class="empty">Nenhum agendamento neste filtro.</p>';
  }

  function subscribers() {
    $('subscribers').innerHTML = Store.subscribers().map(s => `
      <article class="row ${s.status}" data-id="${U.esc(s.id)}">
        <div class="who"><strong>${U.esc(s.name)}</strong><span>${U.esc(s.planName)} · ${U.money(s.price)}/mês · ${U.esc(s.phone || 'sem telefone')}</span></div>
        <div class="actions">${waLink(s.phone)}<select data-sub aria-label="Situação">${options(SUB_STATUS, s.status)}</select></div>
      </article>`).join('') || '<p class="empty">Nenhum assinante ainda.</p>';
  }

  /** Listas do formulário manual e do cadastro de assinante. */
  function formOptions() {
    const data = Store.catalog();
    const keep = (id, html) => { const el = $(id), v = el.value; el.innerHTML = html; if ([...el.options].some(o => o.value === v)) el.value = v; };
    const opt = (v, l) => `<option value="${U.esc(v)}">${U.esc(l)}</option>`;
    keep('manualItem', [['service', data.services], ['combo', data.combos], ['plan', data.plans]]
      .flatMap(([t, l]) => l.filter(x => x.active).map(x => opt(`${t}:${x.id}`, `${x.name} (${U.money(x.price)})`))).join(''));
    keep('manualBarber', data.barbers.filter(b => b.active).map(b => opt(b.id, b.name)).join(''));
    keep('subPlan', data.plans.map(p => opt(p.id, p.name)).join(''));
    keep('manualTime', S.slotsFor($('manualDate').value).map(t => opt(t, t)).join(''));
  }

  const render = () => { metrics(); slots(); appointments(); subscribers(); formOptions(); };

  function init(toast) {
    const run = async (action, message) => {
      try { await action(); if (message) toast(message); }
      catch (e) { toast(e.message); render(); }
    };
    const id = e => e.target.closest('[data-id]')?.dataset.id;

    $('adminDate').value = $('manualDate').value = U.toDateStr();
    $('adminDate').addEventListener('change', () => { $('filter').value = 'date'; render(); });
    $('btnToday').addEventListener('click', () => { $('adminDate').value = U.toDateStr(); render(); });
    $('filter').addEventListener('change', appointments);
    $('manualDate').addEventListener('change', formOptions);

    $('slotGrid').addEventListener('click', e => {
      const time = e.target.closest('[data-block]')?.dataset.block;
      if (time) run(() => Store.toggleBlock(selectedDate(), time));
    });
    $('appointments').addEventListener('change', e => {
      if (e.target.matches('[data-status]')) run(() => Store.setStatus(id(e), e.target.value), 'Status atualizado.');
    });
    $('appointments').addEventListener('click', e => {
      if (e.target.closest('[data-cancel]')) run(() => Store.setStatus(id(e), 'cancelled'), 'Cancelado. Horário liberado.');
      if (e.target.closest('[data-delete]') && confirm('Excluir este registro para sempre?')) run(() => Store.removeAppointment(id(e)), 'Registro excluído.');
    });
    $('subscribers').addEventListener('change', e => {
      if (e.target.matches('[data-sub]')) run(() => Store.setSubscriberStatus(id(e), e.target.value), 'Assinante atualizado.');
    });

    $('manualForm').addEventListener('submit', e => {
      e.preventDefault();
      const form = e.target;
      run(async () => {
        await Store.createBooking({
          itemRef: $('manualItem').value, barberId: $('manualBarber').value, date: $('manualDate').value, time: $('manualTime').value,
          clientName: $('manualName').value.trim(), phone: U.phoneDigits($('manualPhone').value), notes: '', allowPast: true
        });
        $('manualName').value = $('manualPhone').value = '';
        form.closest('details').open = false;
      }, 'Agendamento registrado.');
    });
    $('subForm').addEventListener('submit', e => {
      e.preventDefault();
      run(async () => {
        await Store.addSubscriber({ name: $('subName').value.trim(), phone: U.phoneDigits($('subPhone').value), planId: $('subPlan').value });
        $('subName').value = $('subPhone').value = '';
      }, 'Assinante adicionado.');
    });
    render();
  }
  return { init, render };
})();
