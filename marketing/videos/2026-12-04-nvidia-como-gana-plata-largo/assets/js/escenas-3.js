// escenas-3.js — Ventaja competitiva, riesgos, cierre y placas de capítulo (tiempos de voz)

// ── WALL · La muralla de cuatro bloques (se vuelve a visitar en cada ventaja) ────────────────────
{
  const S = mkSet(22, 55, 14);
  const names = ["CUDA", "SISTEMA COMPLETO", "VELOCIDAD", "SIN FÁBRICAS"];
  const RISE = [233.0, 233.8, 234.6, 235.4];
  const HL = [237.52, 264.08, 285.84, 296.24];
  const ALL = 318.12;
  const bx = (i) => (i - 1.5) * 3.6;
  const blocks = names.map((n, i) => {
    const g = new THREE.Group();
    const body = box(3.4, 2.8, 1.6, std(C.s1, { metalness: 0.2 }));
    body.position.y = 1.4;
    g.add(body);
    const grooves = [];
    for (const y of [0.93, 1.87]) grooves.push(-1.7, y, 0.81, 1.7, y, 0.81);
    const gg = new THREE.BufferGeometry();
    gg.setAttribute("position", new THREE.Float32BufferAttribute(grooves, 3));
    g.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: C.line })));
    const capM = std(C.s2, { roughness: 0.45, emissive: C.signal, emissiveIntensity: 0 });
    const cap = box(3.4, 0.16, 1.6, capM);
    cap.position.y = 2.88;
    g.add(cap);
    shadowed(g);
    const lab = labelPlane(3.2, 1.7, [{ t: String(i + 1), f: "m", s: 0.17, c: "--ink-subtle", gap: 0.04 }, { t: n, f: "d", s: 0.24, c: "--ink", wrap: true }]);
    lab.position.set(0, 1.45, 0.815);
    g.add(lab);
    g.position.x = bx(i);
    S.scene.add(g);
    return { g, capM };
  });
  const wide = (v, a = 0) => K(v, [0, 1.5, 0], a, 15.5, 3.6, 960);
  const focus = (v, i, a) => K(v, [bx(i) + 0.3, 1.5, 1.4], a, 9.6, 1.3, 1330);
  const keys = [
    K(232.3, [0, 1.2, 0], -0.35, 17, 4.4, 960), wide(236.2, 0.1), focus(238.1, 0, 0.3), focus(240.6, 0, 0.12),
    wide(264.0, -0.1), focus(264.7, 1, 0.25), focus(267.7, 1, 0.1),
    wide(285.7, 0.12), focus(286.3, 2, -0.2), focus(287.98, 2, -0.05),
    wide(296.1, -0.12), focus(296.7, 3, -0.25), focus(298.6, 3, -0.1),
    focus(318.1, 3, 0), K(319.4, [0, 1.6, 0], 0.1, 19, 7, 960), K(322.2, [0, 1.6, 0], -0.1, 20, 7.5, 960),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    const cur = v >= ALL ? -1 : HL.reduce((a, h, i) => (v >= h ? i : a), -1);
    blocks.forEach(({ g, capM }, i) => {
      const r = out5(prog(v, RISE[i] - 0.4, RISE[i]));
      g.visible = r > 0;
      const f = i === cur ? out3(prog(v, HL[i], HL[i] + 0.5)) : 0;
      g.position.set(bx(i), lerp(-3.2, 0, r) + 0.25 * f, 1.0 * f);
      g.rotation.y = 0.08 * f * Math.sin(v * 1.2);
      const visited = v >= HL[i] && i !== cur;
      capM.color.copy(i === cur ? C.signal : visited ? C.ink : C.s2);
      capM.emissiveIntensity = i === cur ? 0.25 : 0;
    });
    return camPath(S, v, keys, c0);
  };
  SETS.WALL = S;
}

