/**
 * Estado central. Única camada que lê e grava dados.
 * Hoje usa localStorage (dados por navegador). Para integrar uma API, troque
 * o objeto `db` e carregue os dados antes de renderizar; as ações já são assíncronas.
 */
window.AXStore = (() => {
  const U = window.AXUtils, S = window.AXSchedule;
  const KEYS = { catalog: 'ax_catalog', appointments: 'ax_appointments', blocked: 'ax_blocked_slots', subscribers: 'ax_subscribers' };
  const listeners = new Set();

  const db = {
    read(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
      catch (e) { console.error(`Erro ao ler ${key}`, e); return fallback; }
    },
    write(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); }
      catch (e) { throw new Error('Não foi possível salvar neste navegador (armazenamento bloqueado ou cheio).'); }
    }
  };
  const emit = () => listeners.forEach(fn => fn());
  const save = (key, value) => { db.write(key, value); emit(); };
  window.addEventListener('storage', e => { if (Object.values(KEYS).includes(e.key)) emit(); });

  // ---------- Catálogo ----------
  function catalog() {
    const published = window.AX_CATALOG, local = db.read(KEYS.catalog, null);
    return structuredClone(local && local.updatedAt >= published.updatedAt ? local : published);
  }
  const saveCatalog = async data => save(KEYS.catalog, { ...data, updatedAt: Date.now() });

  const KINDS = { service: 'services', combo: 'combos', plan: 'plans' };
  /** Item agendável por "tipo:id". */
  function findItem(ref, data = catalog()) {
    const [type, id] = String(ref).split(':');
    const item = (data[KINDS[type]] || []).find(x => x.id === id);
    return item ? { ...item, type } : null;
  }
  const originalPrice = (combo, data = catalog()) =>
    combo.items.reduce((sum, id) => sum + (data.services.find(s => s.id === id)?.price || 0), 0);

  // ---------- Agenda ----------
  /** Converte também os registros do formato antigo do site. */
  const appointments = () => db.read(KEYS.appointments, []).map(a => ({
    ...a,
    price: typeof a.price === 'number' ? a.price : Number(String(a.price || '').replace(/[^\d,]/g, '').replace(',', '.')) || 0,
    status: a.status === 'confirmed' ? 'pending' : a.status,
    duration: a.duration || 60
  }));
  const blocked = () => db.read(KEYS.blocked, []);
  const subscribers = () => db.read(KEYS.subscribers, []);
  const check = opts => S.unavailableReason({ appointments: appointments(), blocked: blocked(), ...opts });

  async function createBooking({ itemRef, barberId, date, time, clientName, phone, notes, allowPast }) {
    const item = findItem(itemRef);
    if (!item || !item.active) throw new Error('Este item não está mais disponível.');
    if (check({ date, time, barberId, duration: item.duration, allowPast })) {
      throw new Error('Este horário não está mais disponível. Escolha outro.');
    }
    const appointment = {
      id: U.uid('AX'), clientName, phone, notes, barberId, date, time,
      itemType: item.type, itemId: item.id, service: item.name, price: item.price,
      duration: item.duration, status: 'pending', createdAt: new Date().toISOString()
    };
    save(KEYS.appointments, [...appointments(), appointment]);
    const known = subscribers().some(s => s.planId === item.id && s.status !== 'cancelled' && s.phone === phone);
    if (item.type === 'plan' && !known) await addSubscriber({ name: clientName, phone, planId: item.id, status: 'pending' });
    return appointment;
  }

  async function setStatus(id, status) {
    const list = appointments(), target = list.find(a => a.id === id);
    if (!target) return;
    if (target.status === 'cancelled' && status !== 'cancelled' &&
        S.findBooking(list, { ...target, ignoreId: id })) {
      throw new Error('Já existe outro agendamento ativo neste horário.');
    }
    target.status = status;
    save(KEYS.appointments, list);
  }
  const removeAppointment = async id => save(KEYS.appointments, appointments().filter(a => a.id !== id));

  async function toggleBlock(date, time) {
    const list = blocked(), rest = list.filter(b => !(b.date === date && b.time === time));
    save(KEYS.blocked, rest.length < list.length ? rest : [...list, { date, time, blockedAt: new Date().toISOString() }]);
  }

  async function addSubscriber({ name, phone, planId, status = 'active' }) {
    const plan = findItem(`plan:${planId}`);
    if (!plan) throw new Error('Plano não encontrado.');
    save(KEYS.subscribers, [...subscribers(), { id: U.uid('SUB'), name, phone, planId, planName: plan.name, price: plan.price, status, createdAt: new Date().toISOString() }]);
  }
  const setSubscriberStatus = async (id, status) => save(KEYS.subscribers, subscribers().map(s => s.id === id ? { ...s, status } : s));

  return {
    catalog, saveCatalog, findItem, originalPrice, appointments, blocked, subscribers, check,
    createBooking, setStatus, removeAppointment, toggleBlock, addSubscriber, setSubscriberStatus,
    onChange: fn => listeners.add(fn)
  };
})();
