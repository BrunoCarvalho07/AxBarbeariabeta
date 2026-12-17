/** Inicialização do painel: login, abas, senha e sincronização. */
document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  const Auth = window.AXAuth;
  let started = false, timer;
  const toast = msg => {
    $('toast').textContent = msg;
    $('toast').classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => $('toast').classList.remove('show'), 3000);
  };

  function show() {
    const logged = Auth.isLogged();
    $('login').hidden = logged;
    $('panel').hidden = !logged;
    if (!logged || started) return;
    started = true;
    window.AXAgenda.init(toast);
    window.AXManage.init(toast);
    window.AXStore.onChange(() => { window.AXAgenda.render(); window.AXManage.render(); });
  }

  $('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const ok = Auth.login($('user').value.trim(), $('pass').value);
    $('loginError').textContent = ok ? '' : 'Usuário ou senha incorretos.';
    $('pass').value = '';
    show();
  });
  $('btnLogout').addEventListener('click', () => { Auth.logout(); show(); });

  document.querySelector('.tabs').addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]');
    if (!tab) return;
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === tab));
    document.querySelectorAll('.tab-panel').forEach(p => { p.hidden = p.id !== `tab-${tab.dataset.tab}`; });
  });

  $('passForm').addEventListener('submit', e => {
    e.preventDefault();
    try {
      if ($('newPass').value.length < 8) throw new Error('Use pelo menos 8 caracteres.');
      const hash = Auth.change($('pUser').value.trim(), $('oldPass').value, $('newPass').value);
      $('hashOut').textContent = `Vale neste navegador. Para valer em todos, cole em assets/js/core/config.js: adminHash: '${hash}'`;
      e.target.reset();
      toast('Senha alterada.');
    } catch (err) { toast(err.message); }
  });
  show();
});