// ── CODE · 20 años de código para CUDA, 11 millones de programadores y el costo de cambio ─────────
{
  const S = mkSet(24, 60, 14, { color: C.ground, step: 1.2 }, { box: [40, 14, 30] });
  const slabs = [];
  for (let i = 0; i < 20; i++) {
    const s = box(4.2, 0.14, 2.8, i % 2 ? MAT.s1 : MAT.s2);
    s.castShadow = s.receiveShadow = true;
    S.scene.add(s);
    slabs.push(s);
  }
  const chipY = 0.07 + 20 * 0.16 + 0.15;
  const chip = mkChip();
  chip.scale.setScalar(0.6);
  S.scene.add(chip);
  // mar de líneas de código que convergen en el chip
  const NB = 900;
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: C.ink }), NB);
  const bcol = new THREE.Color();
  const bd = [];
  for (let i = 0; i < NB; i++) {
    bd.push({ a: rnd() * Math.PI * 2, r: 9 + rnd() * 14, y: rnd() * 7, off: rnd() });
    bars.setColorAt(i, bcol.copy(i % 7 === 0 ? C.signal : i % 2 ? C.ink : C.subtle));
  }
  bars.frustumCulled = false;
  S.scene.add(bars);
  const dm = new THREE.Object3D();
  // herramientas, librerías y cursos que orbitan
  const orb = ["HERRAMIENTAS", "LIBRERÍAS", "CURSOS"].map((t) => {
    const p = labelPlane(3.4, 0.7, [{ t, f: "m", s: 0.46, c: "--ink", ls: 6 }], { bg: "--surface-200", border: "--line" });
    S.scene.add(p);
    return p;
  });
  const orbT = [248.6, 249.7, 250.7];
  // otro chip y saltos que se rompen; barrera del costo de cambio
  const other = mkChip({ lid: C.s2, label: "OTRO CHIP" });
  other.scale.setScalar(0.6);
  S.scene.add(other);
  const hops = [];
  for (let i = 0; i < 12; i++) {
    const b = box(0.5, 0.06, 0.06, i % 3 ? MAT.ink : MAT.hot);
    S.scene.add(b);
    hops.push({ b, off: i / 12, dx: (rnd() - 0.5) * 3, dz: (rnd() - 0.5) * 3 });
  }
  const wall = box(0.5, 4.4, 5.2, std(C.s2, { roughness: 0.6 }));
  wall.castShadow = true;
  S.scene.add(wall);
  const wallL = labelPlane(4.6, 0.8, [{ t: "COSTO DE CAMBIO", f: "m", s: 0.5, c: "--ink", ls: 6 }], { bg: "--ground-000", border: "--line" });
  S.scene.add(wallL);
  const keys = [
    K(240.6, [0, 1.4, 0], -0.5, 9, 2.6), K(244.9, [0, 2.6, 0], 0.15, 9.5, 3.0),
    K(245.9, [0, 3.0, 0], 0.25, 17, 6.5), K(248.2, [0, 3.0, 0], 0.4, 17, 7),
    K(249.0, [0, 3.4, 0], -0.2, 10.5, 2.0), K(252.8, [0, 3.4, 0], 0.3, 10.5, 2.4),
    K(253.8, [5.4, 2.0, 0], 0.1, 15.5, 3.6, 1300), K(259.0, [5.4, 2.0, 0], -0.12, 15.5, 3.4, 1300),
    K(259.9, [5.4, 2.4, 0], 0.35, 15, 2.2, 1300), K(264.0, [5.4, 2.4, 0], 0.5, 15.5, 2.6, 1300),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    slabs.forEach((s, i) => {
      const t0 = 240.62 + i * 0.13;
      const k = out3(prog(v, t0, t0 + 0.28));
      s.visible = k > 0;
      s.position.set(0, 0.07 + i * 0.16 + 3 * (1 - k), 0);
      s.rotation.y = 0.3 * (1 - k);
    });
    const ck = out5(prog(v, 245.2, 245.7));
    chip.visible = ck > 0;
    chip.position.set(0, chipY + 3 * (1 - ck) + 0.05 * Math.sin(v * 2), 0);
    chip.rotation.y = 0.4 + v * 0.35;
    const on = prog(v, 245.3, 246.0) * (1 - prog(v, 252.6, 253.2));
    bars.visible = on > 0;
    if (on > 0) {
      bd.forEach((d, i) => {
        const f = (((v - 245.2) * 0.3 + d.off) % 1 + 1) % 1;
        const vis = i / NB < on;
        const rr = d.r * (1 - f), a = d.a + f * 1.8;
        dm.position.set(Math.cos(a) * rr, lerp(d.y, chipY, f), Math.sin(a) * rr);
        dm.rotation.set(0, -a, 0);
        const s = vis ? 1 - f * 0.7 : 0;
        dm.scale.set(s, s, s);
        dm.updateMatrix();
        bars.setMatrixAt(i, dm.matrix);
      });
      bars.instanceMatrix.needsUpdate = true;
    }
    const ok = out5(prog(v, 253.0, 253.7));
    other.visible = ok > 0;
    other.position.set(10, lerp(-2.5, 0.3, ok), 0);
    other.rotation.y = -0.2 + 0.12 * Math.sin(v * 0.5);
    hops.forEach(({ b, off, dx, dz }) => {
      const act = v > 253.8 && v < 263.9;
      b.visible = act;
      if (!act) return;
      const f = (((v - 253.8) * 0.7 + off) % 1 + 1) % 1;
      const from = V(0.6, chipY + 0.3, 0), to = V(10, 0.8, 0);
      const brk = 0.5;
      if (f < brk) {
        const k = f / brk;
        b.position.copy(from).lerp(to, k * 0.5);
        b.position.y += Math.sin(Math.PI * k * 0.5 + 0.0) * 2.4;
        b.rotation.set(0, 0, -0.3);
      } else {
        const k = (f - brk) / (1 - brk);
        b.position.copy(from).lerp(to, 0.5).add(V(dx * k, 2.4 - 9 * k * k, dz * k));
        b.position.y = Math.max(0.05, b.position.y);
        b.rotation.set(k * 6, k * 4, k * 3);
      }
    });
    const wk = out5(prog(v, 259.6, 260.2));
    wall.visible = wk > 0;
    wall.scale.set(1, Math.max(0.001, wk), 1);
    wall.position.set(5.2, 2.2 * wk, 0);
    wallL.visible = wk > 0.5;
    const cam = camPath(S, v, keys, c0);
    orb.forEach((p, i) => {
      const k = out5(prog(v, orbT[i], orbT[i] + 0.5)) * (1 - prog(v, 252.7, 253.1));
      p.visible = k > 0;
      const a = v * 0.7 + (i * Math.PI * 2) / 3;
      p.position.set(Math.cos(a) * 4.4, chipY + [-0.4, 0.5, 1.3][i], Math.sin(a) * 4.4);
      p.scale.setScalar(Math.max(0.001, k));
      p.quaternion.copy(cam.quaternion);
    });
    wallL.position.set(5.2, 4.9, 0);
    wallL.quaternion.copy(cam.quaternion);
    return cam;
  };
  SETS.CODE = S;
}

