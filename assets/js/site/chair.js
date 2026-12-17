/** Cadeira de barbeiro procedural (Three.js r160) com spotlight, cone volumétrico e névoa. */
window.AXChair = (() => {
  function init(canvas, hero) {
    const T = window.THREE;
    let renderer;
    try {
      if (!T) throw new Error('Three.js indisponível');
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { hero.classList.add('no-webgl'); return; }

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    scene.fog = new T.FogExp2(0x050505, 0.08);
    const camera = new T.PerspectiveCamera(32, 1, 0.1, 50);

    // Ambiente de estúdio gerado em código, para o metal ter o que refletir.
    const env = new T.Scene();
    env.background = new T.Color(0x0a0a0a);
    [[0, 5, 0, 5, 2, 3], [-5, 1, 2, 1.5, 4, 1.6], [5, 2, -1, 0.6, 5, 2.4], [0, 1, 6, 4, 0.5, 0.8]].forEach(([x, y, z, w, h, i]) => {
      const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide }));
      panel.position.set(x, y, z); panel.lookAt(0, 0, 0); env.add(panel);
    });
    scene.environment = new T.PMREMGenerator(renderer).fromScene(env, 0.04).texture;

    const leather = new T.MeshStandardMaterial({ color: 0x141414, roughness: 0.42, metalness: 0.15, envMapIntensity: 1.3 });
    const chrome = new T.MeshStandardMaterial({ color: 0xc9c9c9, roughness: 0.2, metalness: 1 });
    const steel = new T.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.38, metalness: 0.9 });

    const chair = new T.Group();
    scene.add(chair);
    const add = (geo, mat, [x, y, z], parent = chair, rot) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rot) m.rotation.set(...rot);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const cyl = (r1, r2, h) => new T.CylinderGeometry(r1, r2, h, 48);
    const tube = (points, r) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', 0.15), 48, r, 14);
    const pad = (w, h, d, r = 0.07) => {
      const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
      s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI);
      s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
      const bevel = Math.min(r, d / 2) * 0.8;
      const g = new T.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelOffset: -bevel * 0.6, bevelSegments: 5, curveSegments: 10 });
      g.center();
      return g;
    };

    // Costuras prateadas (vivo) contornando os gomos
    const piping = new T.LineBasicMaterial({ color: 0xbdbdbd, transparent: true, opacity: 0.55 });
    const outline = (mesh, angle = 25) => mesh.add(new T.LineSegments(new T.EdgesGeometry(mesh.geometry, angle), piping));

    // Base hidráulica
    add(cyl(0.72, 0.8, 0.08), chrome, [0, 0.04, 0]);
    add(cyl(0.6, 0.7, 0.07), steel, [0, 0.11, 0]);
    add(cyl(0.3, 0.5, 0.12), chrome, [0, 0.2, 0]);
    add(cyl(0.19, 0.22, 0.34), steel, [0, 0.42, 0]);
    add(cyl(0.13, 0.13, 0.34), chrome, [0, 0.7, 0]);
    [0.27, 0.58].forEach(y => add(new T.TorusGeometry(0.22, 0.022, 12, 48), chrome, [0, y, 0], chair, [Math.PI / 2, 0, 0]));
    add(tube([[0.18, 0.5, 0], [0.55, 0.42, 0.05], [0.78, 0.28, 0.15]], 0.028), chrome, [0, 0, 0]);
    add(new T.SphereGeometry(0.06, 20, 16), leather, [0.78, 0.28, 0.15]);

    // Assento com gomos verticais
    add(pad(1.16, 1.02, 0.14), steel, [0, 0.92, 0.02], chair, [Math.PI / 2, 0, 0]);
    outline(add(pad(1.1, 0.96, 0.18), leather, [0, 1.06, 0.03], chair, [Math.PI / 2, 0, 0]), 50);
    for (let i = -2; i <= 2; i++) add(new T.CapsuleGeometry(0.095, 0.68, 8, 20), leather, [i * 0.195, 1.13, 0.05], chair, [Math.PI / 2, 0, 0]);

    // Encosto e apoio de cabeça
    const back = new T.Group();
    back.position.set(0, 1.12, -0.46);
    back.rotation.x = -0.2;
    chair.add(back);
    outline(add(pad(1.04, 1.24, 0.17, 0.2), leather, [0, 0.68, -0.05], back), 50);
    for (let i = -2; i <= 2; i++) add(new T.CapsuleGeometry(0.09, 0.82 - Math.abs(i) * 0.04, 8, 20), leather, [i * 0.182, 0.68, 0.04], back);
    add(tube([[-0.52, 0.12, -0.06], [-0.54, 1.15, -0.08], [-0.36, 1.32, -0.08], [0.36, 1.32, -0.08], [0.54, 1.15, -0.08], [0.52, 0.12, -0.06]], 0.022), chrome, [0, 0, 0], back);
    [-0.14, 0.14].forEach(x => add(cyl(0.025, 0.025, 0.34), chrome, [x, 1.43, -0.05], back));
    outline(add(pad(0.54, 0.27, 0.19, 0.12), leather, [0, 1.66, -0.01], back), 50);

    // Braços laterais
    [-1, 1].forEach(side => {
      add(tube([[side * 0.55, 0.96, -0.36], [side * 0.7, 1.08, -0.3], [side * 0.72, 1.4, -0.24], [side * 0.72, 1.42, 0.34], [side * 0.7, 1.28, 0.5], [side * 0.56, 0.98, 0.42]], 0.038), chrome, [0, 0, 0]);
      add(new T.CapsuleGeometry(0.085, 0.6, 8, 20), leather, [side * 0.72, 1.49, 0.04], chair, [Math.PI / 2, 0, 0]);
      add(tube([[side * 0.3, 0.92, 0.46], [side * 0.3, 0.66, 0.74], [side * 0.3, 0.34, 0.98], [side * 0.3, 0.3, 1.12]], 0.032), chrome, [0, 0, 0]);
    });

    // Apoio de panturrilha e pedal
    add(pad(0.72, 0.3, 0.13), leather, [0, 0.76, 0.68], chair, [-0.7, 0, 0]);
    add(pad(0.82, 0.34, 0.06, 0.05), steel, [0, 0.29, 1.12], chair, [-Math.PI / 2 + 0.18, 0, 0]);
    for (let i = -3; i <= 3; i++) add(new T.BoxGeometry(0.045, 0.018, 0.25), chrome, [i * 0.1, 0.33, 1.12], chair, [0.18, 0, 0]);

    // Piso: só uma poça de luz, sem borda visível
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d'), grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,.55)'); grad.addColorStop(0.45, 'rgba(255,255,255,.16)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    const pool = new T.Mesh(new T.PlaneGeometry(5, 5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2;
    scene.add(pool);
    const shadow = new T.Mesh(new T.PlaneGeometry(6, 6), new T.ShadowMaterial({ opacity: 0.6 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; shadow.receiveShadow = true;
    scene.add(shadow);

    // Luzes
    const spot = new T.SpotLight(0xfff4e6, 0, 14, 0.42, 0.75, 1.6);
    spot.position.set(0, 5.6, 0.5);
    spot.target.position.set(0, 0.8, 0);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0005;
    const rim = new T.DirectionalLight(0xdfe6ff, 0); rim.position.set(-3, 2.5, -2.5);
    const fill = new T.DirectionalLight(0xffffff, 0); fill.position.set(2.5, 1.5, 4);
    scene.add(spot, spot.target, rim, fill, new T.HemisphereLight(0x555555, 0x050505, 0.5));

    // Cone de luz volumétrica
    const cone = new T.Mesh(new T.CylinderGeometry(0.12, 1.55, 5.4, 64, 1, true), new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      uniforms: { power: { value: 0 } },
      vertexShader: 'varying vec3 n; varying vec3 v; varying float h; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); v = -mv.xyz; h = uv.y; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform float power; varying vec3 n; varying vec3 v; varying float h; void main(){ float edge = pow(abs(dot(normalize(n), normalize(v))), 2.2); float a = edge * smoothstep(0., .45, h) * (.25 + .75*h) * .2 * power; gl_FragColor = vec4(vec3(1., .95, .88), a); }'
    }));
    cone.position.y = 2.9;
    scene.add(cone);

    let width = 0, height = 0, visible = true, frame = 0, start = 0;
    const pointer = { x: 0, y: 0 };

    function resize() {
      width = hero.clientWidth; height = hero.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const narrow = width < 900;
      // Afasta a câmera em telas estreitas e desloca a cadeira para não cobrir o texto.
      const distance = narrow ? 8.4 / Math.min(1, camera.aspect / 0.62) : 7.6;
      camera.position.set(0, 2.25, distance);
      camera.lookAt(0, 1.35, 0);
      camera.setViewOffset(width, height, narrow ? 0 : -width * 0.05, narrow ? height * 0.12 : -height * 0.02, width, height);
    }

    function draw(now = 0) {
      if (!start) start = now;
      const t = still ? 1 : Math.min(1, (now - start) / 1800);
      const power = t * t * (3 - 2 * t);
      spot.intensity = 170 * power; rim.intensity = 5 * power; fill.intensity = 1.1 * power;
      cone.material.uniforms.power.value = power;
      const scroll = still ? 0 : Math.min(1.4, scrollY / Math.max(1, height));
      const yaw = -0.6 + pointer.x * 0.35 + scroll * 2.4;
      const ease = still ? 1 : 0.06;
      chair.rotation.y += (yaw - chair.rotation.y) * ease;
      chair.rotation.x += (pointer.y * 0.05 - chair.rotation.x) * ease;
      renderer.render(scene, camera);
    }

    function loop(now) {
      draw(now);
      frame = requestAnimationFrame(loop);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (still) draw();
      else if (visible && !document.hidden) frame = requestAnimationFrame(loop);
    }

    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      pointer.x = e.clientX / innerWidth * 2 - 1;
      pointer.y = e.clientY / innerHeight * 2 - 1;
    }, { passive: true });
    new ResizeObserver(() => { resize(); if (still) draw(); }).observe(hero);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }).observe(hero);
    document.addEventListener('visibilitychange', sync);
    resize();
    chair.rotation.y = -0.6;
    sync();
  }
  return { init };
})();
