// escenas-2.js — Los números, de dónde sale la plata y quién paga (tiempos de voz)

// ── CAL · 91 días del trimestre; la ganancia se reparte día por día ────────────────────────────
{
  const S = mkSet(22, 55, 14);
  const tiles = [], golds = [];
  const tileGeo = new THREE.BoxGeometry(0.9, 0.18, 0.9);
  const tileM = [std(C.s2), std(C.s2), std(C.subtle, { roughness: 0.6 }), std(C.s2), std(C.s2), std(C.s2)];
  for (let i = 0; i < 91; i++) {
    const c = Math.floor(i / 7), r = i % 7;
    const t = new THREE.Mesh(tileGeo, tileM);
    t.position.set((c - 6) * 1.0, 0.09, (r - 3) * 1.0);
    t.castShadow = t.receiveShadow = true;
    S.scene.add(t);
    const g = box(0.97, 1.6, 0.97, MAT.gold);
    g.castShadow = g.receiveShadow = true;
    S.scene.add(g);
    tiles.push({ t, c, r, d: Math.hypot(c - 6, r - 3) });
    golds.push(g);
  }
  mkPin(S, 117.0, 120.7, "Ganancia neta · US$ 65.300 M", "hot", V(0, 6.0, 0));
  mkPin(S, 123.6, 126.2, "Un día · más de US$ 700 M", "hot", V(-6, 3.4, 3));
  const keys = [
    K(80.04, [0, 0, 0], -0.5, 13, 11), K(86.0, [0, 0, 0], 0.15, 12.5, 10),
    K(116.2, [0, 2.2, 0], -0.35, 19, 6.5, 1300), K(120.6, [0, 2.4, 0], 0.05, 18.5, 5.6, 1300),
    K(121.6, [0, 1.0, 0], 0.15, 14, 9.5), K(123.4, [-1, 0.8, 0], 0.35, 13, 10),
    K(124.4, [-4.5, 1.6, 2], 0.25, 9.5, 5), K(126, [-4.5, 1.6, 2], 0.1, 9, 4.6),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    const second = v > 110;
    tiles.forEach(({ t, c, r, d }, i) => {
      const t0 = 80.4 + c * 0.13 + r * 0.03;
      const k = second ? 1 : out3(prog(v, t0, t0 + 0.45));
      t.position.y = 0.09 + Math.sin(Math.PI * k) * 0.8 + (second ? 0 : 0.05 * Math.sin(v * 3 - d));
      t.rotation.x = Math.PI * (1 - k) * 0.999;
      t.visible = k > 0;
      // oro: bloque entero → 91 rebanadas que caen, una por día
      const g = golds[i];
      g.visible = second && v > 116.3;
      if (!g.visible) return;
      const enter = out5(prog(v, 116.3, 117.1));
      const gap = out3(prog(v, 120.9, 121.4));
      const dt = 121.4 + c * 0.11 + r * 0.02;
      const drop = in2(prog(v, dt, dt + 0.35));
      const hh = lerp(1.6, 0.4, drop);
      const yTop = 3.6 + 6 * (1 - enter);
      g.scale.set(1 - 0.18 * gap, hh / 1.6, 1 - 0.18 * gap);
      g.position.set((c - 6) * 1.0, lerp(yTop, 0.18 + hh / 2, drop), (r - 3) * 1.0);
      // el día elegido sube al final
      if (c === 0 && r === 6) {
        const lift = out3(prog(v, 123.5, 124.3));
        g.position.y += 1.8 * lift;
        g.rotation.y = lift * (v - 123.5) * 1.2;
      } else g.rotation.y = 0;
    });
    return camPath(S, v, keys, c0);
  };
  SETS.CAL = S;
}