// ── SWITCH · 2020: compra Mellanox (redes) ───────────────────────────────────────────────────────
{
  const S = mkSet(18, 48, 10);
  const ped = box(6.6, 1.0, 3.4, std(C.s1, { roughness: 0.8 }));
  ped.position.y = 0.5;
  ped.castShadow = ped.receiveShadow = true;
  S.scene.add(ped);
  const sw = mkSwitch();
  S.scene.add(sw);
  const lab = labelPlane(4.4, 0.8, [{ t: "MELLANOX · 2020", f: "m", s: 0.5, c: "--ink", ls: 6 }]);
  lab.rotation.x = -Math.PI / 2;
  lab.position.y = 0.72;
  sw.add(lab);
  const cables = [];
  for (let i = 0; i < 10; i++) {
    const x = -2.24 + i * 0.5;
    const pts = [V(x, 0.3, 1.36), V(x, 0.2, 2.2), V(x * 1.4, -0.95, 3.2), V(x * 2.2, -0.95, 8)];
    const g = new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(pts).getPoints(40));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: i % 3 === 0 ? C.signal : C.ink }));
    sw.add(l);
    cables.push(l);
  }
  const keys = [K(267.7, [0, 1.4, 0], 0.55, 10, 3.2), K(269.0, [0, 1.4, 0], 0.25, 8.5, 2.4), K(271.4, [0, 1.2, 1.4], -0.15, 10, 3.6), K(273.9, [0, 1.2, 1.4], -0.35, 10.5, 4.0)];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    const k = out5(prog(v, 267.9, 268.8));
    sw.position.set(lerp(14, 0, k), 1.0, 0);
    sw.rotation.y = (1 - k) * -1.2 + 0.08 * Math.sin(v * 0.6);
    sw.userData.leds.forEach((l, i) => (l.material = LED[(i * 7 + Math.floor(v * 5)) % 6 === 0 ? "hot" : "cool"][i % 3]));
    cables.forEach((l, i) => {
      const c = prog(v, 269.8 + i * 0.12, 270.8 + i * 0.12);
      l.visible = c > 0;
      l.geometry.setDrawRange(0, Math.floor(41 * c));
    });
    return camPath(S, v, keys, c0);
  };
  SETS.SWITCH = S;
}

// ── NET · Miles de chips unidos por cables de luz que laten como uno; chips + redes + software ─────
{
  const S = mkSet(30, 90, 26, { color: C.ground, step: 0 }, { box: [50, 12, 36], n: 360 });
  const NX = 48, NZ = 30, NC = NX * NZ, SP = 0.9;
  const chips = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2, flatShading: true }), NC);
  chips.castShadow = chips.receiveShadow = true;
  const dm = new THREE.Object3D();
  const dist = [];
  for (let r = 0; r < NZ; r++)
    for (let c = 0; c < NX; c++) {
      const i = r * NX + c;
      dm.position.set((c - (NX - 1) / 2) * SP, 0.06, (r - (NZ - 1) / 2) * SP);
      dm.updateMatrix();
      chips.setMatrixAt(i, dm.matrix);
      chips.setColorAt(i, C.s2);
      dist.push(Math.hypot(dm.position.x, dm.position.z));
    }
  S.scene.add(chips);
  const P = [], D = [];
  for (let r = 0; r < NZ; r++)
    for (let c = 0; c < NX; c++) {
      const x = (c - (NX - 1) / 2) * SP, z = (r - (NZ - 1) / 2) * SP;
      if (c < NX - 1) { P.push(x, 0.03, z, x + SP, 0.03, z); D.push(Math.hypot(x, z), Math.hypot(x + SP, z)); }
      if (r < NZ - 1) { P.push(x, 0.03, z, x, 0.03, z + SP); D.push(Math.hypot(x, z), Math.hypot(x, z + SP)); }
    }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  lg.setAttribute("aD", new THREE.Float32BufferAttribute(D, 1));
  const LU = { uFront: { value: -99 }, uBeat: { value: 0 }, uDim: { value: 1 }, uBase: { value: C.line.clone() }, uHot: { value: C.signal } };
  S.scene.add(new THREE.LineSegments(lg, new THREE.ShaderMaterial({
    uniforms: LU,
    vertexShader: `attribute float aD; varying float vD; void main(){ vD = aD; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uFront, uBeat, uDim; uniform vec3 uBase, uHot; varying float vD;
      void main(){ float p = max(exp(-pow((vD - uFront) * 0.7, 2.0)), uBeat); gl_FragColor = vec4(mix(uBase, uHot, p * uDim), 1.0);
      #include <colorspace_fragment>
      }`,
  })));
  const layerN = ["CHIPS", "REDES", "SOFTWARE"];
  const layers = layerN.map((n, i) => {
    const g = new THREE.Group();
    const b = box(7, 0.9, 4.4, i === 1 ? MAT.s1 : MAT.s2);
    g.add(b);
    shadowed(g);
    const l = labelPlane(4.0, 0.7, [{ t: n, f: "m", s: 0.55, c: "--ink", ls: 8 }]);
    l.position.set(0, 0, 2.21);
    g.add(l);
    S.scene.add(g);
    return g;
  });
  mkPin(S, 277.7, 280.2, "Miles de chips, como uno solo", "hot", V(0, 0.8, 0));
  const cc = new THREE.Color();
  const keys = [
    K(273.9, [0, 0.3, 6], 0.25, 4.6, 1.2), K(276.6, [0, 0.3, 2], 0.05, 12, 6),
    K(277.6, [0, 0.3, 0], 0.0, 15, 14, 960), K(280.2, [0, 0.3, 0], 0.15, 16, 15, 960),
    K(281.0, [0, 2.6, 0], -0.35, 13, 2.8), K(285.7, [0, 2.6, 0], 0.25, 12.5, 2.4),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    const front = v < 277.5 ? ((v - 274.1) * 9) % 32 : -99;
    const beat = v >= 277.4 && v < 280.4 ? Math.pow(Math.max(0, Math.cos((v - 277.6) * ((Math.PI * 2) / 0.8))), 8) : 0;
    const dim = 1 - 0.75 * prog(v, 280.3, 281.0);
    LU.uFront.value = front;
    LU.uBeat.value = beat;
    LU.uDim.value = dim;
    for (let i = 0; i < NC; i++) {
      const p = Math.max(Math.exp(-Math.pow((dist[i] - front) * 0.7, 2)), beat) * dim;
      chips.setColorAt(i, cc.copy(C.s2).lerp(C.signal, p));
    }
    chips.instanceColor.needsUpdate = true;
    const enters = [280.6, 281.6, 282.6];
    const from = [V(-14, 1.0, 0), V(14, 2.0, 0), V(0, 12, 0)];
    const close = io3(prog(v, 283.8, 284.6));
    layers.forEach((g, i) => {
      const k = out5(prog(v, enters[i], enters[i] + 0.7));
      g.visible = k > 0;
      const yT = lerp(1.0 + i * 1.15, 0.95 + i * 0.9, close);
      g.position.copy(from[i]).lerp(V(0, yT, 0), k);
      g.rotation.y = (1 - k) * (i - 1) * 1.2;
    });
    return camPath(S, v, keys, c0);
  };
  SETS.NET = S;
}

