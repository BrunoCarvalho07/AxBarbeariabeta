/** Regras de agenda: grade por dia, duração e conflitos. */
window.AXSchedule = (() => {
  const U = window.AXUtils, C = window.AX_CONFIG;
  const slotsFor = date => date ? (C.hours[U.parseDate(date).getDay()] || []) : [];
  const span = duration => Math.ceil((duration || C.slotMinutes) / C.slotMinutes) * C.slotMinutes;

  /** Agendamento ativo que ocupa o intervalo [time, time + duration) para o barbeiro. */
  function findBooking(appointments, { date, time, duration, barberId, ignoreId }) {
    const start = U.toMinutes(time), end = start + span(duration);
    return appointments.find(a => {
      if (a.id === ignoreId || a.date !== date || a.status === 'cancelled') return false;
      if (barberId && a.barberId && a.barberId !== barberId) return false;
      const s = U.toMinutes(a.time);
      return start < s + span(a.duration) && s < end;
    });
  }

  /** Retorna null se o horário está livre, ou o motivo: 'past' | 'closing' | 'booked' | 'blocked'. */
  function unavailableReason({ appointments, blocked, date, time, duration, barberId, ignoreId, allowPast }) {
    const slots = slotsFor(date), i = slots.indexOf(time);
    if (i < 0) return 'closing';
    const needed = span(duration) / C.slotMinutes;
    const now = new Date(), today = U.toDateStr(now);
    if (!allowPast && (date < today || (date === today && U.toMinutes(time) <= now.getHours() * 60 + now.getMinutes()))) return 'past';
    if (i + needed > slots.length) return 'closing';
    if (findBooking(appointments, { date, time, duration, barberId, ignoreId })) return 'booked';
    const range = slots.slice(i, i + needed);
    if (blocked.some(b => b.date === date && range.includes(b.time))) return 'blocked';
    return null;
  }
  return { slotsFor, span, findBooking, unavailableReason };
})();