// ── COL · Columnas: 57.000 → 115.800 → 130.000 (pronóstico en contorno) ────────────────────────
{
  const S = mkSet(22, 52, 14, { color: C.ground, step: 1.5 });
  const rr = (w, r) => {
    const s = new THREE.Shape(), h = w / 2;
    s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r); s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h);
    s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h);
    return s;
  };
  const colGeo = new THREE.ExtrudeGeometry(rr(2.6, 0.35), { depth: 1, bevelEnabled: false, curveSegments: 4 });
  colGeo.rotateX(-Math.PI / 2);
  const H_NEW = 7.0, H_OLD = H_NEW * (57006 / 115844), H_FC = H_NEW * (130000 / 115844);
  const colOld = new THREE.Mesh(colGeo, std(C.subtle, { roughness: 0.55 }));
  const colNew = new THREE.Mesh(colGeo, MAT.hot);
  const ghostM = new THREE.MeshStandardMaterial({ color: C.subtle, transparent: true, opacity: 0.22, roughness: 0.6 });
  const ghost = new THREE.Mesh(colGeo, ghostM);
  const ghostE = new THREE.LineSegments(new THREE.EdgesGeometry(colGeo, 30), new THREE.LineBasicMaterial({ color: C.muted, transparent: true }));
  ghost.add(ghostE);
  const fcM = new THREE.MeshStandardMaterial({ color: C.signal, transparent: true, opacity: 0.08, roughness: 0.6, depthWrite: false });
  const fc = new THREE.Mesh(colGeo, fcM);
  const fcE = new THREE.LineSegments(new THREE.EdgesGeometry(colGeo, 30), new THREE.LineDashedMaterial({ color: C.signal, dashSize: 0.25, gapSize: 0.15, transparent: true }));
  fcE.computeLineDistances();
  fc.add(fcE);
  colOld.position.x = ghost.position.x = -4.0;
  fc.position.x = 4.0;
  [colOld, colNew].forEach((m) => { m.castShadow = m.receiveShadow = true; S.scene.add(m); });
  S.scene.add(ghost, fc);
  const plat = box(12.6, 0.12, 4, std(C.s1, { roughness: 0.9 }));
  plat.position.y = 0.06;
  plat.receiveShadow = true;
  S.scene.add(plat);
  colOld.position.y = colNew.position.y = ghost.position.y = fc.position.y = 0.12;
  let gN = 0, gO = 0, gF = 0;
  mkPin(S, 86.5, 100.6, "Ahora · US$ 115.800 M", "hot", () => V(0, 0.12 + H_NEW * gN + 0.5, 0));
  mkPin(S, 91.0, 100.6, "Un año antes · US$ 57.000 M", "dim", () => V(-4, 0.12 + H_OLD * gO + 0.5 + (gO && 0), 0));
  mkPin(S, 97.5, 100.6, "Pronóstico de Nvidia · US$ 130.000 M", "", () => V(4, 0.12 + H_FC * gF + 0.5, 0));
  const keys = [
    K(86.0, [0, 1.6, 0], 0.4, 10.5, 2.4), K(88.6, [0, 4.6, 0], 0.15, 12, 2.0),
    K(90.5, [-1.6, 3.4, 0], -0.25, 15, 3.4), K(93.9, [-1.8, 3.4, 0], -0.4, 15, 3.0),
    K(94.6, [-2.2, 3.4, 0], -0.55, 13.5, 1.0), K(96.8, [-2, 3.6, 0], -0.4, 13.8, 1.2),
    K(97.8, [1.6, 3.8, 0], 0.35, 16.5, 4.0), K(100.6, [1.2, 3.8, 0], 0.15, 17.5, 4.4),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    gN = io3(prog(v, 86.1, 88.6));
    gO = out3(prog(v, 90.6, 91.3));
    gF = out3(prog(v, 97.0, 98.2));
    colNew.scale.y = Math.max(0.001, H_NEW * gN);
    colOld.scale.y = Math.max(0.001, H_OLD * gO);
    colNew.visible = gN > 0;
    colOld.visible = gO > 0;
    const gk = prog(v, 94.3, 94.9);
    ghost.visible = gk > 0;
    ghost.scale.y = H_OLD;
    ghost.position.y = 0.12 + H_OLD + 4 * (1 - out3(gk));
    ghostM.opacity = 0.22 * gk;
    ghostE.material.opacity = gk;
    fc.visible = gF > 0;
    fc.scale.y = Math.max(0.001, H_FC * gF);
    fcE.material.opacity = gF;
    return camPath(S, v, keys, c0);
  };
  SETS.COL = S;
}

// ── BILL · Billete de US$ 100 que se parte 56 | 44 (números y cierre) ──────────────────────────
{
  const S = mkSet(14, 40, 10, { color: C.ground, step: 1.2 }, { box: [24, 12, 24] });
  const B = mkBill();
  S.scene.add(B.bill);
  const splitAt = (v) => (v < 300 ? 104.9 : 381.95);
  mkPin(S, 101.2, 104.9, "US$ 100", "", V(0, 4.3, 0));
  mkPin(S, 105.4, 109.1, "Ganancia neta · US$ 56", "hot", () => B.A.getWorldPosition(new THREE.Vector3()).add(V(0, 1.9, 0)));
  mkPin(S, 105.5, 109.1, "Costos, impuestos y otros · US$ 44", "dim", () => B.B.getWorldPosition(new THREE.Vector3()).add(V(0, -1.4, 0)), 80);
  mkPin(S, 382.3, 386.6, "Ganancia neta · US$ 56", "hot", () => B.A.getWorldPosition(new THREE.Vector3()).add(V(0, 1.9, 0)));
  mkPin(S, 382.4, 386.6, "Costos, impuestos y otros · US$ 44", "dim", () => B.B.getWorldPosition(new THREE.Vector3()).add(V(0, -1.4, 0)), 80);
  const keysA = [K(100.6, [0, 2.3, 0], 0.0, 9.6, 0.5, 1260), K(104.8, [0, 2.3, 0], 0.12, 8.6, 0.3, 1260), K(105.6, [0.4, 2.2, 0], -0.1, 9.4, 1.0, 1260), K(109.1, [0.4, 2.2, 0], -0.3, 9.0, 0.6, 1260)];
  const keysB = [K(381.6, [0, 2.3, 0], 0.2, 9.4, 0.6, 1260), K(382.6, [0.4, 2.2, 0], -0.05, 9.2, 1.0, 1260), K(386.6, [0.4, 2.2, 0], -0.25, 8.8, 0.6, 1260)];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    const st = v < 300 ? 100.6 : 381.6;
    const enter = out3(prog(v, st, st + 0.8));
    B.bill.position.set(0, lerp(0.5, 2.4, enter) + 0.12 * Math.sin(v * 1.7), lerp(-7, 0, enter));
    B.bill.rotation.set(1.18 + 0.05 * Math.sin(v * 1.3), lerp(1.4, 0.12, enter) + 0.05 * Math.sin(v * 0.9), 0.03 * Math.sin(v * 1.1));
    B.split(out3(prog(v, splitAt(v), splitAt(v) + 0.7)));
    return camPath(S, v, v < 300 ? keysA : keysB, c0);
  };
  SETS.BILL = S;
}