// ── STAIRS · Un chip nuevo por año: escalera de generaciones ──────────────────────────────────────
{
  const S = mkSet(22, 55, 14);
  const N = 7, SW = 2.6;
  const sx = (i) => (i - 3) * SW;
  for (let i = 0; i < N; i++) {
    const h = 0.7 * (i + 1);
    const st = box(SW, h, 3.2, i % 2 ? MAT.s1 : MAT.s2);
    st.position.set(sx(i), h / 2, 0);
    st.castShadow = st.receiveShadow = true;
    S.scene.add(st);
    if (i > 0) {
      const l = labelPlane(2.2, 0.5, [{ t: "+1 AÑO", f: "m", s: 0.6, c: "--ink-subtle", ls: 4 }]);
      l.position.set(sx(i), h - 0.35, 1.61);
      S.scene.add(l);
    }
  }
  const nv = mkChip({ dieHot: true });
  nv.scale.setScalar(0.3);
  S.scene.add(nv);
  const rv = mkChip({ lid: C.s2 });
  rv.scale.setScalar(0.3);
  S.scene.add(rv);
  const A = 288.5, B = 295.6, D = (B - A) / (N - 1);
  const posAt = (v) => {
    const p = clamp01((v - A) / (B - A)) * (N - 1);
    const i = Math.min(N - 2, Math.floor(p)), f = p - i;
    const hop = out3(prog(f, 0.55, 1.0));
    const x = lerp(sx(i), sx(i + 1), hop), y = lerp(0.7 * (i + 1), 0.7 * (i + 2), hop) + Math.sin(Math.PI * hop) * 1.0 + 0.1;
    return V(x, y, 0.2);
  };
  mkPin(S, 288.6, 296.1, "Nvidia", "hot", () => nv.position.clone().add(V(0, 1.0, 0)));
  mkPin(S, 292.2, 296.1, "Competidor", "dim", () => rv.position.clone().add(V(0, -0.2, 0)), 95);
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    nv.position.copy(posAt(v));
    nv.rotation.y = v * 0.8;
    const rk = out3(prog(v, 291.7, 292.2));
    rv.visible = rk > 0;
    rv.position.copy(posAt(Math.max(A, v - D))).add(V(0, 0, -0.9));
    rv.scale.setScalar(Math.max(0.001, 0.3 * rk));
    rv.rotation.y = -v * 0.6;
    const p = clamp01((v - A) / (B - A));
    const tgt = V(lerp(sx(0), sx(N - 1), p) + 1.0, 0.7 * (1 + p * (N - 1)) + 0.6, 0);
    const ang = lerp(0.55, 0.15, prog(v, 288, 296.1));
    let pos = V(tgt.x + Math.sin(ang) * 10, tgt.y + 3.0, tgt.z + Math.cos(ang) * 10).add(sway(v));
    pos = pushed(pos, tgt, kick(v, c0));
    aim(S.cam, pos, tgt, 34, 1240, 540);
    return S.cam;
  };
  SETS.STAIRS = S;
}

