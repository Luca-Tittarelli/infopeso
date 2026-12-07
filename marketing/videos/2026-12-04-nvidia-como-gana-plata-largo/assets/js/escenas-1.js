// escenas-1.js — Gancho, índice e historia (tiempos de voz de locucion.json)

// ── A · Gancho: el chip gira, el joystick cae y se transforma en el chip ─────────────────────────
{
  const S = mkSet(16, 42, 12, { color: C.s1, step: 0 }, { box: [26, 12, 26] });
  const sock = box(5.6, 0.08, 5.6, std(C.s2, { roughness: 0.9 }));
  sock.position.y = 0.04;
  sock.receiveShadow = true;
  S.scene.add(sock);
  const tr = mkTraces(S.scene, 11);
  const chip = mkChip();
  S.scene.add(chip);
  const joy = mkJoy();
  S.scene.add(joy);
  const keys = [
    K(0, [0, 1.4, 0], 0.05, 10.5, 7.2, 1250), K(3.9, [0, 1.3, 0], 0.35, 8.4, 5.6, 1250),
    K(4.5, [0, 1.4, 0], 0.55, 6.2, 4.4, 1250), K(6.6, [0, 1.4, 0], 0.75, 6.0, 4.0, 1250),
    K(7.1, [0, 1.2, 0], 0.2, 9.5, 3.4, 1250), K(8.4, [0, 1.3, 0], -0.05, 8.8, 3.6, 1250),
    K(9.6, [0, 1.4, 0], -0.3, 8.2, 5.0, 1250), K(10.3, [0, 1.4, 0], -0.4, 8.0, 5.4, 1250),
  ];
  S.draw = (v, c0) => {
    tr.U.uTime.value = v;
    S.P.uTime.value = v;
    const away = prog(v, 6.5, 6.85), back = out3(prog(v, 8.65, 9.6));
    const sc = v < 8.65 ? 1 - in2(away) : back;
    chip.visible = sc > 0.002;
    chip.scale.setScalar(Math.max(0.002, sc));
    chip.position.set(0, 1.7 + 0.12 * Math.sin(v * 1.6), 0);
    chip.rotation.set(0.32 + 0.05 * Math.sin(v * 1.1), 0.55 + v * 0.42 + (v > 8.65 ? (1 - back) * 5 : 0), 0.08 * Math.sin(v * 0.8));
    tr.U.uGlow.value = v < 6.5 ? 1 : v < 8.9 ? 0.12 : prog(v, 8.9, 9.5);
    // Joystick: cae (acelera y se clava), gira, se achica y deja lugar al chip
    const fall = prog(v, 6.9, 7.45), gone = prog(v, 8.5, 9.25);
    joy.visible = v >= 6.9 && gone < 1;
    joy.scale.setScalar(Math.max(0.002, 1.3 * (1 - in2(gone))));
    joy.position.set(0, 9 * (1 - in2(fall)) + 1.4 * out3(gone), 0);
    joy.rotation.set(0.08 * Math.sin(v * 2), -0.6 + 0.4 * (1 - fall) + 7 * in2(gone), 0);
    return camPath(S, v, keys, c0);
  };
  SETS.A = S;
}