// ── BARS · Margen neto: Nvidia 56,4 % contra el promedio de las 500 grandes (14,9 %) ─────────────
{
  const S = mkSet(22, 52, 12, { color: C.ground, step: 1.2 });
  const U = 0.12; // unidades por punto porcentual
  const geo = new THREE.BoxGeometry(2.4, 1, 2.4);
  geo.translate(0, 0.5, 0);
  const nv = new THREE.Mesh(geo, MAT.hot), sp = new THREE.Mesh(geo, std(C.subtle, { roughness: 0.55 }));
  nv.position.set(-1.8, 0.12, 0);
  sp.position.set(1.8, 0.12, 0);
  [nv, sp].forEach((m) => { m.castShadow = m.receiveShadow = true; S.scene.add(m); });
  const plat = box(8, 0.12, 4, std(C.s1, { roughness: 0.9 }));
  plat.position.y = 0.06;
  S.scene.add(plat);
  // pared de fondo con líneas cada 10 puntos
  const lines = [];
  for (let p = 10; p <= 60; p += 10) lines.push(-4, 0.12 + p * U, -2.2, 4, 0.12 + p * U, -2.2);
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
  S.scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: C.line })));
  let gN = 0, gS = 0;
  mkPin(S, 110.2, 116.2, "Nvidia · 56,4 %", "hot", () => V(-1.8, 0.12 + 56.4 * U * gN + 0.4, 0));
  mkPin(S, 112.1, 116.2, "Promedio de las 500 grandes de EE. UU. · 14,9 %", "dim", () => V(1.8, 0.12 + 14.9 * U * gS + 0.4, 0));
  const keys = [K(109.1, [0, 2.0, 0], -0.5, 11, 2.4), K(110.9, [0, 3.4, 0], -0.25, 12, 2.0), K(111.9, [0.2, 2.6, 0], 0.3, 12.5, 3.2), K(116.2, [0.2, 2.6, 0], 0.5, 12, 2.6)];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    gN = io3(prog(v, 109.5, 111.0));
    gS = io3(prog(v, 111.6, 112.6));
    nv.scale.y = Math.max(0.001, 56.4 * U * gN);
    sp.scale.y = Math.max(0.001, 14.9 * U * gS);
    nv.visible = gN > 0;
    sp.visible = gS > 0;
    return camPath(S, v, keys, c0);
  };
  SETS.BARS = S;
}

// ── BLK · Dos negocios: Edge Computing (8.200) contra centros de datos (107.600) ────────────────
{
  const S = mkSet(26, 62, 16, { color: C.ground, step: 1.2 });
  const H_BIG = 9.0, H_SMALL = H_BIG * (8.2 / 107.6);
  const geo = new THREE.BoxGeometry(2.8, 1, 2.8);
  geo.translate(0, 0.5, 0);
  const small = new THREE.Mesh(geo, std(C.subtle, { roughness: 0.55 })), big = new THREE.Mesh(geo, MAT.hot);
  small.position.set(-2.4, 0, 0);
  big.position.set(2.4, 0, 0);
  [small, big].forEach((m) => { m.castShadow = m.receiveShadow = true; S.scene.add(m); });
  const pads = [-2.4, 2.4].map((x) => {
    const p = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.9, 0.04, 2.9)), new THREE.LineBasicMaterial({ color: C.muted, transparent: true }));
    p.position.set(x, 0.03, 0);
    S.scene.add(p);
    return p;
  });
  const props = [mkJoy(), mkCar(), mkMonitor(), mkRobot()];
  const pPos = [[-4.4, 0, 2.2, 0.5], [-2.4, 0, 2.6, 0.75], [-0.6, 0, 2.3, 0.7], [-4.3, 0, -0.6, 0.75]];
  props.forEach((p, i) => S.scene.add(p));
  let gS = 0, gB = 0;
  mkPin(S, 129.4, 135.6, "Edge Computing · US$ 8.200 M", "dim", () => V(-2.4, H_SMALL * gS + 1.9, 0));
  mkPin(S, 131.2, 135.6, "Juegos · PC · autos · robots", "", V(-2.4, 0.2, 3.4), 70);
  mkPin(S, 137.0, 141.4, "Centros de datos · US$ 107.600 M", "hot", () => V(2.4, H_BIG * gB + 0.6, 0));
  const keys = [
    K(125.9, [0, 0.6, 0], -0.2, 12, 4.5), K(128.6, [0, 0.6, 0], 0.0, 11, 4.0),
    K(129.6, [-2.4, 0.6, 0.8], 0.25, 8.5, 2.6), K(135.4, [-2.6, 0.7, 0.8], -0.2, 8.2, 2.2),
    K(136.4, [0.6, 3.0, 0], -0.25, 15, 1.0), K(138.0, [0.8, 4.6, 0], -0.1, 18, 1.6), K(141.4, [0.8, 4.6, 0], 0.15, 18.5, 2.4),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    pads.forEach((p) => (p.material.opacity = win(v, 126.0, 129.5, 0.3, 0.4)));
    gS = out5(prog(v, 128.9, 129.9));
    gB = io3(prog(v, 136.0, 137.6));
    small.scale.y = Math.max(0.001, H_SMALL * gS);
    big.scale.y = Math.max(0.001, H_BIG * gB);
    small.visible = gS > 0;
    big.visible = gB > 0;
    props.forEach((p, i) => {
      const k = out5(prog(v, 130.0 + i * 0.35, 130.5 + i * 0.35));
      const [x, y, z, s] = pPos[i];
      p.visible = k > 0;
      p.scale.setScalar(Math.max(0.001, s * k));
      p.position.set(x, y, z);
      p.rotation.y = 0.5 * Math.sin(v * 0.6 + i) + i;
    });
    return camPath(S, v, keys, c0);
  };
  SETS.BLK = S;
}

