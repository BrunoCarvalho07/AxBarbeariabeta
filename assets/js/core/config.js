/** Configurações do negócio. */
window.AX_CONFIG = {
  whatsapp: '5511948568716',
  slotMinutes: 60,
  // 0 = domingo ... 6 = sábado. Dia sem lista = fechado.
  hours: {
    3: ['10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30'],
    4: ['10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30'],
    5: ['10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30'],
    6: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']
  },
  hoursLabel: 'Quarta a sexta, 10:30 às 20:30. Sábado, 9h às 17h.',
  // SHA-256 de "usuario:senha". Para trocar em definitivo, use Painel > Senha e cole aqui o código gerado.
  adminHash: '466371dd0b3a995b937627f08cc494769fac35d7d88d96d59672537685405cfd'
};