// ── IDX · «En este video»: cuatro tarjetas 3D con las preguntas ───────────────────────────────
{
  const S = mkSet(22, 50, 14);
  const titles = ["¿De dónde sale la plata?", "¿Quién la paga?", "¿Por qué es tan difícil competirle?", "¿Qué la puede frenar?"];
  const T0 = [11.7, 13.35, 14.75, 16.4];
  const cards = titles.map((t, i) => {
    const c = mkTarjeta("CAPÍTULO " + (i + 3), t);
    S.scene.add(c);
    return c;
  });
  const keys = [
    K(10.3, [-5.85, 2.3, 0], -0.25, 13, 4.2, 960), K(11.6, [-5.85, 2.3, 0], -0.15, 9.5, 2.6, 960),
    K(13.3, [-4.0, 2.3, 0], -0.05, 10, 2.4, 960), K(14.7, [-1.2, 2.3, 0], 0.05, 10.5, 2.4, 960),
    K(16.3, [1.5, 2.3, 0], 0.12, 11, 2.6, 960), K(17.0, [0, 2.3, 0], 0.05, 15.5, 3.2, 960), K(18.02, [0, 2.3, 0], -0.03, 16, 3.4, 960),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    cards.forEach((cd, i) => {
      const k = out5(prog(v, T0[i] - 0.15, T0[i] + 0.6));
      cd.visible = k > 0;
      const focus = win(v, T0[i] - 0.1, i < 3 ? T0[i + 1] + 0.1 : 18.1, 0.4, 0.4);
      cd.position.set((i - 1.5) * 3.9, 2.35 + 6 * (1 - k) + 0.08 * Math.sin(v * 1.3 + i) + 0.25 * focus, 0.7 * focus);
      cd.rotation.set(-0.04, (1 - k) * Math.PI * 1.5 + 0.1 * Math.sin(v * 0.7 + i), 0);
    });
    return camPath(S, v, keys, c0);
  };
  SETS.IDX = S;
}