// ── GRID · 93 de cada 100 dólares (grilla de 100 cubos del short) ───────────────────────────────
{
  const S = mkSet(20, 46, 12, { color: C.ground, step: 0 }, { box: [26, 12, 26] });
  const tileGeo = new THREE.BoxGeometry(0.96, 0.3, 0.96);
  const sideM = std(C.s2, { roughness: 0.7 }), topM = std(C.subtle, { roughness: 0.6 }), botM = std(C.signal, { roughness: 0.45, emissive: C.signal, emissiveIntensity: 0.1 });
  const tiles = [];
  for (let r = 0; r < 10; r++)
    for (let c = 0; c < 10; c++) {
      const i = r * 10 + c;
      const g = new THREE.Mesh(tileGeo, [sideM, sideM, topM, botM, sideM, sideM]);
      g.castShadow = g.receiveShadow = true;
      g.position.set((c - 4.5) * 1.12, 0.15, (r - 4.5) * 1.12);
      S.scene.add(g);
      tiles.push({ g, flips: i < 93, t0: 141.6 + ((r + c) / 18) * 1.6 + (i % 3) * 0.04, dist: Math.hypot(c - 4.5, r - 4.5) });
    }
  const keys = [K(141.32, [0, 0, 0.4], 0.55, 9.5, 13), K(143.6, [0, 0, 0.4], 0.75, 9.3, 12), K(145.5, [0, 0, 0.4], 0.9, 9, 11.5)];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    let n = 0;
    tiles.forEach(({ g, flips, t0, dist }) => {
      const k = flips ? out3(prog(v, t0, t0 + 0.5)) : 0;
      if (flips && k >= 0.5) n++;
      g.position.y = 0.15 + Math.sin(Math.PI * k) * 0.9 + 0.1 * Math.sin(v * 3.2 - dist * 0.9) * prog(v, 143.8, 144.3);
      g.rotation.x = Math.PI * k;
    });
    const nEl = document.getElementById("grid-n");
    if (nEl) nEl.textContent = n;
    return camPath(S, v, keys, c0);
  };
  SETS.GRID = S;
}