// ── FAB · No tiene fábricas: TSMC, en Taiwán, fabrica; la plata va a investigación ─────────────────
{
  const S = mkSet(22, 55, 14);
  const fab = mkFactory("TSMC · TAIWÁN");
  fab.position.set(-5, 0, 0);
  S.scene.add(fab);
  const smoke = particles(S.scene, { n: 40, box: [0.8, 5, 0.8], center: [-7.2, 0, -1.2], y0: 4.6, color: C.subtle, opacity: 0.5, size: 9, speed: 0.6 });
  const belt = box(10.8, 0.16, 1.0, std(C.s2, { roughness: 0.8 }));
  belt.position.set(2.6, 0.3, 2.6);
  belt.receiveShadow = true;
  S.scene.add(belt);
  const minis = [];
  for (let i = 0; i < 10; i++) {
    const m = mkChip();
    m.scale.setScalar(0.12);
    S.scene.add(m);
    minis.push(m);
  }
  const plinth = box(3.2, 1.4, 2.6, MAT.s1);
  plinth.position.set(7.4, 0.7, -2);
  plinth.castShadow = plinth.receiveShadow = true;
  S.scene.add(plinth);
  const plL = labelPlane(3.0, 0.6, [{ t: "INVESTIGACIÓN", f: "m", s: 0.55, c: "--ink", ls: 4 }]);
  plL.position.set(7.4, 0.75, -0.69);
  S.scene.add(plL);
  const blue = new THREE.Group();
  [[2.6, 0.22, 2.6], [1.7, 0.3, 1.7], [1.0, 0.36, 1.0]].forEach(([w, h, d]) => blue.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color: C.ink }))));
  blue.position.set(7.4, 3.0, -2);
  S.scene.add(blue);
  const coins = [];
  const coinGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.05, 10);
  for (let i = 0; i < 28; i++) {
    const c = new THREE.Mesh(coinGeo, MAT.gold);
    S.scene.add(c);
    coins.push({ c, off: rnd(), dx: (rnd() - 0.5) * 2 });
  }
  mkPin(S, 299.4, 302.3, "Diseña Nvidia · fabrica TSMC", "", V(-5, 4.6, 0));
  mkPin(S, 303.6, 308.34, "Sin plantas propias", "dim", V(-5, 4.6, 0));
  const keys = [K(298.6, [-4, 2.0, 0], 0.4, 11, 3.0), K(302.2, [-2.5, 2.0, 0.6], 0.05, 12, 3.4), K(303.3, [3.4, 1.8, -0.5], -0.2, 14, 3.8), K(308.34, [4.2, 1.8, -0.8], -0.45, 13.5, 3.4)];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    smoke.uTime.value = v;
    minis.forEach((m, i) => {
      const f = ((v * 0.12 + i / minis.length) % 1 + 1) % 1;
      m.position.set(-2.8 + f * 10.8, 0.42, 2.6);
      m.rotation.y = 0.3;
    });
    const bk = out5(prog(v, 302.5, 303.2));
    blue.visible = bk > 0;
    blue.scale.setScalar(Math.max(0.001, bk * (1 + 0.04 * Math.sin(v * 3))));
    blue.rotation.y = v * 0.5;
    coins.forEach(({ c, off, dx }, i) => {
      const f = (((v - 302.6) * 0.5 + off) % 1 + 1) % 1;
      c.visible = v > 302.8 && (v - 302.8) * 6 > i;
      const from = V(-1 + dx, 7.5, 4), to = V(7.4, 1.5, -2);
      c.position.copy(from).lerp(to, f);
      c.position.y += Math.sin(Math.PI * f) * 1.5;
      c.rotation.set(v * 3 + i, 0, v * 2);
    });
    return camPath(S, v, keys, c0);
  };
  SETS.FAB = S;
}

// ── MARGIN · Margen bruto 74,8 % ────────────────────────────────────────────────────────────────
{
  const S = mkSet(20, 50, 10);
  const HB = 6.0;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.8, HB, 2.8), new THREE.MeshStandardMaterial({ color: C.s2, transparent: true, opacity: 0.18, depthWrite: false }));
  glass.position.y = 0.12 + HB / 2;
  S.scene.add(glass);
  const ge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.8, HB, 2.8)), new THREE.LineBasicMaterial({ color: C.muted }));
  ge.position.copy(glass.position);
  S.scene.add(ge);
  const plat = box(4.6, 0.12, 4.6, std(C.s1, { roughness: 0.9 }));
  plat.position.y = 0.06;
  S.scene.add(plat);
  [25, 50, 75, 100].forEach((p) => {
    const y = 0.12 + (HB * p) / 100;
    const sq = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.86, 0.001, 2.86)), new THREE.LineBasicMaterial({ color: C.line }));
    sq.position.y = y;
    S.scene.add(sq);
    const l = labelPlane(1.4, 0.4, [{ t: p + " %", f: "m", s: 0.6, c: "--ink-subtle" }]);
    l.position.set(2.3, y, 1.4);
    S.scene.add(l);
  });
  const geo = new THREE.BoxGeometry(2.6, 1, 2.6);
  geo.translate(0, 0.5, 0);
  const fill = new THREE.Mesh(geo, MAT.hot);
  fill.position.y = 0.12;
  fill.castShadow = true;
  S.scene.add(fill);
  let fk = 0;
  mkPin(S, 314.0, 318.1, "Margen bruto · 74,8 %", "hot", () => V(0, 0.12 + HB * 0.748 * fk + 0.4, 0));
  const keys = [K(308.34, [0, 3.0, 0], -0.45, 11, 2.0), K(311.8, [0, 3.0, 0], -0.15, 12, 2.4), K(314.2, [0, 3.6, 0], 0.25, 12.5, 0.8), K(318.1, [0, 3.6, 0], 0.4, 12, 1.0)];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    fk = io3(prog(v, 312.0, 314.0));
    fill.visible = fk > 0;
    fill.scale.y = Math.max(0.001, HB * 0.748 * fk);
    return camPath(S, v, keys, c0);
  };
  SETS.MARGIN = S;
}

