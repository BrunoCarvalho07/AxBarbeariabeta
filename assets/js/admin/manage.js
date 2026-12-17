/** Edição de serviços, combos, planos e barbeiros. Cada alteração é salva na hora. */
window.AXManage = (() => {
  const U = window.AXUtils, Store = window.AXStore;
  const $ = id => document.getElementById(id);
  const TOOLS = { clipper: 'Máquina', razor: 'Navalha', scissors: 'Tesoura e pente', brow: 'Acabamento', brush: 'Pincel' };
  let saving = false, toast = () => {};

  const field = (label, key, value, type = 'text', extra = '') =>
    `<label class="field"><span>${label}</span><input type="${type}" data-key="${key}" value="${U.esc(value)}" ${extra}></label>`;
  const price = x => field('Preço (R$)', 'price', x.price, 'number', 'min="0" step="0.01"');
  const duration = x => field('Duração (min)', 'duration', x.duration, 'number', 'min="5" step="5"');

  const BODY = {
    services: x => field('Nome', 'name', x.name) + field('Descrição', 'desc', x.desc) + price(x) + duration(x) +
      `<label class="field"><span>Ferramenta</span><select data-key="tool">${Object.entries(TOOLS).map(([v, l]) => `<option value="${v}" ${v === x.tool ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`,
    combos: (x, data) => field('Nome', 'name', x.name) + field('Descrição', 'desc', x.desc) + price(x) + duration(x) +
      `<fieldset class="field wide"><legend>Serviços incluídos (quantidade)</legend><div class="chips">${data.services.map(s =>
        `<label class="qty">${U.esc(s.name)}<input type="number" min="0" max="9" data-item="${U.esc(s.id)}" value="${x.items.filter(i => i === s.id).length}"></label>`).join('')}</div></fieldset>`,
    plans: x => field('Nome', 'name', x.name) + field('Descrição', 'desc', x.desc) + price(x) + duration(x) +
      `<label class="field wide"><span>Benefícios (um por linha)</span><textarea rows="3" data-key="benefits">${U.esc(x.benefits.join('\n'))}</textarea></label>
       <label class="check"><input type="checkbox" data-key="featured" ${x.featured ? 'checked' : ''}> Selo "Mais assinado"</label>`,
    barbers: x => field('Nome', 'name', x.name)
  };
  const NEW = {
    services: { name: 'Novo serviço', desc: '', price: 0, duration: 60, tool: 'scissors' },
    combos: { name: 'Novo combo', desc: '', items: [], price: 0, duration: 60 },
    plans: { name: 'Novo plano', desc: '', benefits: [], price: 0, duration: 60, featured: false },
    barbers: { name: 'Novo barbeiro' }
  };

  function render() {
    if (saving) return; // não redesenha durante a própria edição (perderia o foco)
    const data = Store.catalog();
    Object.keys(BODY).forEach(kind => {
      $(`list-${kind}`).innerHTML = data[kind].map(x => `
        <div class="item ${x.active ? '' : 'paused'}" data-kind="${kind}" data-id="${U.esc(x.id)}">
          ${BODY[kind](x, data)}
          <label class="check"><input type="checkbox" data-key="active" ${x.active ? 'checked' : ''}> Ativo no site</label>
        </div>`).join('');
    });
  }

  async function update(mutate) {
    const data = Store.catalog();
    mutate(data);
    saving = true;
    try { await Store.saveCatalog(data); toast('Salvo.'); }
    catch (e) { toast(e.message); }
    finally { saving = false; }
  }

  async function onChange(e) {
    const input = e.target, card = input.closest('.item');
    if (!card) return;
    const { kind, id } = card.dataset, { key, item: serviceId } = input.dataset;
    let value = input.type === 'checkbox' ? input.checked : input.value.trim();
    if (key === 'name' && !value) { toast('O nome não pode ficar vazio.'); return render(); }
    if (input.type === 'number' && (value === '' || !(Number(value) >= 0))) { toast('Informe um número válido.'); return render(); }
    if (input.type === 'number') value = Number(value);
    if (key === 'benefits') value = value.split('\n').map(v => v.trim()).filter(Boolean);
    await update(data => {
      const item = data[kind].find(x => x.id === id);
      if (serviceId) item.items = [...item.items.filter(i => i !== serviceId), ...Array(Math.min(9, Math.floor(value))).fill(serviceId)];
      else item[key] = value;
      if (key === 'featured' && value) data.plans.forEach(p => { p.featured = p.id === id; });
    });
    if (key === 'active' || key === 'featured') render();
  }

  function exportCatalog() {
    const file = `/** Catálogo publicado. Exportado pelo painel em ${new Date().toLocaleString('pt-BR')}. */\nwindow.AX_CATALOG = ${JSON.stringify({ ...Store.catalog(), updatedAt: Date.now() }, null, 2)};\n`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([file], { type: 'text/javascript' }));
    link.download = 'catalog.js';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function init(showToast) {
    toast = showToast;
    const panel = $('tab-catalog');
    panel.addEventListener('change', onChange);
    panel.addEventListener('click', async e => {
      const kind = e.target.closest('[data-add]')?.dataset.add;
      if (!kind) return;
      await update(data => data[kind].push({ ...structuredClone(NEW[kind]), id: U.uid(kind), active: false }));
      render();
      toast('Criado pausado. Preencha e marque "Ativo no site".');
    });
    $('btnExport').addEventListener('click', exportCatalog);
    render();
  }
  return { init, render };
})();