// ── AISLE · Recorrido por el pasillo de un centro de datos ─────────────────────────────────────
{
  const S = mkSet(10, 40, 18, { color: C.ground, step: 1.0 }, { box: [10, 7, 44], center: [0, 0, -8], n: 300, opacity: 0.35 });
  S.scene.fog.near = 8;
  S.scene.fog.far = 42;
  const key = S.scene.userData.key;
  key.position.set(-6, 18, 4);
  key.target.position.set(0, 0, -8);
  const units = [];
  for (const side of [-1, 1])
    for (let k = 0; k < 17; k++) {
      const r = mkRack(7, k * 3 + (side > 0 ? 1 : 0));
      r.position.set(side * 2.6, 0, 8 - k * 2.0);
      r.rotation.y = -side * Math.PI / 2;
      S.scene.add(r);
      r.userData.units.forEach((u, j) => units.push({ u, z: r.position.z, j, k: k + j }));
    }
  // bandejas de cables en el techo con pulsos
  const TU = { uTime: { value: 0 }, uFront: { value: 99 }, uBase: { value: C.line.clone().lerp(C.subtle, 0.3) }, uHot: { value: C.signal } };
  const trayM = new THREE.ShaderMaterial({
    uniforms: TU,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uFront; uniform vec3 uBase, uHot; varying vec3 vW;
      void main(){ float f = fract(vW.z * 0.08 + uTime * 0.9 + step(0.0, vW.x) * 0.5); float p = smoothstep(0.0, 0.03, f) * (1.0 - smoothstep(0.03, 0.12, f));
        float w = exp(-pow((vW.z - uFront) * 0.5, 2.0)); gl_FragColor = vec4(mix(uBase, uHot, clamp(p * 0.8 + w, 0.0, 1.0)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  for (const x of [-1.5, 1.5]) {
    const t = box(0.5, 0.12, 40, trayM);
    t.position.set(x, 6.4, -12);
    S.scene.add(t);
  }
  mkPin(S, 152.6, 155.9, "Cada pregunta a un chatbot", "hot", () => V(0, 4.6, Math.max(-20, Math.min(4, TU.uFront.value))));
  // Cámara: camina por el pasillo y después sube para ver la onda (sin ZOOM: es un recorrido)
  const keys = [
    K(145.5, [0, 1.6, -6], 0, 16, 0.3, 960, 540), K(149.4, [0, 1.7, -14], 0, 14, 0.4, 960, 540),
    K(152.4, [0, 1.0, -12], 0.25, 14, 7.5, 960, 540), K(155.86, [0, 1.0, -14], 0.4, 13, 9.5, 960, 540),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    TU.uTime.value = v;
    blink(v);
    const front = v > 152.4 ? lerp(8, -26, prog(v, 152.5, 155.6)) : 99;
    TU.uFront.value = front;
    units.forEach(({ u, z, j, k }) => setLeds(u, Math.abs(z - front) < 1.8 ? "hot" : "cool", k));
    return camPath(S, v, keys, undefined, 50, 1, 0.12);
  };
  SETS.AISLE = S;
}

// ── SYS · No vende un chip suelto: arma el sistema (chips → bandejas → rack → cables → software) ─
{
  const S = mkSet(20, 50, 12, { color: C.ground, step: 1.2 });
  const hero = mkChip();
  S.scene.add(hero);
  // rack: marco, 6 bandejas (unidades grandes), switch arriba
  const rack = new THREE.Group();
  S.scene.add(rack);
  const frameM = std(C.s2, { metalness: 0.4, roughness: 0.4 });
  for (const [x, z] of [[-1.35, -1.2], [1.35, -1.2], [-1.35, 1.2], [1.35, 1.2]]) {
    const p = box(0.14, 7.2, 0.14, frameM);
    p.position.set(x, 3.6, z);
    rack.add(p);
  }
  const top = box(2.84, 0.14, 2.54, frameM);
  top.position.y = 7.2;
  const bot = top.clone();
  bot.position.y = 0.07;
  rack.add(top, bot);
  shadowed(rack);
  const trays = [];
  for (let i = 0; i < 6; i++) {
    const u = mkUnit(i);
    u.scale.set(1.7, 1.2, 1.75);
    rack.add(u);
    trays.push(u);
  }
  const minis = [];
  for (let i = 0; i < 8; i++) {
    const m = mkChip();
    m.scale.setScalar(0.11);
    S.scene.add(m);
    minis.push({ m, from: V((rnd() - 0.5) * 16, 4 + rnd() * 5, (rnd() - 0.5) * 10), to: V(-0.84 + (i % 4) * 0.56, 0, -0.35 + Math.floor(i / 4) * 0.7) });
  }
  const sw = mkSwitch();
  sw.scale.set(0.48, 0.6, 0.9);
  sw.position.set(0, 7.35, 0);
  rack.add(sw);
  // cables: líneas de cada bandeja al switch, que se dibujan de a poco
  const cab = [];
  for (let i = 0; i < 6; i++) {
    const y = 0.75 + i * 1.08;
    const pts = [V(1.0, y, 1.35), V(1.55, y, 1.45), V(1.55, 7.3, 1.45), V(0.9, 7.55, 1.2)];
    const g = new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(pts).getPoints(30));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: i % 2 ? C.signal : C.ink }));
    rack.add(l);
    cab.push(l);
  }
  const soft = new THREE.Group();
  const softB = box(3.2, 0.12, 2.8, std(C.s1));
  soft.add(softB);
  const softL = labelPlane(3.0, 0.7, [{ t: "SOFTWARE", f: "m", s: 0.5, c: "--ink", ls: 8 }]);
  softL.rotation.x = -Math.PI / 2;
  softL.position.y = 0.07;
  soft.add(softL);
  rack.add(soft);
  const vr = labelPlane(5.2, 1.0, [{ t: "VERA RUBIN", f: "d", s: 0.75, c: "--ink" }]);
  vr.position.set(0, 8.5, 0);
  S.scene.add(vr);
  const sides = [-3.4, 3.4].map((x) => {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const u = mkUnit(i + 3);
      u.scale.set(1.7, 1.2, 1.75);
      u.position.y = 0.6 + i * 1.08;
      g.add(u);
    }
    g.position.x = x;
    S.scene.add(g);
    return g;
  });
  mkPin(S, 159.3, 166.0, "Decenas de chips", "", V(0, 1.6, 2.6));
  mkPin(S, 162.8, 166.0, "Cableado", "hot", V(1.7, 4.4, 1.5));
  mkPin(S, 164.9, 166.0, "Software", "", V(0, 8.0, 0));
  const keys = [
    K(155.86, [0, 1.6, 0], 0.4, 7.5, 3.6), K(158.4, [0, 1.6, 0], 0.7, 7.2, 3.2),
    K(159.2, [0, 1.6, 2.4], 0.3, 9, 3.6), K(161.0, [0, 2.0, 2.0], 0.15, 11, 3.2),
    K(162.6, [0, 3.6, 0], -0.3, 15, 2.0), K(166.0, [0, 4.2, 0], 0.25, 15.5, 2.6),
    K(167.0, [0, 4.6, 0], 0.5, 18, 2.6), K(170.0, [0, 4.6, 0], 1.0, 18, 1.2), K(173.1, [0, 4.6, 0], 1.5, 19, 2.8),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    blink(v);
    rack.visible = v > 159.2;
    // chip suelto → se achica y se va
    const shrink = io3(prog(v, 158.5, 159.3));
    hero.visible = shrink < 1;
    hero.scale.setScalar(Math.max(0.001, 1 - shrink));
    hero.position.set(0, 1.7 + 0.1 * Math.sin(v * 1.5) - shrink, 2.4 * shrink);
    hero.rotation.set(0.3, 0.5 + v * 0.5, 0.05);
    // bandeja 0 abierta adelante recibe los chips; después entra al rack
    const ins0 = io3(prog(v, 160.9, 161.6));
    trays.forEach((u, i) => {
      const slot = V(0, 0.75 + i * 1.08, 0);
      if (i === 0) {
        u.visible = v > 158.9;
        u.position.set(0, lerp(0.75, slot.y, ins0), lerp(3.0, 0, ins0));
      } else {
        const k = out3(prog(v, 161.2 + i * 0.32, 161.7 + i * 0.32));
        u.visible = k > 0;
        u.position.set(0, slot.y, lerp(6, 0, k));
      }
      setLeds(u, v > 166.3 + i * 0.12 ? "hot" : "cool", i);
    });
    minis.forEach(({ m, from, to }, i) => {
      const k = out3(prog(v, 159.0 + i * 0.12, 159.7 + i * 0.12));
      const tray = trays[0].position;
      m.visible = v > 159.0 + i * 0.12 && ins0 < 0.3;
      m.position.copy(from).lerp(V(to.x, tray.y + 0.55, tray.z + to.z), k);
      m.rotation.set((1 - k) * 4, (1 - k) * 3 + i, 0);
    });
    cab.forEach((l, i) => {
      const k = prog(v, 162.6 + i * 0.15, 163.4 + i * 0.15);
      l.visible = k > 0;
      l.geometry.setDrawRange(0, Math.floor(31 * k));
    });
    sw.visible = v > 162.4;
    sw.userData.leds.forEach((l, i) => (l.material = LED[(v > 163 && (i + Math.floor(v * 6)) % 5 === 0) ? "hot" : "cool"][i % 3]));
    const sd = out3(prog(v, 164.6, 165.4));
    soft.visible = sd > 0;
    soft.position.set(0, lerp(12, 7.9, sd), 0);
    const vk = out5(prog(v, 166.3, 167.0));
    vr.visible = vk > 0;
    vr.scale.setScalar(Math.max(0.001, vk));
    sides.forEach((g, i) => {
      const k = out3(prog(v, 168.4 + i * 0.3, 169.1 + i * 0.3));
      g.visible = k > 0;
      g.position.z = lerp(-8, 0, k);
      g.children.forEach((u, j) => setLeds(u, "hot", j + i));
    });
    const cam = camPath(S, v, keys, c0);
    vr.quaternion.copy(cam.quaternion);
    return cam;
  };
  SETS.SYS = S;
}