// ── CARDS · Cuatro tarjetas de riesgo que giran ─────────────────────────────────────────────────
{
  const S = mkSet(22, 50, 14);
  const titles = ["Pocos clientes", "La competencia", "China", "El liderazgo"];
  const HL = [325.36, 332.56, 348.64, 355.2];
  const cards = titles.map((t, i) => {
    const c = mkTarjeta("RIESGO " + (i + 1), t);
    S.scene.add(c);
    return c;
  });
  const cx = (i) => (i - 1.5) * 3.9;
  const wide = (v, a) => K(v, [0, 2.3, 0], a, 15.5, 3.2, 960);
  const focus = (v, i, a) => K(v, [cx(i), 2.6, 2.0], a, 8.6, 1.0);
  const keys = [
    K(322.2, [0, 2.6, 0], -0.25, 17, 4.2, 960), wide(325.1, 0.05), focus(326.0, 0, 0.2), focus(328.6, 0, 0.05),
    wide(332.36, -0.05), focus(333.1, 1, 0.15), focus(335.82, 1, 0.0),
    wide(348.44, 0.05), focus(349.1, 2, -0.15), focus(350.38, 2, -0.05),
    wide(355.1, -0.05), focus(355.8, 3, -0.2), focus(357.9, 3, -0.08),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    const cur = HL.reduce((a, h, i) => (v >= h - 0.05 ? i : a), -1);
    cards.forEach((cd, i) => {
      const k = out5(prog(v, 322.5 + i * 0.25, 323.3 + i * 0.25));
      cd.visible = k > 0;
      const f = i === cur ? out3(prog(v, HL[i], HL[i] + 0.6)) : 0;
      const spin = i === cur ? io3(prog(v, HL[i], HL[i] + 0.7)) * Math.PI * 2 : 0;
      const other = cur >= 0 && i !== cur ? 1 : 0;
      cd.position.set(cx(i), 2.35 + 6 * (1 - k) + 0.08 * Math.sin(v * 1.3 + i) + 0.35 * f - 0.25 * other, 2.0 * f - 0.6 * other);
      cd.rotation.set(-0.04, (1 - k) * Math.PI * 1.5 + spin + 0.1 * Math.sin(v * 0.7 + i), 0);
      cd.userData.face.material.opacity = other ? 0.55 : 1;
    });
    return camPath(S, v, keys, c0);
  };
  SETS.CARDS = S;
}

// ── COMP · La competencia: chips propios de GOOGLE y AMAZON, placas de AMD; los clientes se diversifican ─
{
  const S = mkSet(24, 60, 16, { color: C.ground, step: 1.2 }, { box: [36, 14, 36] });
  const nv = mkChip();
  nv.scale.setScalar(0.7);
  S.scene.add(nv);
  const riv = [["GOOGLE", -6.5, 1.2, 336.0], ["AMAZON", 6.5, 1.2, 336.9], ["AMD", 0, -6.0, 340.0]].map(([n, x, z, t]) => {
    const c = mkChip({ lid: C.s2, label: n });
    c.scale.setScalar(0.72);
    S.scene.add(c);
    return { c, x, z, t };
  });
  const racks = [-6, -2, 2, 6].map((x, i) => {
    const r = mkRack(5, i);
    r.position.set(x, 0, -12);
    S.scene.add(r);
    return r;
  });
  const NP = 24;
  const cables = racks.map((r, i) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: C.ink.clone() }));
    S.scene.add(l);
    return l;
  });
  const dots = [];
  for (let i = 0; i < 16; i++) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10), MAT.gold);
    S.scene.add(d);
    dots.push({ d, k: i % 4, off: rnd() });
  }
  const bez = (a, m, b, f) => V(0, 0, 0).addScaledVector(a, (1 - f) * (1 - f)).addScaledVector(m, 2 * f * (1 - f)).addScaledVector(b, f * f);
  const ends = (i, v) => {
    const a = racks[i].position.clone().add(V(0, 2.4, 0.7));
    const nvP = V(0, 0.7, 0);
    const sw = i === 0 ? io3(prog(v, 345.0, 346.4)) : i === 3 ? io3(prog(v, 345.6, 347.0)) : 0;
    const tgt = i === 0 ? V(-6.5, 0.6, 1.2) : i === 3 ? V(6.5, 0.6, 1.2) : nvP;
    const b = nvP.clone().lerp(tgt, sw);
    const m = a.clone().lerp(b, 0.5).add(V(0, 3.5, 0));
    return { a, m, b, sw };
  };
  mkPin(S, 345.4, 348.44, "Clientes que diseñan sus propios chips", "dim", V(0, 5.6, -12));
  const keys = [
    K(335.82, [0, 0.8, 0], 0.0, 9, 4.5), K(336.7, [0, 0.8, 0.5], 0.05, 12, 5.0, 1080), K(339.8, [0, 1.0, -1.5], 0.12, 13, 6, 1080),
    K(342.4, [0, 1.0, -2], -0.1, 17, 7.5, 960), K(343.4, [0, 1.6, -5], 0.25, 21, 9, 960), K(348.44, [0, 1.6, -5], 0.45, 21, 9.5, 960),
  ];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    nv.rotation.y = 0.4 + v * 0.3;
    nv.position.y = 0.3;
    riv.forEach(({ c, x, z, t }) => {
      const k = out5(prog(v, t, t + 0.7));
      c.visible = k > 0;
      c.position.set(x, lerp(-2.5, 0.3, k) + 0.05 * Math.sin(v * 2 + x), z);
      c.rotation.y = -0.3 + (1 - k) * 3 + 0.1 * Math.sin(v * 0.6 + x);
    });
    const rk = (i) => out3(prog(v, 342.7 + i * 0.15, 343.3 + i * 0.15));
    racks.forEach((r, i) => {
      r.visible = rk(i) > 0;
      r.position.y = lerp(-5, 0, rk(i));
    });
    cables.forEach((l, i) => {
      const k = prog(v, 343.2 + i * 0.15, 344.0 + i * 0.15);
      l.visible = k > 0;
      const { a, m, b, sw } = ends(i, v);
      const arr = l.geometry.attributes.position.array;
      for (let j = 0; j < NP; j++) {
        const p = bez(a, m, b, (j / (NP - 1)) * k);
        arr[j * 3] = p.x; arr[j * 3 + 1] = p.y; arr[j * 3 + 2] = p.z;
      }
      l.geometry.attributes.position.needsUpdate = true;
      l.geometry.computeBoundingSphere();
      l.material.color.copy(C.ink).lerp(C.subtle, sw);
    });
    dots.forEach(({ d, k, off }) => {
      const on = v > 344.2;
      d.visible = on;
      if (!on) return;
      const f = (((v - 344.2) * 0.5 + off) % 1 + 1) % 1;
      const { a, m, b } = ends(k, v);
      d.position.copy(bez(a, m, b, f));
      d.rotation.set(v * 3, 0, v * 2);
    });
    return camPath(S, v, keys, c0);
  };
  SETS.COMP = S;
}

