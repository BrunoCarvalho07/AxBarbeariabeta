/** Ferramenta flutuante do cardápio e objetos em órbita do manifesto. */
window.AXScenes = (() => {
  const K = window.AXKit, T = window.THREE;
  const LABELS = { clipper: 'Máquina', razor: 'Navalha', scissors: 'Tesoura', brow: 'Acabamento', brush: 'Pincel' };
  const pointer = { x: 0, y: 0 };
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  let tool = null;

  function initTool(canvas) {
    const s = K?.stage(canvas);
    if (!s) return;
    s.camera.position.set(0, 0, 5.4);
    s.scene.add(new T.DirectionalLight(0xffffff, 1.4));
    const holder = new T.Group();
    s.scene.add(holder);
    const cache = {};
    let current, since = 0, now = 0;
    tool = name => {
      if (current?.userData.name === name) return;
      if (current) holder.remove(current);
      current = cache[name] ||= Object.assign(K.model(name), {});
      current.userData.name = name;
      holder.add(current);
      since = now;
    };
    K.animate(canvas, (t, still) => {
      now = t;
      if (current) {
        const k = still ? 1 : Math.min(1, (t - since) / 0.55), ease = 1 - (1 - k) ** 3;
        holder.scale.setScalar(0.6 + 0.4 * ease);
        holder.rotation.y = (1 - ease) * -3 + Math.sin(t * 0.9) * 0.35 + pointer.x * 1.2;
        holder.rotation.z = -0.45 + pointer.y * 0.4;
        holder.position.y = Math.sin(t * 1.6) * 0.06;
        const snip = Math.abs(Math.sin(t * 4)) * 0.28 + 0.04;
        const left = current.getObjectByName('left'), right = current.getObjectByName('right');
        if (left) { left.rotation.z = snip; right.rotation.z = -snip; }
        if (current.userData.name === 'clipper') holder.position.x = Math.sin(t * 90) * 0.008;
        else holder.position.x = 0;
      }
      s.renderer.render(s.scene, s.camera);
    });
    return true;
  }
  const showTool = (name, label) => {
    tool?.(name);
    if (label) label.textContent = LABELS[name] || '';
  };

  function initOrbit(canvas) {
    const s = K?.stage(canvas);
    if (!s) return;
    s.camera.position.set(0, 0, 12);
    s.scene.add(new T.DirectionalLight(0xffffff, 1.2));
    const items = ['clock', 'bottle', 'tin'].map((name, i) => {
      const object = K.model(name);
      s.scene.add(object);
      return { name, object, phase: i * Math.PI * 2 / 3 };
    });
    K.animate(canvas, t => {
      const halfH = Math.tan(T.MathUtils.degToRad(15)) * 12, halfW = halfH * s.camera.aspect;
      const rect = canvas.getBoundingClientRect();
      const progress = 1 - rect.bottom / (innerHeight + rect.height);
      items.forEach(({ name, object, phase }) => {
        const a = phase + progress * 5 + t * 0.12;
        object.position.set(Math.cos(a) * halfW * 0.78, Math.sin(a) * halfH * 0.76, Math.sin(a + 1) * 0.6);
        object.scale.setScalar(Math.min(0.85, 0.3 + s.camera.aspect * 0.34));
        object.rotation.set(name === 'tin' ? 0.55 : pointer.y * 0.3, name === 'clock' ? Math.sin(t) * 0.3 + pointer.x : t * 0.4, name === 'bottle' ? Math.sin(t * 0.7) * 0.15 : 0);
        const minute = object.getObjectByName('minute');
        if (minute) { minute.rotation.z = -t * 1.4; object.getObjectByName('hour').rotation.z = -t * 0.12 - 1; }
      });
      s.renderer.render(s.scene, s.camera);
    });
  }
  return { initTool, showTool, initOrbit };
})();