// ── GOLD · Fiebre del oro: pila, palas y vendedores (cap. 3, cap. 5 y cierre) ─────────────────
{
  const S = { scene: baseScene(14, 46, 14), cam: new THREE.PerspectiveCamera(36, W / H, 0.1, 500) };
  mkRoughFloor(S.scene);
  S.P = particles(S.scene, { box: [22, 12, 22], color: C.subtle, opacity: 0.35 });
  const G = particles(S.scene, { n: 90, box: [9, 9, 6], color: C.signal, opacity: 0.85, size: 7, speed: 0.9, dir: -1, y0: 0 });
  const pile = mkPile();
  S.scene.add(pile);
  const shovel = mkShovel();
  S.scene.add(shovel);
  const row = [];
  for (let k = 0; k < 6; k++) {
    const s = mkShovel();
    s.scale.setScalar(0.8);
    S.scene.add(s);
    row.push(s);
  }
  // otras pilas (empresas que compiten por la IA) y sus palas
  const others = [];
  for (let k = 0; k < 4; k++) {
    const a = -0.9 + k * 0.6;
    const p = mkPile(36, 1.5, 0.8);
    p.position.set(Math.sin(a) * 9, 0, -Math.cos(a) * 9 + 2);
    S.scene.add(p);
    const s = mkShovel();
    s.scale.setScalar(0.75);
    S.scene.add(s);
    others.push({ p, s, a });
  }
  // puestos de la competencia (cajones grises con palas grises)
  const greyS = { handle: std(C.s2), blade: std(C.subtle, { metalness: 0.4 }) };
  const rivals = [-1, 1].map((side) => {
    const g = new THREE.Group();
    const crate = box(2.0, 1.0, 1.4, std(C.s2));
    crate.position.y = 0.5;
    g.add(crate);
    for (let j = 0; j < 3; j++) {
      const s = mkShovel();
      s.traverse((m) => { if (m.isMesh) m.material = m.material === shovelM.blade ? greyS.blade : greyS.handle; });
      s.scale.setScalar(0.6);
      s.position.set(-0.6 + j * 0.6, 1.9, 0);
      s.rotation.z = 0.1 * (j - 1);
      g.add(s);
    }
    shadowed(g);
    S.scene.add(g);
    return { g, side };
  });
  mkPin(S, 181.0, 184.2, "Empresas de IA", "", V(0, 2.4, -7.5));
  mkPin(S, 229.6, 232.3, "Otros vendedores de palas", "dim", V(-6.5, 2.8, 1.5));
  const keysA = [
    K(173.1, [0, 1.9, 0], 0.25, 7.4, 1.6), K(175.5, [0, 1.9, 0], 0.1, 8.4, 1.8),
    K(176.6, [0, 1.9, 0], -0.05, 12.5, 3.0), K(180.3, [0, 1.9, 0], -0.15, 12.5, 3.2),
    K(181.4, [0, 1.6, -3], 0.0, 18, 8.5, 960), K(184.2, [0, 1.6, -3], 0.15, 18.5, 9),
    K(185.4, [0, 1.6, -3], -0.1, 19, 13, 960), K(189.1, [0, 1.6, -3], -0.25, 19.5, 13.5, 960),
  ];
  const keysB = [K(228.54, [0, 1.8, 0], -0.2, 11, 3.2), K(229.4, [0, 1.8, 0], 0.0, 15, 4.5, 960), K(232.3, [0, 1.8, 0], 0.15, 15.5, 4.8, 960)];
  const keysC = [
    K(389.2, [0, 1.6, 0], 0.9, 8.2, 1.8), K(392.6, [0, 1.6, 0], 1.15, 7.6, 1.8), K(396.4, [0, 1.6, 0], 1.35, 7.4, 2.0),
    K(401.4, [0, 1.6, 0], 1.6, 8.0, 2.4, 1280), K(404, [0, 1.4, 0], 1.75, 13, 6, 1300), K(430, [0, 1.4, 0], 2.1, 14, 6.5, 1300),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    const late = v > 380;
    G.uTime.value = late ? 389.2 + (v - 389.2) * lerp(1, 0.25, prog(v, 392.6, 396)) : v;
    MAT.gold.emissiveIntensity = 0.08 + 0.06 * Math.sin(v * 4.0); // el maestro lo vuelve a 0,08 antes de cada set
    const capA = v < 200, capB = v > 200 && v < 300;
    // pala principal
    if (late) {
      shovel.position.set(0.6, 1.9, 0.2);
      shovel.rotation.set(0.2, 0.6 + 0.1 * Math.sin(v * 0.7), 0.6);
    } else {
      shovel.position.set(0, 3.1 + 0.15 * Math.sin(v * 1.8), 0);
      shovel.rotation.set(0.12, v * 1.1, 0.18 + 0.05 * Math.sin(v));
    }
    // fila de palas a la venta
    row.forEach((s, k) => {
      const side = k < 3 ? -1 : 1, j = k % 3;
      const st = capA ? 176.6 : 0;
      const kk = capA || capB ? out3(prog(v, st + 0.08 * k, st + 0.08 * k + 0.55)) : 0;
      s.visible = kk > 0 && !late && !(capA && k < 4 && v >= 184.4 + k * 0.15);
      const x = side * (2.3 + j * 1.25);
      s.position.set(lerp(side * 14, x, kk), 2.0, -1.6 - j * 0.9);
      s.rotation.set(0, side * 0.5 + 0.2 * Math.sin(v * 1.4 + k), side * -0.08);
    });
    // otras pilas: aparecen y reciben palas que salen del centro
    others.forEach(({ p, s, a }, k) => {
      const show = capA && v > 180.4;
      const pk = out5(prog(v, 180.5 + k * 0.15, 181.1 + k * 0.15));
      p.visible = show;
      p.scale.setScalar(Math.max(0.001, pk));
      const fly = io3(prog(v, 184.4 + k * 0.15, 185.3 + k * 0.15));
      s.visible = show && fly > 0;
      const from = V(0, 3, 0), to = V(p.position.x + 0.3, 1.9, p.position.z + 0.3);
      s.position.copy(from).lerp(to, fly);
      s.position.y += Math.sin(Math.PI * fly) * 4;
      const dig = fly >= 1 ? Math.sin((v - 185.3 - k * 0.15) * 5 + k) : 0;
      s.rotation.set(0.25 + 0.25 * dig, a, 0.3 + (1 - fly) * 6);
    });
    rivals.forEach(({ g, side }, i) => {
      const k = capB ? out3(prog(v, 229.5 + i * 0.8, 230.2 + i * 0.8)) : 0;
      g.visible = k > 0;
      g.position.set(lerp(side * 16, side * 7, k), 0, 2.0);
      g.rotation.y = -side * 0.5;
    });
    pile.visible = true;
    return camPath(S, v, late ? keysC : capB ? keysB : keysA, c0, 36);
  };
  SETS.GOLD = S;
}

