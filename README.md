# 💈 AX Barbearia — Unidade Penha

Site e painel em HTML, CSS e JavaScript puro. Sem build: abra `index.html` no navegador.

## Estrutura
```
index.html               Landing page, cardápio, combos, planos e agendamento
admin.html               Painel do barbeiro
assets/js/data/          catalog.js: preços, serviços, combos, planos, barbeiros
assets/js/core/          Configuração, utilitários, regras de agenda e estado central (store.js)
assets/js/site/          Cadeira e objetos 3D, abertura, efeitos de rolagem e agendamento
assets/js/admin/         Login, agenda, assinantes e edição do catálogo
assets/vendor/           Three.js r160 (MIT) e fontes Unbounded e Inter (OFL)
```

## Como os dados funcionam hoje
Tudo é salvo em `localStorage`, ou seja, **em cada navegador separadamente**:
- o painel não recebe sozinho os pedidos feitos em outros aparelhos (chegam pelo WhatsApp);
- o bloqueio de horário não vale entre clientes diferentes;
- para publicar novos preços: Painel > Preços e serviços > **Exportar catálogo**, substitua `assets/js/data/catalog.js` e publique.

Para sincronizar de verdade, integre um backend em `assets/js/core/store.js`, com validação de horário e autenticação no servidor.

## Acesso ao painel
O login é apenas uma trava de tela. Troque a senha em Painel > Senha e cole o código gerado em `assets/js/core/config.js`.
Não escreva usuário ou senha neste repositório.

## Fotos
Os "espelhos" da seção Estilos usam fotos do Unsplash em `index.html`. Troque pelas fotos da barbearia.
Os depoimentos ficam em `assets/js/site/effects.js`.

## Configurações
Telefone e horários de funcionamento: `assets/js/core/config.js`.

Desenvolvido por [Bruno Carvalho](https://www.linkedin.com/in/bruno-carvalho-silvaa).
