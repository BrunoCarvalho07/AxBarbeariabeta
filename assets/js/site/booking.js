/** Fluxo: item -> barbeiro -> data/horário -> nome e WhatsApp. */
window.AXBooking = (() => {
  const U = window.AXUtils, S = window.AXSchedule, Store = window.AXStore;
  const $ = id => document.getElementById(id);
  const state = { itemRef: 'combo:combo', barberId: '', time: '' };
  const REASONS = { booked: 'Ocupado', blocked: 'Ocupado', past: 'Encerrado', closing: 'Sem tempo' };

  function renderOptions() {
    const data = Store.catalog();
    const groups = [['Serviços', 'service', data.services], ['Combos', 'combo', data.combos], ['Planos mensais', 'plan', data.plans]];
    const refs = [];
    $('bookService').innerHTML = groups.map(([label, type, list]) => `<optgroup label="${label}">${list.filter(x => x.active).map(x => {
      refs.push(`${type}:${x.id}`);
      return `<option value="${type}:${U.esc(x.id)}">${U.esc(x.name)} (${U.money(x.price)}${type === 'plan' ? '/mês' : ''})</option>`;
    }).join('')}</optgroup>`).join('');
    if (!refs.includes(state.itemRef)) state.itemRef = refs[0] || '';
    $('bookService').value = state.itemRef;

    const barbers = data.barbers.filter(b => b.active);
    if (!barbers.some(b => b.id === state.barberId)) state.barberId = barbers[0]?.id || '';
    $('barberList').innerHTML = barbers.map(b => `<label class="chip"><input type="radio" name="barber" value="${U.esc(b.id)}" ${b.id === state.barberId ? 'checked' : ''}><span>${U.esc(b.name)}</span></label>`).join('');
  }

  function renderSlots() {
    const item = Store.findItem(state.itemRef), date = $('bookDate').value;
    const slots = S.slotsFor(date);
    const free = slots.filter(t => item && state.barberId && !Store.check({ date, time: t, duration: item.duration, barberId: state.barberId }));
    if (!free.includes(state.time)) state.time = free[0] || '';
    $('slots').innerHTML = !slots.length
      ? `<p class="slots-empty"><b>Fechado nesta data.</b> ${window.AX_CONFIG.hoursLabel}</p>`
      : slots.map(t => {
          const reason = item && Store.check({ date, time: t, duration: item.duration, barberId: state.barberId });
          return `<button type="button" class="slot ${t === state.time ? 'active' : ''}" data-time="${t}" aria-pressed="${t === state.time}" ${reason ? 'disabled' : ''}>${t}${reason ? `<small>${REASONS[reason]}</small>` : ''}</button>`;
        }).join('');
    renderSummary();
  }

  function renderSummary() {
    const data = Store.catalog(), item = Store.findItem(state.itemRef, data);
    const barber = data.barbers.find(b => b.id === state.barberId);
    const rows = [
      ['Escolha', item?.name], ['Barbeiro', barber?.name], ['Data', U.dateBR($('bookDate').value)],
      ['Horário', state.time || 'Sem horário livre'],
      ['Valor', item ? U.money(item.price) + (item.type === 'plan' ? '/mês' : '') : '']
    ];
    $('summary').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${U.esc(v || '-')}</dd></div>`).join('');
  }

  const refresh = () => { renderOptions(); renderSlots(); };

  function select(ref) {
    state.itemRef = ref;
    $('bookingDone').hidden = true;
    refresh();
    $('agendamento').scrollIntoView({ behavior: 'smooth' });
  }

  function whatsappMessage(a, barberName) {
    return ['💈 *NOVO AGENDAMENTO - AX BARBEARIA*', '📍 Unidade Penha (Metrô Guilhermina)', '',
      `👤 *Cliente:* ${a.clientName}`, `📱 *WhatsApp:* ${a.phone}`, `✂️ *Serviço:* ${a.service} (${U.money(a.price)}${a.itemType === 'plan' ? '/mês' : ''})`,
      `🧔 *Barbeiro:* ${barberName}`, `📅 *Data:* ${U.dateBR(a.date)}`, `⏰ *Horário:* ${a.time}`,
      a.notes ? `📝 *Observação:* ${a.notes}` : '', '', '_Olá! Registrei meu agendamento no site e gostaria de confirmar._'
    ].filter((line, i) => line || i === 2 || i === 10).join('\n');
  }

  async function submit(e) {
    e.preventDefault();
    const error = $('bookError');
    const fail = (msg, field) => { error.textContent = msg; field?.focus(); };
    error.textContent = '';
    const clientName = $('clientName').value.trim(), phone = U.phoneDigits($('clientPhone').value);
    if (!state.time) return fail('Escolha uma data com horário livre.', $('bookDate'));
    if (clientName.length < 2) return fail('Informe seu nome.', $('clientName'));
    if (phone.length < 10 || phone.length > 11) return fail('Informe o WhatsApp com DDD.', $('clientPhone'));
    try {
      const barberName = Store.catalog().barbers.find(b => b.id === state.barberId)?.name || '';
      const appointment = await Store.createBooking({
        itemRef: state.itemRef, barberId: state.barberId, date: $('bookDate').value, time: state.time,
        clientName, phone, notes: $('clientNotes').value.trim()
      });
      const url = `https://wa.me/${window.AX_CONFIG.whatsapp}?text=${encodeURIComponent(whatsappMessage(appointment, barberName))}`;
      $('doneLink').href = url;
      $('doneText').textContent = `${appointment.service}, ${U.dateBR(appointment.date)} às ${appointment.time}. Envie a mensagem no WhatsApp para a barbearia receber o pedido.`;
      $('bookingDone').hidden = false;
      $('clientNotes').value = '';
      refresh();
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) { fail(err.message); refresh(); }
  }

  function init() {
    const date = $('bookDate');
    date.min = U.toDateStr();
    // Começa no primeiro dia com horário futuro.
    const day = new Date();
    for (let i = 0; i < 8; i++, day.setDate(day.getDate() + 1)) {
      const d = U.toDateStr(day);
      if (S.slotsFor(d).some(t => !Store.check({ date: d, time: t, duration: 60 }))) break;
    }
    date.value = U.toDateStr(day);

    date.addEventListener('change', renderSlots);
    $('bookService').addEventListener('change', e => { state.itemRef = e.target.value; renderSlots(); });
    $('barberList').addEventListener('change', e => { state.barberId = e.target.value; renderSlots(); });
    $('slots').addEventListener('click', e => {
      const slot = e.target.closest('.slot');
      if (slot) { state.time = slot.dataset.time; renderSlots(); }
    });
    $('bookingForm').addEventListener('submit', submit);
    document.addEventListener('click', e => {
      const trigger = e.target.closest('[data-book]');
      if (trigger) select(trigger.dataset.book);
    });
    refresh();
  }
  return { init, refresh };
})();