// ── RACKS · ¿Quién paga?: 25 racks = toda la facturación (13 hiperescaladores · 10 nubes de IA · 2 edge) ─
{
  const S = mkSet(22, 55, 14, { color: C.ground, step: 1.0 }, { box: [30, 14, 30] });
  const racks = [];
  const cells = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) cells.push([r, c]);
  const rank = cells.map(([r, c], i) => ({ i, d: Math.hypot(c, 4 - r) + c * 0.01 })).sort((a, b) => a.d - b.d).map((o) => o.i);
  const capGeo = new THREE.BoxGeometry(1.5, 0.12, 1.3);
  cells.forEach(([r, c], i) => {
    const g = mkRack(4, i);
    g.position.set((c - 2) * 2.05, 0, (r - 2) * 2.4);
    const rk = rank.indexOf(i);
    const grp = rk < 13 ? 0 : rk < 23 ? 1 : 2;
    const cap = new THREE.Mesh(capGeo, grp === 0 ? MAT.hot : grp === 1 ? MAT.ink : MAT.s2);
    cap.position.y = 3.5;
    g.add(cap);
    S.scene.add(g);
    racks.push({ g, cap, grp, order: (4 - r) * 5 + c });
  });
  const center = (grp) => {
    const p = V(0, 0, 0);
    let n = 0;
    racks.forEach((r) => { if (r.grp === grp) { p.add(r.g.position); n++; } });
    return p.multiplyScalar(1 / n);
  };
  const c0p = center(0).setY(4.4), c1p = center(1).setY(4.4);
  const arrow = mkArrow(MAT.hot, 0.8, 2.0, 2.0, 1.4, 0.6);
  arrow.position.copy(center(1)).setY(4.2);
  S.scene.add(arrow);
  mkPin(S, 195.4, 204.6, "Hiperescaladores · US$ 60.100 M", "hot", c0p);
  mkPin(S, 205.4, 217.2, "Nubes de IA, industria y empresas · US$ 47.500 M", "", c1p.clone().add(V(0, 0, 0)), 0);
  mkPin(S, 213.4, 217.2, "▲ +195 % en un año", "hot", () => arrow.position.clone().add(V(0, 4.0, 0)));
  const keys = [
    K(189.02, [0, 1.4, 0], 0.15, 12, 5.5), K(191.6, [0, 1.6, 0], -0.1, 14, 8),
    K(194.6, [0, 1.6, 0], -0.3, 14.5, 8.5), K(201.4, [-0.8, 1.6, 0.8], -0.6, 13.5, 7.5),
    K(202.4, [0, 0, 0], -0.02, 3.5, 21, 1180), K(204.5, [0, 0, 0], 0.08, 3.5, 21, 1180),
    K(205.6, [0.8, 1.6, -0.8], 0.55, 14, 7.5), K(212.5, [0.8, 1.6, -0.8], 0.85, 14, 7),
    K(213.4, [1.2, 3.6, -1.2], 0.5, 15, 2.0), K(217.2, [1.2, 3.8, -1.2], 0.3, 15.5, 2.4),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    blink(v);
    racks.forEach(({ g, cap, grp, order }) => {
      g.userData.units.forEach((un, u) => {
        const s = 189.3 + order * 0.07 + u * 0.06;
        const k = prog(v, s, s + 0.34);
        un.visible = k > 0;
        un.position.y = 0.42 + u * 0.86 + 3.2 * (1 - in2(k));
        const lit = grp === 0 ? v >= 194.9 + order * 0.02 : grp === 1 ? v >= 205.0 + order * 0.02 : false;
        setLeds(un, lit ? (grp === 0 ? "hot" : "ink") : "cool", u + order);
      });
      const ck = grp === 0 ? out3(prog(v, 195.0 + order * 0.02, 195.5 + order * 0.02)) : grp === 1 ? out3(prog(v, 205.1 + order * 0.02, 205.6 + order * 0.02)) : 0;
      cap.visible = ck > 0;
      cap.position.y = 3.45 + 1.5 * (1 - ck);
    });
    const ak = out5(prog(v, 212.8, 213.5));
    arrow.visible = ak > 0;
    arrow.scale.set(1, Math.max(0.001, ak), 1);
    arrow.position.y = 4.0 + 0.15 * Math.sin(v * 2.2);
    arrow.rotation.y = v * 0.8;
    return camPath(S, v, keys, c0);
  };
  SETS.RACKS = S;
}