// ── CHAIR · El liderazgo: la silla queda vacía y vuelve a ocuparse (12/11 → 23/11/2026), investigación abierta (sin caras) ─────────────────
{
  const S = mkSet(14, 40, 8, { color: C.ground, step: 0 }, { box: [20, 10, 20], opacity: 0.3 });
  S.scene.children[0].intensity = 0.35;
  S.scene.userData.key.intensity = 0.5;
  const spot = new THREE.SpotLight(C.ink, 4.2, 0, 0.42, 0.55, 0);
  spot.position.set(0, 12, 2.5);
  spot.target.position.set(0, 0, 0.4);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  S.scene.add(spot, spot.target);
  const chair = mkChair();
  S.scene.add(chair);
  const date = labelPlane(5.0, 1.2, [{ t: "12/11 → 23/11/2026", f: "m", s: 0.56, c: "--ink", ls: 6 }], { border: "--line" });
  date.rotation.x = -Math.PI / 2;
  date.position.set(0, 0.02, 3.4);
  S.scene.add(date);
  const ceo = labelPlane(8.4, 1.0, [{ t: "INVESTIGACIÓN INTERNA · ABIERTA", f: "m", s: 0.46, c: "--ink", ls: 5 }], { border: "--line" });
  ceo.rotation.x = -Math.PI / 2;
  ceo.position.set(0, 0.02, 5.0);
  S.scene.add(ceo);
  const keys = [K(357.9, [0, 1.6, 0], 0.65, 9, 3.0), K(361.0, [0, 1.6, 0], 0.3, 8, 2.4), K(364.6, [0, 1.4, 0.8], 0.05, 9, 3.6), K(365.6, [0, 0.6, 2.8], -0.12, 9.5, 6.4), K(368.9, [0, 0.6, 2.8], -0.32, 10, 6.8)];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    chair.rotation.y = 0.5 + 0.35 * Math.sin(v * 0.45);
    spot.intensity = lerp(1.6, 4.8, out5(prog(v, 362.4, 363.1))); // vuelve a encenderse cuando lo restituyen
    const dk = out5(prog(v, 358.3, 358.9));
    date.visible = dk > 0;
    date.scale.setScalar(Math.max(0.001, lerp(1.4, 1, dk)));
    date.material.opacity = dk;
    const ck = out5(prog(v, 365.1, 365.7));
    ceo.visible = ck > 0;
    ceo.material.opacity = ck;
    return camPath(S, v, keys, c0);
  };
  SETS.CHAIR = S;
}

// ── ARROW · La acción, por debajo de hace un año (línea que baja, azul, sin cifras) ───────────────
{
  const S = mkSet(20, 50, 12, { color: C.ground, step: 0 });
  const wall = new THREE.GridHelper(30, 30, C.line, C.line);
  wall.rotation.x = Math.PI / 2;
  wall.position.set(0, 3, -1.4);
  S.scene.add(wall);
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const f = i / 39;
    pts.push(V(0.5 + 10 * f, 3.4 - 2.8 * Math.pow(f, 1.15) + 0.35 * Math.sin(i * 1.7) * (1 - f * 0.5) + 0.2 * Math.sin(i * 0.6 + 1), 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const SEG = 200, RAD = 6;
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, SEG, 0.1, RAD, false), MAT.blue);
  tube.castShadow = true;
  S.scene.add(tube);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 8), MAT.blue);
  S.scene.add(head);
  const total = SEG * RAD * 6;
  const up = V(0, 1, 0);
  const keys = [K(368.9, [2.6, 2.2, 0], 0.25, 10, 1.0, 1330), K(371.6, [5.2, 1.9, 0], -0.05, 14.5, 1.4, 1380), K(374.56, [5.2, 1.9, 0], -0.2, 15.5, 1.8, 1380)];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    const k = Math.max(0.002, io3(prog(v, 369.2, 371.6)));
    tube.geometry.setDrawRange(0, Math.floor(total * k / 6) * 6);
    const p = curve.getPointAt(k), t = curve.getTangentAt(k);
    head.position.copy(p).addScaledVector(t, 0.35);
    head.quaternion.setFromUnitVectors(up, t);
    return camPath(S, v, keys, c0);
  };
  SETS.ARROW = S;
}

