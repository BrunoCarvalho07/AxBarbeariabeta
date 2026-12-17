/**
 * Login do painel. ATENÇÃO: é uma trava de tela, não segurança real: em site
 * estático o código é público. Proteção de verdade exige autenticação no servidor.
 */
window.AXAuth = (() => {
  const SESSION = 'ax_admin_session_auth', HASH_KEY = 'ax_admin_hash';

  // SHA-256 em JS puro: crypto.subtle não existe em páginas http:// fora de localhost.
  function sha256(text) {
    const primes = [];
    for (let n = 2; primes.length < 64; n++) if (primes.every(p => n % p)) primes.push(n);
    const frac = x => ((x - Math.floor(x)) * 2 ** 32) >>> 0;
    const K = primes.map(p => frac(Math.cbrt(p)));
    const H = primes.slice(0, 8).map(p => frac(Math.sqrt(p)));
    const bytes = [...new TextEncoder().encode(text)], bits = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bits / 2 ** (8 * i)) & 255);
    const rot = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < bytes.length; off += 64) {
      const w = [];
      for (let i = 0; i < 64; i++) {
        w[i] = i < 16
          ? bytes.slice(off + i * 4, off + i * 4 + 4).reduce((a, b) => (a << 8) | b, 0)
          : (w[i - 16] + (rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10))) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        [a, b, c, d, e, f, g, h] = [(t1 + t2) | 0, a, b, c, (d + t1) | 0, e, f, g];
      }
      [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
    }
    return H.map(v => v.toString(16).padStart(8, '0')).join('');
  }

  const currentHash = () => localStorage.getItem(HASH_KEY) || window.AX_CONFIG.adminHash;
  const hashOf = (user, pass) => sha256(`${user}:${pass}`);
  return {
    isLogged: () => sessionStorage.getItem(SESSION) === 'true',
    login(user, pass) {
      const ok = hashOf(user, pass) === currentHash();
      if (ok) sessionStorage.setItem(SESSION, 'true');
      return ok;
    },
    logout: () => sessionStorage.removeItem(SESSION),
    change(user, oldPass, newPass) {
      if (hashOf(user, oldPass) !== currentHash()) throw new Error('Usuário ou senha atual incorretos.');
      const hash = hashOf(user, newPass);
      localStorage.setItem(HASH_KEY, hash);
      return hash;
    }
  };
})();
