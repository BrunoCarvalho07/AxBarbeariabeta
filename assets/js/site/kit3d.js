/** Base 3D compartilhada: renderizador, ambiente de estúdio, materiais e objetos da barbearia. */
window.AXKit = (() => {
  const T = window.THREE;

  function stage(canvas, { fov = 30, light = 0.62 } = {}) {
    if (!T) return null;
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return null; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 1, 0.1, 50);
    const env = new T.Scene();
    env.background = new T.Color(light, light, light); // fundo claro: o metal lê como prata sobre o papel
    [[0, 5, 0, 5, 2, 4], [-5, 1, 2, 1.5, 5, 2.5], [5, 2, -1, 0.7, 5, 3.5], [0, 0, 6, 5, 0.7, 1.4]].forEach(([x, y, z, w, h, i]) => {
      const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide }));
      panel.position.set(x, y, z); panel.lookAt(0, 0, 0); env.add(panel);
    });
    scene.environment = new T.PMREMGenerator(renderer).fromScene(env, 0.04).texture;
    const resize = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    new ResizeObserver(resize).observe(canvas);
    resize();
    return { renderer, scene, camera, resize };
  }

  /** Roda o desenho só enquanto o elemento está visível. */
  function animate(el, draw) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = false, frame = 0;
    const loop = now => { draw(now / 1000, still); if (!still) frame = requestAnimationFrame(loop); };
    const sync = () => { cancelAnimationFrame(frame); if (visible && !document.hidden) frame = requestAnimationFrame(loop); };
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }).observe(el);
    document.addEventListener('visibilitychange', sync);
    return sync;
  }

  const mat = (color, roughness, metalness) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const M = T ? {
    chrome: mat(0xd8d8d8, 0.18, 1), steel: mat(0x555555, 0.35, 0.9), black: mat(0x1d1d1d, 0.3, 0.55),
    white: mat(0xf2f0ea, 0.6, 0), bristle: mat(0xcdbb9a, 0.85, 0),
    glass: new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.35 })
  } : {};
  const mesh = (parent, geo, m, pos = [0, 0, 0], rot) => {
    const o = new T.Mesh(geo, m);
    o.position.set(...pos);
    if (rot) o.rotation.set(...rot);
    parent.add(o);
    return o;
  };
  const cyl = (a, b, h) => new T.CylinderGeometry(a, b, h, 40);
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const lathe = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 48);

  const models = {
    clipper(g) {
      const body = mesh(g, new T.CapsuleGeometry(0.34, 1.05, 10, 32), M.black, [0, -0.15, 0]);
      body.scale.z = 0.7;
      mesh(g, box(0.7, 0.3, 0.3), M.chrome, [0, 0.72, 0]);
      for (let i = -6; i <= 6; i++) mesh(g, box(0.028, 0.2, 0.1), M.chrome, [i * 0.053, 0.94, 0.06]);
      mesh(g, box(0.12, 0.42, 0.08), M.chrome, [0, -0.05, 0.25]);
      [-0.55, -0.68].forEach(y => mesh(g, new T.TorusGeometry(0.335, 0.018, 8, 40), M.chrome, [0, y, 0], [Math.PI / 2, 0, 0]).scale.set(1, 0.7, 1));
    },
    razor(g) {
      const s = new T.Shape();
      s.moveTo(0, 0); s.lineTo(1.15, 0); s.quadraticCurveTo(1.3, 0.18, 1.12, 0.34); s.lineTo(0.05, 0.3); s.closePath();
      mesh(g, new T.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.012, bevelThickness: 0.012 }), M.chrome, [-0.05, 0.05, 0]);
      mesh(g, new T.CapsuleGeometry(0.11, 1.15, 8, 20), M.black, [-0.6, -0.34, 0], [0, 0, 2.13]).scale.z = 0.55;
      mesh(g, cyl(0.06, 0.06, 0.2), M.chrome, [-0.08, 0.05, 0], [Math.PI / 2, 0, 0]);
    },
    scissors(g) {
      [-1, 1].forEach(side => {
        const half = new T.Group();
        half.name = side < 0 ? 'left' : 'right';
        mesh(half, new T.ConeGeometry(0.085, 1.15, 16), M.chrome, [0, 0.58, 0]).scale.z = 0.35;
        mesh(half, cyl(0.05, 0.065, 0.55), M.chrome, [0, -0.27, 0]);
        mesh(half, new T.TorusGeometry(0.21, 0.05, 14, 36), M.chrome, [side * 0.08, -0.72, 0]);
        g.add(half);
      });
      mesh(g, cyl(0.07, 0.07, 0.14), M.steel, [0, 0, 0], [Math.PI / 2, 0, 0]);
    },
    brow(g) {
      mesh(g, new T.CapsuleGeometry(0.085, 1.3, 8, 20), M.steel, [0, -0.3, 0]).scale.z = 0.6;
      mesh(g, box(0.5, 0.3, 0.03), M.chrome, [0.13, 0.72, 0], [0, 0, -0.12]);
      mesh(g, box(0.56, 0.08, 0.09), M.black, [0.11, 0.54, 0], [0, 0, -0.12]);
    },
    brush(g) {
      mesh(g, lathe([[0, -0.95], [0.34, -0.93], [0.36, -0.75], [0.2, -0.35], [0.19, -0.12], [0.3, 0.1], [0, 0.1]]), M.black);
      mesh(g, cyl(0.31, 0.3, 0.14), M.chrome, [0, 0.14, 0]);
      for (let i = 0; i < 260; i++) {
        const a = i * 2.39996, r = Math.sqrt(i / 260) * 0.27, lean = r * 1.1;
        mesh(g, cyl(0.004, 0.012, 0.68), M.bristle, [Math.cos(a) * (r + lean * 0.3), 0.52 - r * 0.5, Math.sin(a) * (r + lean * 0.3)], [Math.sin(a) * lean, 0, -Math.cos(a) * lean]);
      }
    },
    bottle(g) {
      mesh(g, lathe([[0, -0.8], [0.4, -0.8], [0.43, -0.74], [0.43, 0.3], [0.3, 0.45], [0.14, 0.52], [0.14, 0.66], [0, 0.66]]), M.glass);
      mesh(g, cyl(0.39, 0.39, 0.85), M.black, [0, -0.32, 0]);
      mesh(g, cyl(0.16, 0.16, 0.14), M.chrome, [0, 0.7, 0]);
      mesh(g, cyl(0.05, 0.05, 0.22), M.chrome, [0, 0.86, 0]);
      mesh(g, box(0.36, 0.08, 0.1), M.chrome, [0.12, 0.98, 0]);
    },
    tin(g) {
      mesh(g, cyl(0.75, 0.75, 0.32), M.black);
      mesh(g, cyl(0.77, 0.77, 0.12), M.steel, [0, 0.2, 0]);
      mesh(g, new T.TorusGeometry(0.5, 0.02, 8, 48), M.chrome, [0, 0.27, 0], [Math.PI / 2, 0, 0]);
    },
    clock(g) {
      mesh(g, cyl(0.85, 0.85, 0.18), M.chrome, [0, 0, 0], [Math.PI / 2, 0, 0]);
      mesh(g, cyl(0.74, 0.74, 0.02), M.black, [0, 0, 0.09], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        mesh(g, box(0.035, 0.14, 0.02), M.white, [Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0.11], [0, 0, -a]);
      }
      [['hour', 0.34, 0.05], ['minute', 0.52, 0.03]].forEach(([name, len, w]) => {
        const hand = new T.Group();
        hand.name = name; hand.position.z = 0.13;
        mesh(hand, box(w, len, 0.02), M.white, [0, len / 2 - 0.04, 0]);
        g.add(hand);
      });
    }
  };

  function model(name) {
    const g = new T.Group();
    (models[name] || models.scissors)(g);
    return g;
  }
  return { stage, animate, model };
})();