// ── H · Historia: línea de tiempo 3D (1993 → 1999 → 2006 → 2012) ───────────────────────────────
{
  const S = mkSet(30, 95, 34, { color: C.ground, step: 1.2 }, { box: [80, 14, 30], center: [24, 0, 0], n: 420 });
  const key = S.scene.userData.key;
  key.position.set(16, 16, 10);
  key.target.position.set(24, 0, 0);
  const X = { y93: 0, games: 7, y99: 16, y06: 32, y12: 48 };
  const yearX = (y) => (y <= 1999 ? lerp(0, 16, (y - 1993) / 6) : y <= 2006 ? lerp(16, 32, (y - 1999) / 7) : lerp(32, 48, (y - 2006) / 6));
  // Riel con marcas por año
  const rail = box(66, 0.06, 0.14, std(C.subtle, { roughness: 0.5 }));
  rail.position.set(24, 0.03, 3.4);
  S.scene.add(rail);
  const ticks = [];
  for (let y = 1993; y <= 2012; y++) {
    const big = [1993, 1999, 2006, 2012].includes(y);
    const m = std(big ? C.ink : C.subtle, { roughness: 0.5 });
    const t = box(big ? 0.18 : 0.1, big ? 0.7 : 0.3, big ? 0.18 : 0.1, m);
    t.position.set(yearX(y), big ? 0.35 : 0.15, 3.4);
    t.castShadow = true;
    S.scene.add(t);
    ticks.push({ y, m, t });
    if (big) {
      const lp = labelPlane(3.4, 1.3, [{ t: String(y), f: "d", s: 0.85, c: "--ink-muted" }]);
      lp.rotation.x = -Math.PI / 2;
      lp.position.set(yearX(y), 0.02, 4.9);
      S.scene.add(lp);
    }
  }
  // 1993 · tres fundadores (columnas abstractas, sin caras)
  const founders = [-2.2, 0, 2.2].map((x) => {
    const g = new THREE.Group();
    const b = box(1.0, 2.4, 1.0, std(C.s2, { roughness: 0.6 }));
    b.position.y = 1.2;
    const cap = box(1.0, 0.14, 1.0, MAT.ink);
    cap.position.y = 2.47;
    g.add(b, cap);
    shadowed(g);
    g.position.set(x, 0, 0);
    S.scene.add(g);
    return g;
  });
  const fT = [23.5, 24.6, 25.9];
  ["Jensen Huang", "Chris Malachowsky", "Curtis Priem"].forEach((n, i) => mkPin(S, fT[i] + 0.1, 27.0, n, "", V(founders[i].position.x, 3.2, 0)));
  // Juegos en 3D: joystick y un poliedro que pasa de alambre a sólido
  const joy = mkJoy();
  joy.position.set(X.games - 1.8, 0, 0.4);
  S.scene.add(joy);
  const icoG = new THREE.IcosahedronGeometry(1.35, 1);
  const icoSolidM = std(C.muted, { roughness: 0.45, transparent: true, opacity: 0 });
  const ico = new THREE.Mesh(icoG, icoSolidM);
  ico.castShadow = true;
  const icoWire = new THREE.LineSegments(new THREE.EdgesGeometry(icoG), new THREE.LineBasicMaterial({ color: C.ink, transparent: true }));
  const icoGrp = new THREE.Group();
  icoGrp.add(ico, icoWire);
  icoGrp.position.set(X.games + 1.6, 2.2, 0);
  S.scene.add(icoGrp);
  // 1999 · placa de video
  const ped99 = box(6.8, 0.5, 3.2, std(C.s1, { roughness: 0.8 }));
  ped99.position.set(X.y99, 0.25, 0);
  ped99.receiveShadow = ped99.castShadow = true;
  S.scene.add(ped99);
  const gpu = mkGPU();
  S.scene.add(gpu);
  mkPin(S, 34.6, 38.96, "GeForce 256", "hot", V(X.y99, 2.0, 0));
  // 2006 · bloque de código CUDA y chip
  const code = mkCode(9, "CUDA");
  code.position.set(X.y06 - 1.2, 0, 0);
  S.scene.add(code);
  const chip06 = mkChip();
  chip06.scale.setScalar(0.42);
  chip06.position.set(X.y06 + 3.6, 0.2, 0.6);
  S.scene.add(chip06);
  const streamM = std(C.ink, { roughness: 0.5 });
  const stream = [];
  for (let i = 0; i < 18; i++) {
    const b = box(0.36, 0.08, 0.08, i % 4 === 0 ? MAT.hot : streamM);
    S.scene.add(b);
    stream.push(b);
  }
  // 2012 · red neuronal (AlexNet) y dos placas
  const layers = [4, 6, 7, 6, 3];
  const nodes = [];
  const edgeP = [], edgeX = [];
  const nodeGeo = new THREE.IcosahedronGeometry(0.24, 0);
  layers.forEach((n, l) => {
    for (let j = 0; j < n; j++) {
      const m = std(C.s2, { roughness: 0.5, emissive: C.signal, emissiveIntensity: 0 });
      const nd = new THREE.Mesh(nodeGeo, m);
      nd.position.set(X.y12 + (l - 2) * 1.5, 3.0 + (j - (n - 1) / 2) * 0.72, 0);
      nd.castShadow = true;
      S.scene.add(nd);
      nodes.push({ nd, m, l });
    }
  });
  for (let l = 0; l < layers.length - 1; l++) {
    const A = nodes.filter((o) => o.l === l), B = nodes.filter((o) => o.l === l + 1);
    A.forEach((a) => B.forEach((b) => {
      edgeP.push(a.nd.position.x, a.nd.position.y, 0, b.nd.position.x, b.nd.position.y, 0);
      edgeX.push(a.nd.position.x, b.nd.position.x);
    }));
  }
  const eg = new THREE.BufferGeometry();
  eg.setAttribute("position", new THREE.Float32BufferAttribute(edgeP, 3));
  eg.setAttribute("aX", new THREE.Float32BufferAttribute(edgeX, 1));
  const EU = { uFront: { value: -99 }, uOn: { value: 0 }, uBase: { value: C.line.clone().lerp(C.subtle, 0.4) }, uHot: { value: C.signal } };
  const edges = new THREE.LineSegments(eg, new THREE.ShaderMaterial({
    uniforms: EU, transparent: true,
    vertexShader: `attribute float aX; varying float vX; void main(){ vX = aX; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uFront, uOn; uniform vec3 uBase, uHot; varying float vX;
      void main(){ float p = exp(-pow((vX - uFront) * 1.4, 2.0)); gl_FragColor = vec4(mix(uBase, uHot, p * 0.9), uOn * (0.55 + 0.45 * p));
      #include <colorspace_fragment>
      }`,
  }));
  S.scene.add(edges);
  const gpus12 = [X.y12 - 1.9, X.y12 + 1.9].map((x) => {
    const g = mkGPU();
    g.scale.setScalar(0.5);
    g.position.set(x, 0, 2.2);
    S.scene.add(g);
    return g;
  });
  mkPin(S, 71.4, 73.6, "Dos placas Nvidia GTX 580", "hot", V(X.y12, 1.3, 2.2));
  mkPin(S, 65.6, 71.2, "AlexNet", "", V(X.y12, 5.6, 0));

  const keys = [
    K(18.02, [0, 1.2, 0], -0.65, 9, 3.6), K(21.7, [0, 1.3, 0], -0.35, 8.6, 3.4),
    K(23.2, [0, 1.6, 0], -0.2, 9.5, 3.2), K(26.9, [0, 1.6, 0], 0.25, 9.8, 3.6),
    K(28.0, [X.games, 1.6, 0], 0.15, 9, 2.6), K(32.8, [X.games, 1.7, 0], -0.25, 8.6, 3.0),
    K(34.0, [X.y99, 0.9, 0], 0.3, 8.6, 6.2), K(39.1, [X.y99, 0.9, 0], -0.1, 8.2, 5.4),
    K(54.42, [X.y06 + 0.2, 2.0, 0], -0.4, 10, 2.6), K(57.0, [X.y06 + 0.3, 2.0, 0], -0.15, 9.6, 2.4),
    K(57.9, [X.y06 + 1.2, 1.8, 0], 0.05, 13.5, 3.2), K(62.3, [X.y06 + 1.4, 1.8, 0], 0.3, 13, 3.6),
    K(64.6, [X.y12, 2.4, 0], -0.25, 11.5, 2.8), K(70.9, [X.y12, 2.6, 0], 0.2, 11, 2.4),
    K(71.6, [X.y12, 1.9, 1.0], 0.1, 10.5, 3.6), K(73.6, [X.y12, 1.9, 1.0], -0.05, 10.5, 3.8),
    K(75.6, [26, 1.0, 0], -0.12, 30, 13, 1140), K(79.9, [26, 1.0, 0], 0.06, 31, 14, 1140),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    // fundadores
    founders.forEach((g, i) => {
      const k = out5(prog(v, fT[i] - 0.2, fT[i] + 0.4));
      g.scale.set(1, Math.max(0.001, k), 1);
      g.visible = k > 0;
    });
    // juegos 3D
    joy.rotation.y = -0.4 + 0.3 * Math.sin(v * 0.8);
    icoGrp.rotation.set(0.3 + v * 0.3, v * 0.5, 0);
    icoGrp.position.y = 2.2 + 0.15 * Math.sin(v * 1.4);
    const solid = io3(prog(v, 28.6, 31.2));
    icoSolidM.opacity = solid;
    icoSolidM.transparent = solid < 1;
    icoWire.material.opacity = 1 - 0.6 * solid;
    // 1999 · la placa sube
    const g99 = out5(prog(v, 33.1, 34.0));
    gpu.position.set(X.y99, lerp(-2.5, 0.5, g99) + 0.06 * Math.sin(v * 1.5), 0);
    gpu.rotation.set(0.1 * Math.sin(v * 0.6), 0.2 * Math.sin(v * 0.4), 0);
    gpu.userData.fans.forEach((f, i) => (f.rotation.y = v * (9 + i)));
    // 2006 · CUDA: el bloque sube y se escribe
    const g06 = out5(prog(v, 54.6, 55.4));
    code.position.y = lerp(-4.2, 0, g06);
    code.rotation.y = 0.18 * Math.sin(v * 0.5);
    code.userData.bars.forEach((b, i) => (b.scale.x = Math.max(0.001, out3(prog(v, 55.2 + i * 0.2, 55.55 + i * 0.2)))));
    const gc = out5(prog(v, 57.25, 57.9));
    chip06.visible = gc > 0;
    chip06.scale.setScalar(Math.max(0.001, 0.42 * gc));
    chip06.rotation.y = 0.5 + v * 0.4;
    const from = V(X.y06 - 1.2, 2.2, 0.4), to = V(X.y06 + 3.6, 0.6, 0.6);
    stream.forEach((b, i) => {
      const on = v > 57.6 && v < 64.6;
      const f = (((v - 57.6) * 0.55 + i / stream.length) % 1 + 1) % 1;
      b.visible = on;
      b.position.copy(from).lerp(to, f);
      b.position.y += Math.sin(Math.PI * f) * 2.2;
      b.rotation.set(0, 0, -0.6 + f * 1.2);
    });
    // 2006 → 2011: se encienden las marcas de los años al pasar
    ticks.forEach(({ y, m }) => {
      if (y > 2006 && y < 2012) m.color.copy(C.subtle).lerp(C.signal, out3(prog(v, 62.6 + (y - 2007) * 0.32, 62.9 + (y - 2007) * 0.32)));
    });
    // 2012 · la red se enciende en ondas
    nodes.forEach(({ nd, m, l }) => {
      const k = out5(prog(v, 64.9 + l * 0.18, 65.4 + l * 0.18));
      nd.visible = k > 0;
      nd.scale.setScalar(Math.max(0.001, k));
    });
    EU.uOn.value = prog(v, 65.6, 66.4);
    const front = v > 66 ? X.y12 - 3.6 + ((((v - 66) * 3.0) % 8.4) + 8.4) % 8.4 : -99;
    EU.uFront.value = front;
    nodes.forEach(({ nd, m }) => {
      const p = Math.exp(-Math.pow((nd.position.x - front) * 1.3, 2));
      m.color.copy(C.s2).lerp(C.signal, p);
      m.emissiveIntensity = 0.5 * p;
    });
    gpus12.forEach((g, i) => {
      const k = out5(prog(v, 71.2 + i * 0.3, 71.9 + i * 0.3));
      g.visible = k > 0;
      g.position.y = lerp(-1.5, 0, k);
      g.userData.fans.forEach((f) => (f.rotation.y = v * 10));
    });
    return camPath(S, v, keys, c0);
  };
  SETS.H = S;
}