// ── FEW · Pocos clientes grandes (cap. 4), el riesgo (cap. 6), China que se apaga y el cierre ───
{
  const S = mkSet(20, 50, 14, { color: C.ground, step: 1.0 }, { box: [30, 14, 30] });
  const few = [];
  for (let k = 0; k < 4; k++) {
    const g = mkRack(6, k);
    g.position.set((k - 1.5) * 2.4 - 1.4, 0, 0);
    S.scene.add(g);
    const q = labelPlane(1.4, 1.0, [{ t: "?", f: "d", s: 0.8, c: "--ink" }], { bg: "--surface-200", border: "--line" });
    q.position.set(0, 5.9, 0.3);
    g.add(q);
    few.push({ g, q });
  }
  const china = mkRack(6, 2);
  china.position.set(6.4, 0, 0.6);
  S.scene.add(china);
  const pad = box(2.4, 0.06, 2.2, std(C.s2));
  pad.position.set(6.4, 0.03, 0.6);
  S.scene.add(pad);
  const chip = mkChip();
  chip.scale.setScalar(0.42);
  chip.position.set(-1.4, 0.3, 5.0);
  S.scene.add(chip);
  // plata que va de los clientes al chip de Nvidia
  const coins = [];
  const coinGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10);
  for (let i = 0; i < 40; i++) {
    const c = new THREE.Mesh(coinGeo, MAT.gold);
    S.scene.add(c);
    coins.push({ c, k: i % 4, off: rnd() });
  }
  mkPin(S, 221.2, 228.5, "Unas pocas empresas", "", V(-1.4, 6.4, 0));
  mkPin(S, 329.4, 332.3, "Si gastan menos…", "dim", V(-1.4, 6.4, 0));
  mkPin(S, 351.4, 355.1, "China · centros de datos<br />fuera del pronóstico", "", V(6.4, 6.1, 0.6));
  const keysA = [K(217.16, [-1.4, 2.6, 0], -0.3, 12.5, 3.0), K(220.6, [-1.4, 2.6, 0], 0.0, 12, 2.6), K(221.6, [-1.4, 2.0, 2.4], 0.3, 13, 4.0), K(224.4, [-1.4, 2.0, 2.4], 0.1, 12.5, 3.5), K(225.2, [-1.4, 2.6, 0.5], -0.25, 11, 0.5, 1320), K(228.5, [-1.4, 2.8, 0.5], -0.4, 10.8, 0.2, 1320)];
  const keysB = [K(328.6, [-1.4, 2.6, 0], 0.35, 12, 2.0), K(332.36, [-1.4, 2.6, 0], 0.1, 11.5, 1.6)];
  const keysC = [K(350.38, [-1.4, 2.4, 0], -0.1, 13, 2.4), K(351.2, [4.4, 2.4, 0.4], 0.05, 11, 2.2), K(355.1, [5.0, 2.4, 0.4], 0.25, 10, 2.0)];
  const keysD = [K(386.6, [-1.4, 2.6, 0], -0.35, 12.5, 3.0), K(389.2, [-1.4, 2.6, 0], -0.05, 12, 2.4)];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    blink(v);
    const capA = v < 300, capB = v > 300 && v < 340, capC = v > 340 && v < 370, capD = v > 370;
    const amp = capA ? 0.055 * io3(prog(v, 224.6, 226.0)) : capB ? 0.06 : capC ? 0.03 : 0;
    few.forEach(({ g, q }, k) => {
      g.rotation.z = amp * Math.sin(v * 7.2 + k * 1.3);
      g.rotation.x = amp * 0.5 * Math.sin(v * 5.1 + k * 2.1);
      q.visible = capA && v < 221.0;
      g.userData.units.forEach((un, u) => {
        const off = capB && v > 329.2 + (k * 6 + u) * 0.1 && (k + u) % 2 === 0;
        setLeds(un, off ? "off" : capC ? "cool" : "hot", u + k);
      });
    });
    china.visible = capC;
    pad.visible = capC;
    china.rotation.z = 0.02 * Math.sin(v * 6.3 + 4);
    china.userData.units.forEach((un, u) => setLeds(un, v >= 352.6 + (5 - u) * 0.07 ? "off" : "cool", u));
    chip.visible = capA || capB;
    chip.rotation.y = 0.5 + v * 0.4;
    const flow = capA ? prog(v, 220.8, 221.5) : capB ? 1 - 0.7 * prog(v, 329.2, 331.5) : 0;
    coins.forEach(({ c, k, off }, i) => {
      const f = (((v * 0.45 + off) % 1) + 1) % 1;
      c.visible = flow > 0 && i / coins.length < flow;
      const from = few[k].g.position.clone().add(V(0, 3.0, 0.8)), to = V(-1.4, 0.9, 5.0);
      c.position.copy(from).lerp(to, f);
      c.position.y += Math.sin(Math.PI * f) * 1.6;
      c.rotation.set(v * 3 + i, 0, v * 2);
    });
    const cam = camPath(S, v, capA ? keysA : capB ? keysB : capC ? keysC : keysD, c0);
    few.forEach(({ q }) => q.quaternion.copy(cam.quaternion));
    return cam;
  };
  SETS.FEW = S;
}