// ── TRIO · En resumen: chips, sistemas y software ────────────────────────────────────────────────
{
  const S = mkSet(22, 55, 14);
  const xs = [-5, 0, 5];
  const labels = ["CHIPS", "SISTEMAS", "SOFTWARE"];
  xs.forEach((x, i) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 1.0, 8), MAT.s1);
    p.position.set(x, 0.5, 0);
    p.castShadow = p.receiveShadow = true;
    S.scene.add(p);
    const l = labelPlane(2.6, 0.5, [{ t: labels[i], f: "m", s: 0.62, c: "--ink", ls: 6 }]);
    l.position.set(x, 0.5, 1.92);
    S.scene.add(l);
  });
  const chip = mkChip();
  chip.scale.setScalar(0.5);
  const rack = mkRack(4, 1);
  rack.scale.setScalar(0.75);
  const code = mkCode(7, null);
  code.scale.setScalar(0.55);
  const items = [chip, rack, code];
  items.forEach((o) => S.scene.add(o));
  const T0 = [377.1, 377.8, 378.7];
  const keys = [K(374.56, [0, 1.8, 0], -0.2, 15, 4.0, 960), K(376.9, [-3, 1.8, 0], -0.1, 12, 3.0, 960), K(379.4, [2, 1.8, 0], 0.12, 12, 3.0, 960), K(381.6, [0, 1.8, 0], 0.22, 15, 3.6, 960)];
  S.draw = (v, c0) => {
    S.P.uTime.value = v;
    items.forEach((o, i) => {
      const k = out5(prog(v, T0[i], T0[i] + 0.6));
      o.visible = k > 0;
      o.position.set(xs[i], 1.0 + 3 * (1 - k) + (i === 0 ? 0.6 + 0.1 * Math.sin(v * 1.6) : 0), 0);
      o.rotation.y = (i === 0 ? v * 0.5 : 0.35 * Math.sin(v * 0.5 + i)) + (1 - k) * 3;
    });
    return camPath(S, v, keys, c0);
  };
  SETS.TRIO = S;
}

// ── PLATE · Placas de capítulo: el número se arma con cubos que vuelan ───────────────────────────
{
  const S = mkSet(20, 55, 12, { color: C.ground, step: 1.0 });
  const vg = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  const imDim = new THREE.InstancedMesh(vg, std(C.subtle, { roughness: 0.5 }), 64);
  const imHot = new THREE.InstancedMesh(vg, MAT.hot, 64);
  [imDim, imHot].forEach((m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; S.scene.add(m); });
  const dm = new THREE.Object3D();
  const SPC = 0.56;
  const plans = TIEMPOS.TITLES.map(([, , n]) => {
    const cells = [];
    if (n === "▲") {
      const g = glyphCells("▲", 0);
      g.cells.forEach(([x, y]) => cells.push({ x, y, hot: true }));
      cells.w = g.w;
    } else {
      glyphCells(n[0], 0).cells.forEach(([x, y]) => cells.push({ x, y, hot: false }));
      glyphCells(n[1], 6).cells.forEach(([x, y]) => cells.push({ x, y, hot: true }));
      cells.w = 11;
    }
    return cells.map((c) => ({
      ...c,
      to: V((c.x - (cells.w - 1) / 2) * SPC, 0.35 + c.y * SPC, 0),
      from: V((rnd() - 0.5) * 26, 6 + rnd() * 10, -8 + (rnd() - 0.5) * 14),
      d: 0.025 * c.x + rnd() * 0.12,
      rx: (rnd() - 0.5) * 8, ry: (rnd() - 0.5) * 8,
    }));
  });
  S.drawPlate = (lt, k, t) => {
    S.P.uTime.value = t;
    let nd = 0, nh = 0;
    plans[k].forEach((c) => {
      const e = out5(prog(lt, 0.05 + c.d, 0.85 + c.d));
      dm.position.copy(c.from).lerp(c.to, e);
      dm.position.y += 0.06 * Math.sin(t * 2 + c.x * 0.6) * e;
      dm.rotation.set(c.rx * (1 - e), c.ry * (1 - e), 0);
      dm.scale.setScalar(e > 0 ? 1 : 0.001);
      dm.updateMatrix();
      if (c.hot) imHot.setMatrixAt(nh++, dm.matrix);
      else imDim.setMatrixAt(nd++, dm.matrix);
    });
    imDim.count = nd;
    imHot.count = nh;
    imDim.instanceMatrix.needsUpdate = imHot.instanceMatrix.needsUpdate = true;
    const tgt = V(0, 2.1, 0);
    const ang = lerp(-0.5, 0.22, io3(prog(lt, 0, TIEMPOS.GAP)));
    let pos = V(Math.sin(ang) * 10.5, 2.1 + 1.6, Math.cos(ang) * 10.5);
    pos = pushed(pos, tgt, kick(lt, 0, 0.3));
    aim(S.cam, pos, tgt, 34, 600, 520);
    return S.cam;
  };
  SETS.PLATE = S;
}