// ── K · La GPU se abre en miles de núcleos (vs. un procesador que hace una cuenta por vez) ──────
{
  const S = mkSet(24, 60, 16, { color: C.ground, step: 1.2 }, { box: [40, 14, 30] });
  const gpu = mkGPU();
  gpu.scale.setScalar(1.4);
  S.scene.add(gpu);
  const NX = 64, NZ = 36, NC = NX * NZ;
  const coreM = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.1, flatShading: true });
  const cores = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), coreM, NC);
  cores.castShadow = true;
  cores.receiveShadow = true;
  const colC = new THREE.Color();
  for (let i = 0; i < NC; i++) cores.setColorAt(i, C.s2);
  S.scene.add(cores);
  const dummy = new THREE.Object3D();
  // Procesador: un bloque con 16 celdas; se enciende una sola por vez
  const cpu = new THREE.Group();
  const cpuB = box(2.4, 0.5, 2.4, std(C.s2));
  cpuB.position.y = 0.25;
  cpu.add(cpuB);
  const cells = [];
  for (let i = 0; i < 16; i++) {
    const m = std(C.subtle, { roughness: 0.5 });
    const c = box(0.42, 0.14, 0.42, m);
    c.position.set(-0.78 + (i % 4) * 0.52, 0.57, -0.78 + Math.floor(i / 4) * 0.52);
    cpu.add(c);
    cells.push(m);
  }
  shadowed(cpu);
  cpu.position.set(-11.5, 0, 0);
  S.scene.add(cpu);
  mkPin(S, 42.1, 44.1, "Procesador · una cuenta por vez", "dim", V(-11.5, 3.2, 0));
  mkPin(S, 41.9, 44.4, "GPU · miles al mismo tiempo", "hot", V(0, 1.8, 0));
  mkPin(S, 45.6, 49.3, "Cada punto de la pantalla = una cuenta", "", V(0, 1.4, -4.2));
  mkPin(S, 50.6, 54.4, "Cuentas en paralelo", "hot", V(0, 2.2, 0));
  const inTri = (c, r) => r >= 4 && r <= 31 && Math.abs(c - 31.5) <= ((r - 4) / 27) * 17;
  const keys = [
    K(39.1, [0, 0.4, 0], 0.25, 8.5, 5.5), K(40.4, [0, 0.6, 0], 0.08, 10, 7.5), K(41.5, [0, 0.6, 0], 0, 12, 8.5),
    K(42.2, [-4.2, 0.6, 0], -0.05, 15.5, 8.5, 1140), K(44.0, [-3.8, 0.6, 0], 0.05, 16, 9, 1140),
    K(44.9, [0, 0.6, 0.6], 0, 7.5, 14.5, 1180), K(49.3, [0, 0.6, 0.6], 0.06, 7.6, 14.5, 1180),
    K(50.4, [0, 0.8, 0], 0.65, 12, 5.4), K(54.42, [0, 0.8, 0], 1.0, 12.5, 6.2),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    const lid = gpu.userData.lid;
    const lo = out3(prog(v, 39.4, 40.3));
    lid.visible = lo < 1;
    lid.position.set(0, 0.12 + 4 * lo, -2.5 * lo);
    lid.rotation.x = -0.9 * lo;
    gpu.userData.fans.forEach((f) => (f.rotation.y = v * 10));
    const ex = io3(prog(v, 40.2, 41.6));
    gpu.visible = ex < 0.55;
    const sp = lerp(0.085, 0.24, ex), sz = lerp(0.065, 0.19, ex);
    const cpuK = out5(prog(v, 41.6, 42.2)) * (1 - in2(prog(v, 44.2, 44.8)));
    cpu.visible = cpuK > 0.01;
    cpu.position.y = lerp(-1.2, 0, cpuK);
    const sync = Math.pow(0.5 + 0.5 * Math.cos((v - 41.6) * ((Math.PI * 2) / 0.5)), 4) * prog(v, 41.6, 42.0) * (1 - prog(v, 44.1, 44.4));
    const one = Math.floor((v - 41.6) * 8) % 16;
    cells.forEach((m, i) => m.color.copy(v > 41.6 && v < 44.2 && i === one ? C.signal : C.subtle));
    const wave = prog(v, 49.4, 50.3);
    const triOn = v >= 44.3 && v < 50.2;
    const triOff = prog(v, 49.6, 50.4);
    for (let r = 0; r < NZ; r++)
      for (let c = 0; c < NX; c++) {
        const i = r * NX + c;
        const x = (c - (NX - 1) / 2) * sp, z = (r - (NZ - 1) / 2) * sp;
        const d = Math.hypot(c - 31.5, (r - 17.5) * 1.2);
        let y = lerp(0.2 * 1.4, 0.75, ex) + sz / 2;
        let lvl = sync;
        if (triOn) {
          const rev = prog(v, 44.4 + (c / NX) * 1.4, 44.6 + (c / NX) * 1.4) * (1 - triOff);
          lvl = inTri(c, r) ? rev : 0.12 * rev;
        }
        if (wave > 0) {
          const h = Math.sin(d * 0.45 - (v - 49.4) * 5.0);
          y += 0.55 * h * wave;
          lvl = Math.max(lvl * (1 - triOff), wave * clamp01(0.5 + 0.5 * h) * 0.85);
        }
        dummy.position.set(x, y, z);
        dummy.scale.set(sz, sz * (1 + 0.6 * lvl), sz);
        dummy.updateMatrix();
        cores.setMatrixAt(i, dummy.matrix);
        colC.copy(C.s2).lerp(C.subtle, 0.35 * ex).lerp(C.signal, clamp01(lvl));
        cores.setColorAt(i, colC);
      }
    cores.instanceMatrix.needsUpdate = true;
    cores.instanceColor.needsUpdate = true;
    return camPath(S, v, keys, c0);
  };
  SETS.K = S;
}
