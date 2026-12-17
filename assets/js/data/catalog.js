/**
 * Catálogo publicado (o que todo visitante vê).
 * O painel permite editar e "Exportar catálogo": substitua este arquivo pelo exportado e publique.
 * Combos, planos, durações e barbeiro abaixo são EXEMPLOS a confirmar.
 */
window.AX_CATALOG = {
  updatedAt: 1,
  services: [
    { id: 'corte', name: 'Corte masculino', desc: 'Tesoura e máquina, com acabamento na navalha', price: 45, duration: 45, tool: 'clipper', active: true },
    { id: 'barba', name: 'Barba completa', desc: 'Toalha quente, navalha e finalização', price: 35, duration: 30, tool: 'razor', active: true },
    { id: 'sobrancelha', name: 'Sobrancelha na navalha', desc: 'Design e alinhamento', price: 20, duration: 15, tool: 'brow', active: true },
    { id: 'pigmentacao', name: 'Pigmentação de barba', desc: 'Uniformiza falhas e realça o contorno', price: 40, duration: 30, tool: 'brush', active: true }
  ],
  // O valor "de" (riscado) é a soma dos serviços em "items", então acompanha os preços.
  combos: [
    { id: 'combo', name: 'Combo Corte + Barba', desc: 'O ritual completo em uma única sessão', items: ['corte', 'barba'], price: 70, duration: 60, active: true },
    { id: 'executivo', name: 'Combo Executivo', desc: 'Corte, barba e sobrancelha', items: ['corte', 'barba', 'sobrancelha'], price: 85, duration: 75, active: true },
    { id: 'pai-filho', name: 'Combo Pai & Filho', desc: 'Dois cortes no mesmo horário marcado', items: ['corte', 'corte'], price: 80, duration: 90, active: true }
  ],
  plans: [
    { id: 'plano-corte', name: 'Corte 4x', desc: 'Para manter o corte sempre em dia', price: 150, duration: 45, featured: false, active: true,
      benefits: ['4 cortes por mês', 'Acabamento na navalha', 'Agendamento pelo site'] },
    { id: 'plano-corte-barba', name: 'Corte + Barba', desc: 'O visual completo o mês inteiro', price: 240, duration: 60, featured: true, active: true,
      benefits: ['4 cortes por mês', '4 barbas com toalha quente', 'Agendamento pelo site'] },
    { id: 'plano-vip', name: 'VIP Completo', desc: 'Todos os cuidados em um só plano', price: 300, duration: 75, featured: false, active: true,
      benefits: ['4 cortes e 4 barbas por mês', 'Sobrancelha inclusa', '1 pigmentação de barba por mês'] }
  ],
  barbers: [{ id: 'ax', name: 'Equipe Ax', active: true }]
};
