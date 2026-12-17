/** Funções puras compartilhadas entre site e painel. */
window.AXUtils = (() => {
  const pad = n => String(n).padStart(2, '0');
  // Data no fuso do aparelho (toISOString usa UTC e "virava o dia" às 21h no Brasil).
  const toDateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDate = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const toMinutes = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
  const dateBR = s => s ? s.split('-').reverse().join('/') : '';
  const money = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number(v) % 1 ? 2 : 0 });
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = prefix => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const phoneDigits = v => {
    let d = String(v || '').replace(/\D/g, '');
    if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
    return d;
  };
  return { toDateStr, parseDate, toMinutes, dateBR, money, esc, uid, phoneDigits };
})();
