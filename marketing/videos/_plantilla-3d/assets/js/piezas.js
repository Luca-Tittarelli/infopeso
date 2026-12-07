// piezas.js — biblioteca de piezas 3D low-poly de Infopeso (requiere motor3d.js).
// Cada pieza es una función PZ.nombre(opciones) que devuelve { grupo, update(t), …extras }:
//   · grupo: THREE.Group libre para ubicarlo (grupo.position / rotation / scale) y sumarlo a la escena.
//   · update(t): anima la pieza con el tiempo ABSOLUTO de la timeline (llamalo desde set.draw).
//   · Los tiempos de las opciones (t0, entra, cae, focos…) también son absolutos, en segundos.
// Genéricas: ningún texto ni cifra adentro; todo entra por parámetros. Colores: solo tokens (C.*, MAT.*).
// Catálogo con firmas y ejemplos: README.md de la plantilla.
const PZ = {};

// Helper: grupo exterior (lo ubica quien usa la pieza) + interior (lo anima la pieza).
const _dos = () => { const g = new THREE.Group(), a = new THREE.Group(); g.add(a); return [g, a]; };
const _pop = (obj, k) => { obj.visible = k > 0.002; obj.scale.setScalar(Math.max(0.002, k)); };
const _mundo = (obj, v) => (obj.updateWorldMatrix(true, false), obj.localToWorld(v)); // punto local → mundo (para pins)

// ══ CHIP ═══════════════════════════════════════════════════════════════════════════════════════
// PZ.chip({ tapa, etiqueta, nucleoCaliente, entra, sale, giro, flota, alto })
//   tapa: color de la tapa (C.muted; C.s2 para «otro chip») · etiqueta: texto grabado (mono) o null
//   entra/sale: tiempo de aparición/salida (null = siempre) · giro: rad/s · flota: amplitud · alto: altura de vuelo
PZ.chip = ({ tapa = C.muted, etiqueta = null, nucleoCaliente = false, entra = null, sale = null, giro = 0.42, flota = 0.12, alto = 1.7 } = {}) => {
  const [g, a] = _dos();
  const chip = new THREE.Group();
  chip.add(box(5, 0.26, 5, std(C.s2, { roughness: 0.8 })));
  const lidM = std(tapa, { metalness: 0.65, roughness: 0.32, flatShading: false });
  const l = box(3.5, 0.32, 3.5, lidM);
  l.position.y = 0.29;
  chip.add(l);
  const dieM = nucleoCaliente ? MAT.hot : std(C.s1, { roughness: 0.4 });
  const die = box(2.1, 0.05, 2.1, dieM);
  die.position.y = 0.47;
  chip.add(die);
  const dieEdge = new THREE.LineSegments(new THREE.EdgesGeometry(die.geometry), new THREE.LineBasicMaterial({ color: C.subtle }));
  dieEdge.position.y = 0.47;
  chip.add(dieEdge);
  if (!etiqueta) {
    const gl = [];
    for (let k = 1; k < 6; k++) { const c = -1.05 + k * 0.35; gl.push(c, 0.5, -1.05, c, 0.5, 1.05, -1.05, 0.5, c, 1.05, 0.5, c); }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute("position", new THREE.Float32BufferAttribute(gl, 3));
    chip.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: C.line })));
  }
  for (let s = 0; s < 4; s++)
    for (let k = 0; k < 14; k++) {
      const m = box(0.16, 0.08, 0.34, MAT.subtle);
      const o = -2.15 + k * 0.33, an = (s * Math.PI) / 2;
      m.position.set(Math.cos(an) * 2.6 - Math.sin(an) * o, -0.06, Math.sin(an) * 2.6 + Math.cos(an) * o);
      m.rotation.y = -an + Math.PI / 2;
      chip.add(m);
    }
  for (let k = 0; k < 20; k++) {
    const m = box(0.22, 0.16, 0.14, MAT.ink);
    const s = k % 4, o = -1.6 + Math.floor(k / 4) * 0.8, an = (s * Math.PI) / 2;
    m.position.set(Math.cos(an) * 2.1 - Math.sin(an) * o, 0.21, Math.sin(an) * 2.1 + Math.cos(an) * o);
    m.rotation.y = -an;
    chip.add(m);
  }
  shadowed(chip);
  if (etiqueta) {
    const p = labelPlane(3.3, 1.1, [{ t: etiqueta, f: "m", s: 0.5, c: "--ink", ls: 6 }]);
    p.rotation.x = -Math.PI / 2;
    p.position.y = 0.52;
    chip.add(p);
  }
  a.add(chip);
  const update = (t) => {
    const kin = entra === null ? 1 : out5(prog(t, entra, entra + 0.6));
    const kout = sale === null ? 1 : 1 - in2(prog(t, sale, sale + 0.35));
    _pop(a, kin * kout);
    a.position.y = alto + flota * Math.sin(t * 1.6);
    a.rotation.set(flota ? 0.32 + 0.05 * Math.sin(t * 1.1) : 0, 0.55 + t * giro + (1 - kin) * 3, flota ? 0.08 * Math.sin(t * 0.8) : 0);
  };
  return { grupo: g, update, lidM, dieM };
};

// ══ PISTAS DE CIRCUITO (debajo del chip) ═══════════════════════════════════════════════════════
// PZ.pistas({ alcance, brillo }) → update(t, brillo?) · pulsos naranjas que corren hacia afuera (shader por tiempo)
PZ.pistas = ({ alcance = 9, brillo = 1 } = {}) => {
  const U = { uTime: { value: 0 }, uGlow: { value: brillo }, uBase: { value: C.line.clone().lerp(C.subtle, 0.25) }, uHot: { value: C.signal }, uGround: { value: C.s1 } };
  const P = [], AU = [], AO = [], IDX = [];
  const addSeg = (x0, z0, x1, z1, w, u0, off) => {
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = (-uz * w) / 2, nz = (ux * w) / 2;
    const ax = x0 - (ux * w) / 2, az = z0 - (uz * w) / 2, bx = x1 + (ux * w) / 2, bz = z1 + (uz * w) / 2;
    const b = P.length / 3;
    P.push(ax + nx, 0.012, az + nz, ax - nx, 0.012, az - nz, bx + nx, 0.012, bz + nz, bx - nx, 0.012, bz - nz);
    AU.push(u0, u0, u0 + L, u0 + L);
    AO.push(off, off, off, off);
    IDX.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    return u0 + L;
  };
  for (let side = 0; side < 4; side++) {
    const ang = (side * Math.PI) / 2, ca = Math.cos(ang), sa = Math.sin(ang);
    const rot = (x, z) => [x * ca - z * sa, x * sa + z * ca];
    for (let k = 0; k < 9; k++) {
      const o = -2.4 + k * 0.6;
      const d1 = 2.9 + rnd() * 1.6, sh = (rnd() - 0.5) * 2.6, d3 = d1 + 2 + rnd() * alcance;
      const pts = [[2.8, o], [d1, o], [d1 + Math.abs(sh), o + sh], [d3, o + sh]].map(([x, z]) => rot(x, z));
      const off = rnd();
      let u = 0;
      for (let j = 0; j < 3; j++) u = addSeg(pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1], 0.1, u, off);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("aU", new THREE.Float32BufferAttribute(AU, 1));
  geo.setAttribute("aOff", new THREE.Float32BufferAttribute(AO, 1));
  geo.setIndex(IDX);
  const m = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `attribute float aU; attribute float aOff; varying float vU; varying float vOff; varying float vD;
      void main(){ vU = aU; vOff = aOff; vD = length(position.xz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime, uGlow; uniform vec3 uBase, uHot, uGround; varying float vU; varying float vOff; varying float vD;
      void main(){ float f = fract(vU * 0.11 - uTime * 0.8 + vOff); float p = smoothstep(0.0, 0.04, f) * (1.0 - smoothstep(0.04, 0.2, f));
        vec3 c = mix(uBase, uHot, p * uGlow); c = mix(c, uGround, smoothstep(7.0, 15.0, vD)); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.Group();
  const zocalo = box(5.6, 0.08, 5.6, std(C.s2, { roughness: 0.9 }));
  zocalo.position.y = 0.04;
  zocalo.receiveShadow = true;
  g.add(new THREE.Mesh(geo, m), zocalo);
  return { grupo: g, update: (t, b) => { U.uTime.value = t; if (b !== undefined) U.uGlow.value = b; } };
};

// ══ COLUMNAS / BARRAS EXTRUIDAS ════════════════════════════════════════════════════════════════
// PZ.columnas({ valores, altoMax, ancho, sep, materiales, contorno, forma, t0, dur, escalon, base })
//   valores: [n…] (la más alta mide altoMax) · materiales: ["subtle", "hot"] por índice (por defecto la última naranja)
//   contorno: [índices] que se dibujan como contorno punteado naranja (pronóstico / estimado)
//   forma: "redondeada" | "caja" · t0: empieza a crecer la primera · escalon: demora entre columnas
//   extras: tope(i, t) → Vector3 (para pins), valor(i, t) → valor actual (para contadores), k(i, t) → 0…1
PZ.columnas = ({ valores = [1, 2], altoMax = 7, ancho = 2.6, sep = 1.4, materiales = null, contorno = [], forma = "redondeada", t0 = 0, dur = 1.6, escalon = 0.6, base = true } = {}) => {
  const [g, a] = _dos();
  const n = valores.length, max = Math.max(...valores);
  const x = (i) => (i - (n - 1) / 2) * (ancho + sep);
  let geo;
  if (forma === "caja") {
    geo = new THREE.BoxGeometry(ancho, 1, ancho);
    geo.translate(0, 0.5, 0);
  } else {
    const s = new THREE.Shape(), h = ancho / 2, r = Math.min(0.35, h * 0.3);
    s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r); s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h);
    s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h);
    geo = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 4 });
    geo.rotateX(-Math.PI / 2);
  }
  const y0 = base ? 0.12 : 0;
  if (base) {
    const plat = box(n * (ancho + sep) + sep, 0.12, ancho + 1.4, std(C.s1, { roughness: 0.9 }));
    plat.position.y = 0.06;
    plat.receiveShadow = true;
    a.add(plat);
  }
  const cols = valores.map((v, i) => {
    let m;
    if (contorno.includes(i)) {
      m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: C.signal, transparent: true, opacity: 0.08, roughness: 0.6, depthWrite: false }));
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineDashedMaterial({ color: C.signal, dashSize: 0.25, gapSize: 0.15, transparent: true }));
      e.computeLineDistances();
      m.add(e);
    } else {
      m = new THREE.Mesh(geo, mat(materiales ? materiales[i] : i === n - 1 ? "hot" : "subtle"));
      m.castShadow = m.receiveShadow = true;
    }
    m.position.set(x(i), y0, 0);
    a.add(m);
    return { m, h: (altoMax * v) / max, v };
  });
  const k = (i, t) => io3(prog(t, t0 + i * escalon, t0 + i * escalon + dur));
  const update = (t) => cols.forEach((c, i) => {
    const kk = k(i, t);
    c.m.visible = kk > 0;
    c.m.scale.y = Math.max(0.001, c.h * kk);
  });
  const tope = (i, t) => _mundo(a, V(x(i), y0 + cols[i].h * k(i, t) + 0.5, 0));
  return { grupo: g, update, tope, valor: (i, t) => valores[i] * k(i, t), k, x };
};

// ══ GRILLA DE CUBOS QUE SE DAN VUELTA (porcentaje) ═════════════════════════════════════════════
// PZ.grilla({ total, columnas, encendidas, t0, dur, ola, tam, sep })
//   encendidas: cuántos se dan vuelta (cara naranja) · dur: lo que tarda la ola diagonal completa
//   update(t) devuelve cuántos ya se dieron vuelta (para el contador 2D) · conteo(t) igual sin animar
PZ.grilla = ({ total = 100, columnas = 10, encendidas = 50, t0 = 0, dur = 1.6, ola = true, tam = 0.96, sep = 1.12 } = {}) => {
  const [g, a] = _dos();
  const filas = Math.ceil(total / columnas);
  const geo = new THREE.BoxGeometry(tam, 0.3, tam);
  const sideM = std(C.s2, { roughness: 0.7 }), topM = std(C.subtle, { roughness: 0.6 }), botM = std(C.signal, { roughness: 0.45, emissive: C.signal, emissiveIntensity: 0.1 });
  const tiles = [];
  for (let i = 0; i < total; i++) {
    const r = Math.floor(i / columnas), c = i % columnas;
    const m = new THREE.Mesh(geo, [sideM, sideM, topM, botM, sideM, sideM]);
    m.castShadow = m.receiveShadow = true;
    m.position.set((c - (columnas - 1) / 2) * sep, 0.15, (r - (filas - 1) / 2) * sep);
    a.add(m);
    tiles.push({ m, flips: i < encendidas, s: t0 + ((r + c) / Math.max(1, filas + columnas - 2)) * dur + (i % 3) * 0.04, d: Math.hypot(c - (columnas - 1) / 2, r - (filas - 1) / 2) });
  }
  const conteo = (t) => tiles.reduce((n, o) => n + (o.flips && out3(prog(t, o.s, o.s + 0.5)) >= 0.5 ? 1 : 0), 0);
  const update = (t) => {
    let n = 0;
    tiles.forEach(({ m, flips, s, d }) => {
      const k = flips ? out3(prog(t, s, s + 0.5)) : 0;
      if (flips && k >= 0.5) n++;
      m.position.y = 0.15 + Math.sin(Math.PI * k) * 0.9 + (ola ? 0.1 * Math.sin(t * 3.2 - d * 0.9) * prog(t, t0 + dur + 0.5, t0 + dur + 1.0) : 0);
      m.rotation.x = Math.PI * k;
    });
    return n;
  };
  return { grupo: g, update, conteo, ancho: columnas * sep, fondo: filas * sep };
};

// ══ BILLETE QUE SE PARTE (a | b) ═══════════════════════════════════════════════════════════════
// PZ.billete({ parte, ancho, alto, entra, t0, dur })
//   parte: fracción de la parte A (izquierda, se vuelve naranja) · entra: tiempo en que llega de frente (null = ya está)
//   t0: momento del corte · extras: split(sp) manual, puntoA(dy), puntoB(dy) → Vector3 mundo (para pins)
PZ.billete = ({ parte = 0.5, ancho = 6.4, alto = 2.8, entra = null, t0 = 1, dur = 0.7 } = {}) => {
  const [g, a] = _dos();
  const BW = ancho, BH = alto, WA = BW * parte, WB = BW * (1 - parte);
  const bill = new THREE.Group(), A = new THREE.Group(), B = new THREE.Group();
  const bodyA = std(C.s2, { roughness: 0.75, flatShading: false }), bodyB = std(C.s2, { roughness: 0.75, flatShading: false, transparent: true });
  const lineA = new THREE.LineBasicMaterial({ color: C.subtle.clone() }), lineB = new THREE.LineBasicMaterial({ color: C.subtle.clone(), transparent: true });
  const mkPiece = (grp, w, body, lm, left) => {
    const m = box(w, 0.05, BH, body);
    m.castShadow = true;
    grp.add(m);
    const ins = 0.2, hw = w / 2, hh = BH / 2 - ins;
    const xo = left ? -hw + ins : hw - ins, xc = left ? hw : -hw;
    for (const y of [0.032, -0.032]) grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(xc, y, -hh), V(xo, y, -hh), V(xo, y, hh), V(xc, y, hh)]), lm));
  };
  mkPiece(A, WA, bodyA, lineA, true);
  mkPiece(B, WB, bodyB, lineB, false);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.min(0.72, WA * 0.3), 0.045, 6, 40), std(C.subtle, { metalness: 0.3 }));
  ring.position.set(-0.1, 0.035, 0);
  ring.rotation.x = Math.PI / 2;
  A.add(ring);
  const corner = std(C.subtle, { metalness: 0.3 });
  [[0.75, 0.8], [0.75, -0.8]].forEach(([x, z]) => { const c = box(0.5, 0.06, 0.34, corner); c.position.set(Math.min(x, WB / 2 - 0.35), 0.01, z); B.add(c); });
  const cutLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(-BW / 2 + WA, 0.034, -BH / 2), V(-BW / 2 + WA, 0.034, BH / 2)]), new THREE.LineDashedMaterial({ color: C.muted, dashSize: 0.14, gapSize: 0.1, transparent: true }));
  cutLine.computeLineDistances();
  bill.add(A, B, cutLine);
  a.add(bill);
  const sC = C.s2.clone();
  bodyA.emissive = new THREE.Color();
  const split = (sp) => {
    A.position.set(-BW / 2 + WA / 2 - 0.45 * sp, 0.25 * sp, 0);
    A.rotation.set(0, 0, 0.06 * sp);
    B.position.set(BW / 2 - WB / 2 + 1.5 * sp, -0.5 * sp, 0.35 * sp);
    B.rotation.set(0.25 * sp, 0.2 * sp, -0.35 * sp);
    cutLine.material.opacity = 1 - clamp01(sp * 4);
    bodyA.color.copy(sC).lerp(C.signal, 0.85 * sp);
    bodyA.emissive.copy(C.signal).multiplyScalar(0.12 * sp);
    lineA.color.copy(C.subtle).lerp(C.ink, sp);
    bodyB.opacity = 1 - 0.55 * sp;
    lineB.opacity = 1 - 0.55 * sp;
  };
  split(0);
  const update = (t) => {
    const e = entra === null ? 1 : out3(prog(t, entra, entra + 0.8));
    a.position.set(0, lerp(0.5, 2.4, e) + 0.12 * Math.sin(t * 1.7), lerp(-7, 0, e));
    a.rotation.set(1.18 + 0.05 * Math.sin(t * 1.3), lerp(1.4, 0.12, e) + 0.05 * Math.sin(t * 0.9), 0.03 * Math.sin(t * 1.1));
    split(out3(prog(t, t0, t0 + dur)));
  };
  const puntoA = (dy = 1.9) => A.getWorldPosition(V(0, 0, 0)).add(V(0, dy, 0));
  const puntoB = (dy = -1.4) => B.getWorldPosition(V(0, 0, 0)).add(V(0, dy, 0));
  return { grupo: g, update, split, A, B, puntoA, puntoB };
};

// ══ PILA DE ORO + PALA ═════════════════════════════════════════════════════════════════════════
// PZ.oro({ piezas, radio, alto, pala, chispas, brillo }) · la pala flota y gira sobre la pila; chispas que caen
//   extras: pila, pala (grupos). Sueltos: PZ.pala(), PZ.pila({ piezas, radio, alto, material }), PZ.sueloRugoso(scene)
const _shovelM = { handle: std(C.subtle, { roughness: 0.6 }), blade: std(C.ink, { metalness: 0.7, roughness: 0.28 }), collar: std(C.muted, { metalness: 0.5, roughness: 0.35 }) };
PZ.pala = () => {
  const s = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 7), _shovelM.handle);
  h.position.y = 1.0;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.75, 7), _shovelM.handle);
  grip.rotation.z = Math.PI / 2;
  grip.position.y = 2.75;
  const gl = box(0.08, 0.36, 0.08, _shovelM.handle);
  gl.position.set(-0.33, 2.58, 0);
  const gr = gl.clone();
  gr.position.x = 0.33;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.42, 7), _shovelM.collar);
  collar.position.y = -0.7;
  const sh = new THREE.Shape();
  sh.moveTo(-0.55, 0); sh.lineTo(0.55, 0); sh.lineTo(0.58, -0.95); sh.lineTo(0, -1.55); sh.lineTo(-0.58, -0.95); sh.lineTo(-0.55, 0);
  const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false });
  bg.translate(0, 0, -0.035);
  const blade = new THREE.Mesh(bg, _shovelM.blade);
  blade.position.y = -0.88;
  [h, grip, gl, gr, collar, blade].forEach((m) => s.add(m));
  return shadowed(s);
};
PZ.pila = ({ piezas = 80, radio = 2.6, alto = 1.3, material = MAT.gold } = {}) => {
  const pile = new THREE.Group();
  for (let i = 0; i < piezas; i++) {
    const r = 0.18 + rnd() * 0.3;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), material);
    const rho = radio * Math.sqrt(rnd()), an = rnd() * Math.PI * 2;
    m.position.set(Math.cos(an) * rho, Math.max(0, (1 - rho / radio) * alto * Math.sqrt(rnd())) + r * 0.5, Math.sin(an) * rho);
    m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    pile.add(m);
  }
  return shadowed(pile);
};
PZ.sueloRugoso = (scene) => {
  const geo = new THREE.PlaneGeometry(150, 150, 75, 75);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, (rnd() - 0.5) * 0.35 * Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / 4));
  const ng = geo.toNonIndexed();
  ng.computeVertexNormals();
  const f = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ color: C.s2, roughness: 1, flatShading: true }));
  f.receiveShadow = true;
  scene.add(f);
  return f;
};
PZ.oro = ({ piezas = 80, radio = 2.6, alto = 1.3, pala = true, chispas = true, brillo = true } = {}) => {
  const [g, a] = _dos();
  const pila = PZ.pila({ piezas, radio, alto });
  a.add(pila);
  const pl = pala ? PZ.pala() : null;
  if (pl) a.add(pl);
  const U = chispas ? particles(a, { n: 90, box: [radio * 3.4, 9, radio * 2.3], color: C.signal, opacity: 0.85, size: 7, speed: 0.9, dir: -1, y0: 0 }) : null;
  const update = (t) => {
    if (U) U.uTime.value = t;
    if (brillo) MAT.gold.emissiveIntensity = 0.08 + 0.06 * Math.sin(t * 4.0);
    if (pl) {
      pl.position.set(0, alto + 1.8 + 0.15 * Math.sin(t * 1.8), 0);
      pl.rotation.set(0.12, t * 1.1, 0.18 + 0.05 * Math.sin(t));
    }
  };
  return { grupo: g, update, pila, pala: pl };
};

// ══ RACKS / SERVIDORES ═════════════════════════════════════════════════════════════════════════
// PZ.racks({ filas, columnas, unidades, sepX, sepZ, apilar, encender, tambalear, apagar })
//   apilar:    { t0, paso } las unidades caen y se apilan (null = ya armados)
//   encender:  { t0, color: "hot" | "ink", cuales: (i) => bool }  LEDs encendidos (por defecto todos)
//   tambalear: { t0, amp }  los racks se mecen (riesgo, inestabilidad)
//   apagar:    { t0, paso, cuales: (i) => bool }  los LEDs se apagan de arriba hacia abajo
//   extras: racks [{ g, units }], centro(i) → Vector3 mundo arriba del rack i. Sueltos: PZ.rack(n, k0), PZ.setLeds(unidad, tipo, k)
const _unitGeo = new THREE.BoxGeometry(1.5, 0.84, 1.3), _faceGeo = new THREE.BoxGeometry(1.34, 0.66, 0.04);
const _ledGeo = new THREE.BoxGeometry(0.86, 0.07, 0.05), _dotGeo = new THREE.BoxGeometry(0.12, 0.08, 0.05);
const _unitBodyM = std(C.s1, { roughness: 0.6, metalness: 0.25 }), _unitFaceM = std(C.s2, { roughness: 0.5, metalness: 0.2 });
const LED = {
  hot: [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: C.signal.clone() })),
  cool: [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: C.subtle.clone() })),
  ink: [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: C.ink.clone() })),
  off: new THREE.MeshBasicMaterial({ color: C.s2 }),
};
alCuadro((t) => { // parpadeo de LEDs: depende solo de t
  LED.hot.forEach((m, i) => m.color.copy(C.signal).multiplyScalar(0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * (5 + i * 1.7) + i * 2))));
  LED.cool.forEach((m, i) => m.color.copy(C.subtle).multiplyScalar(0.7 + 0.3 * (0.5 + 0.5 * Math.sin(t * (4 + i * 1.3) + i))));
  LED.ink.forEach((m, i) => m.color.copy(C.ink).multiplyScalar(0.75 + 0.25 * (0.5 + 0.5 * Math.sin(t * (4.6 + i * 1.1) + i * 3))));
  MAT.gold.emissiveIntensity = 0.08; // PZ.oro lo vuelve a subir en su update si está en cuadro
});
PZ.unidad = (k = 0) => {
  const u = new THREE.Group();
  const body = new THREE.Mesh(_unitGeo, _unitBodyM);
  const f = new THREE.Mesh(_faceGeo, _unitFaceM);
  f.position.z = 0.66;
  const l = new THREE.Mesh(_ledGeo, LED.cool[k % 3]);
  l.position.set(-0.12, 0.15, 0.69);
  const d = new THREE.Mesh(_dotGeo, LED.cool[(k + 1) % 3]);
  d.position.set(0.5, -0.16, 0.69);
  u.add(body, f, l, d);
  [body, f].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  u.userData.leds = [l, d];
  return u;
};
PZ.setLeds = (unit, kind, k = 0) => unit.userData.leds.forEach((l, j) => (l.material = kind === "off" ? LED.off : LED[kind][(k + j) % 3]));
PZ.rack = (n = 6, k0 = 0) => {
  const g = new THREE.Group();
  const units = [];
  for (let u = 0; u < n; u++) {
    const un = PZ.unidad(k0 + u);
    un.position.y = 0.42 + u * 0.86;
    g.add(un);
    units.push(un);
  }
  g.userData.units = units;
  return g;
};
PZ.racks = ({ filas = 1, columnas = 4, unidades = 6, sepX = 2.4, sepZ = 2.4, apilar = null, encender = null, tambalear = null, apagar = null } = {}) => {
  const [g, a] = _dos();
  const racks = [];
  for (let r = 0; r < filas; r++)
    for (let c = 0; c < columnas; c++) {
      const i = r * columnas + c;
      const rk = PZ.rack(unidades, i);
      rk.position.set((c - (columnas - 1) / 2) * sepX, 0, (r - (filas - 1) / 2) * sepZ);
      a.add(rk);
      racks.push({ g: rk, units: rk.userData.units, order: (filas - 1 - r) * columnas + c });
    }
  const update = (t) => {
    const amp = tambalear ? (tambalear.amp || 0.055) * io3(prog(t, tambalear.t0, tambalear.t0 + 1.4)) : 0;
    racks.forEach(({ g: rk, units, order }, i) => {
      rk.rotation.z = amp * Math.sin(t * 7.2 + i * 1.3);
      rk.rotation.x = amp * 0.5 * Math.sin(t * 5.1 + i * 2.1);
      units.forEach((un, u) => {
        if (apilar) {
          const s = apilar.t0 + order * (apilar.paso || 0.07) + u * 0.06;
          const k = prog(t, s, s + 0.34);
          un.visible = k > 0;
          un.position.y = 0.42 + u * 0.86 + 3.2 * (1 - in2(k));
        }
        let kind = "cool";
        if (encender && t >= encender.t0 + order * 0.02 && (!encender.cuales || encender.cuales(i))) kind = encender.color || "hot";
        if (apagar && (!apagar.cuales || apagar.cuales(i)) && t >= apagar.t0 + (i * units.length + (units.length - 1 - u)) * (apagar.paso || 0.08)) kind = "off";
        PZ.setLeds(un, kind, u + i);
      });
    });
  };
  const centro = (i) => _mundo(racks[i].g, V(0, unidades * 0.86 + 0.6, 0));
  return { grupo: g, update, racks, centro };
};

// ══ JOYSTICK ═══════════════════════════════════════════════════════════════════════════════════
// PZ.joystick({ cae, sale, giro }) · cae: tiempo en que cae desde arriba y se clava (null = ya está) · sale: se achica girando
PZ.joystick = ({ cae = null, sale = null, giro = true } = {}) => {
  const [g, a] = _dos();
  const mats = [std(C.s2, { roughness: 0.7 }), std(C.subtle, { roughness: 0.5, metalness: 0.2 }), std(C.muted, { roughness: 0.4 }), std(C.ink, { roughness: 0.45 })];
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.55, 8), mats[0]);
  base.position.y = 0.27;
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.12, 8), mats[1]);
  plate.position.y = 0.6;
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.5, 6), mats[2]);
  stick.position.y = 1.35;
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mats[3]);
  ball.position.y = 2.15;
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 8), mats[3]);
  b1.position.set(0.55, 0.72, 0.45);
  const b2 = b1.clone();
  b2.position.set(0.05, 0.72, 0.75);
  [base, plate, stick, ball, b1, b2].forEach((m) => a.add(m));
  shadowed(a);
  const update = (t) => {
    const fall = cae === null ? 1 : prog(t, cae, cae + 0.55);
    const gone = sale === null ? 0 : prog(t, sale, sale + 0.75);
    a.visible = (cae === null || t >= cae) && gone < 1;
    a.scale.setScalar(Math.max(0.002, 1 - in2(gone)));
    a.position.y = 9 * (1 - in2(fall)) + 1.4 * out3(gone);
    a.rotation.set(0.08 * Math.sin(t * 2), (giro ? -0.6 + 0.4 * (1 - fall) : 0) + 7 * in2(gone), 0);
  };
  return { grupo: g, update };
};

// ══ LÍNEA DE TIEMPO 3D CON HITOS ═══════════════════════════════════════════════════════════════
// PZ.lineaDeTiempo({ hitos: [{ etiqueta, t }], sep, alto, marcas })
//   cada hito: marca grande + etiqueta en el piso (texto libre, p. ej. un año) + columna que sube en t.
//   La columna del último hito alcanzado lleva tapa naranja; las anteriores, tinta.
//   marcas: marcas chicas entre hitos (se encienden al pasar) · extras: x(i) para las claves de cámara, largo
PZ.lineaDeTiempo = ({ hitos = [{ etiqueta: "0000", t: 0 }], sep = 6, alto = 2.4, marcas = 4 } = {}) => {
  const [g, a] = _dos();
  const n = hitos.length, x = (i) => i * sep, largo = (n - 1) * sep;
  const rail = box(largo + sep * 1.6, 0.06, 0.14, std(C.subtle, { roughness: 0.5 }));
  rail.position.set(largo / 2, 0.03, 1.8);
  a.add(rail);
  const ticks = [];
  for (let i = 0; i < n - 1; i++)
    for (let k = 1; k <= marcas; k++) {
      const m = std(C.subtle, { roughness: 0.5 });
      const tk = box(0.1, 0.3, 0.1, m);
      tk.position.set(x(i) + (k * sep) / (marcas + 1), 0.15, 1.8);
      a.add(tk);
      ticks.push({ m, t: lerp(hitos[i].t, hitos[i + 1].t, k / (marcas + 1)) });
    }
  const cols = hitos.map((h, i) => {
    const big = box(0.18, 0.7, 0.18, std(C.ink, { roughness: 0.5 }));
    big.position.set(x(i), 0.35, 1.8);
    a.add(big);
    const lp = labelPlane(3.4, 1.3, [{ t: h.etiqueta, f: "d", s: 0.8, c: "--ink-muted" }]);
    lp.rotation.x = -Math.PI / 2;
    lp.position.set(x(i), 0.02, 3.3);
    a.add(lp);
    const col = new THREE.Group();
    const body = box(1.4, alto, 1.4, std(C.s2, { roughness: 0.6 }));
    body.position.y = alto / 2;
    const capM = std(C.ink, { roughness: 0.45, emissive: C.signal, emissiveIntensity: 0 });
    const cap = box(1.4, 0.14, 1.4, capM);
    cap.position.y = alto + 0.07;
    col.add(body, cap);
    shadowed(col);
    col.position.x = x(i);
    a.add(col);
    return { col, capM };
  });
  shadowed(rail);
  const update = (t) => {
    const cur = hitos.reduce((c, h, i) => (t >= h.t ? i : c), -1);
    cols.forEach(({ col, capM }, i) => {
      const k = out5(prog(t, hitos[i].t - 0.2, hitos[i].t + 0.4));
      col.visible = k > 0;
      col.scale.set(1, Math.max(0.001, k), 1);
      capM.color.copy(i === cur ? C.signal : C.ink);
      capM.emissiveIntensity = i === cur ? 0.25 : 0;
    });
    ticks.forEach(({ m, t: tt }) => m.color.copy(C.subtle).lerp(C.signal, out3(prog(t, tt, tt + 0.3))));
  };
  return { grupo: g, update, x, largo, tope: (i) => _mundo(a, V(x(i), alto + 0.8, 0)) };
};

// ══ PLACA DE CAPÍTULO: número de cubos que vuelan y se arman ═══════════════════════════════════
// PZ.placaCapitulo({ texto, t0, calientes, sep, tam })
//   texto: dígitos 0–9 y/o «▲» (p. ej. "01", "12", "▲") · calientes: "ultimo" (último carácter naranja) | "todos" | "ninguno"
//   Encuadre sugerido: horizontal → número a la izquierda (cx ≈ 600) y título 2D a la derecha; vertical → número arriba.
const GLYPH = {
  0: ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  "▲": ["0000001000000", "0000011100000", "0000111110000", "0001111111000", "0011111111100", "0111111111110", "1111111111111"],
};
PZ.placaCapitulo = ({ texto = "01", t0 = 0, calientes = "ultimo", sep = 0.56, tam = 0.5 } = {}) => {
  const [g, a] = _dos();
  const chars = [...texto];
  const cells = [];
  let x0 = 0;
  chars.forEach((ch, ci) => {
    const rows = GLYPH[ch];
    if (!rows) return;
    const hot = calientes === "todos" || ch === "▲" || (calientes === "ultimo" && ci === chars.length - 1);
    rows.forEach((r, i) => [...r].forEach((b, j) => { if (b === "1") cells.push({ x: x0 + j, y: 6 - i, hot }); }));
    x0 += rows[0].length + 1;
  });
  const w = x0 - 1;
  const vg = new THREE.BoxGeometry(tam, tam, tam);
  const nH = cells.filter((c) => c.hot).length, nD = cells.length - nH;
  const imDim = new THREE.InstancedMesh(vg, std(C.subtle, { roughness: 0.5 }), Math.max(1, nD));
  const imHot = new THREE.InstancedMesh(vg, MAT.hot, Math.max(1, nH));
  [imDim, imHot].forEach((m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; a.add(m); });
  const plan = cells.map((c) => ({
    ...c,
    to: V((c.x - (w - 1) / 2) * sep, 0.35 + c.y * sep, 0),
    from: V((rnd() - 0.5) * 26, 6 + rnd() * 10, -8 + (rnd() - 0.5) * 14),
    d: 0.025 * c.x + rnd() * 0.12, rx: (rnd() - 0.5) * 8, ry: (rnd() - 0.5) * 8,
  }));
  const dm = new THREE.Object3D();
  const update = (t) => {
    const lt = t - t0;
    let nd = 0, nh = 0;
    plan.forEach((c) => {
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
  };
  return { grupo: g, update, ancho: w * sep, alto: 7 * sep, centro: V(0, 0.35 + 3 * sep, 0) };
};

// ══ FLECHA ▲ / ▼ ═══════════════════════════════════════════════════════════════════════════════
// PZ.flecha({ sentido: "sube" | "baja", t0, ancho, largo, punta, gira }) · sube = naranja, baja = azul (nunca rojo/verde)
PZ.flecha = ({ sentido = "sube", t0 = 0, ancho = 0.8, largo = 2.0, punta = 2.0, gira = true } = {}) => {
  const [g, a] = _dos();
  const s = new THREE.Shape(), w = ancho, hl = punta * 0.7;
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, largo); s.lineTo(punta / 2, largo); s.lineTo(0, largo + hl); s.lineTo(-punta / 2, largo); s.lineTo(-w / 2, largo); s.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false });
  geo.translate(0, 0, -0.3);
  const baja = sentido === "baja";
  if (baja) { geo.rotateZ(Math.PI); geo.translate(0, largo + hl, 0); }
  const m = new THREE.Mesh(geo, baja ? MAT.blue : MAT.hot);
  m.castShadow = true;
  a.add(m);
  const update = (t) => {
    const k = out5(prog(t, t0, t0 + 0.7));
    a.visible = k > 0;
    a.scale.set(1, Math.max(0.001, k), 1);
    if (baja) a.position.y = (largo + hl) * (1 - k) + 0.15 * Math.sin(t * 2.2);
    else a.position.y = 0.15 * Math.sin(t * 2.2);
    a.rotation.y = gira ? t * 0.8 : 0;
  };
  return { grupo: g, update, alto: largo + hl };
};

// ══ TARJETAS QUE GIRAN ═════════════════════════════════════════════════════════════════════════
// PZ.tarjetas({ items: [{ num, titulo }], sep, t0, escalon, focos })
//   entran girando desde arriba a partir de t0 · focos: [t…] la tarjeta i pasa al frente y da una vuelta en focos[i]
//   extras: x(i) para las claves de cámara (foco sugerido: K(t, [x(i), 2.6, 2.0], ang, 8.6, 1.0))
PZ.tarjetas = ({ items = [{ num: "PUNTO 1", titulo: "Título" }], sep = 3.9, t0 = 0, escalon = 0.25, focos = [] } = {}) => {
  const [g, a] = _dos();
  const n = items.length, x = (i) => (i - (n - 1) / 2) * sep;
  const cards = items.map(({ num, titulo }) => {
    const c = new THREE.Group();
    const slab = box(3.4, 4.4, 0.16, std(C.s1, { metalness: 0.2 }));
    c.add(slab);
    shadowed(c);
    const face = labelPlane(3.2, 4.2, [
      { t: num, f: "m", s: 0.075, c: "--ink-subtle", ls: 8, gap: 0.42 },
      { t: titulo, f: "d", s: 0.13, c: "--ink", wrap: true },
    ], { align: "left", pad: 0.09, valign: "top" });
    face.position.z = 0.085;
    c.add(face);
    c.add(new THREE.LineSegments(new THREE.EdgesGeometry(slab.geometry), new THREE.LineBasicMaterial({ color: C.line })));
    a.add(c);
    return { c, face };
  });
  const update = (t) => {
    const cur = focos.reduce((acc, h, i) => (t >= h - 0.05 ? i : acc), -1);
    cards.forEach(({ c, face }, i) => {
      const k = out5(prog(t, t0 + i * escalon, t0 + i * escalon + 0.8));
      c.visible = k > 0;
      const f = i === cur ? out3(prog(t, focos[i], focos[i] + 0.6)) : 0;
      const spin = i === cur ? io3(prog(t, focos[i], focos[i] + 0.7)) * Math.PI * 2 : 0;
      const other = cur >= 0 && i !== cur ? 1 : 0;
      c.position.set(x(i), 2.35 + 6 * (1 - k) + 0.08 * Math.sin(t * 1.3 + i) + 0.35 * f - 0.25 * other, 2.0 * f - 0.6 * other);
      c.rotation.set(-0.04, (1 - k) * Math.PI * 1.5 + spin + 0.1 * Math.sin(t * 0.7 + i), 0);
      face.material.opacity = other ? 0.55 : 1;
    });
  };
  return { grupo: g, update, x };
};

// ══ SILLA VACÍA (con foco) ═════════════════════════════════════════════════════════════════════
// PZ.silla({ foco }) · foco: spotlight cenital (combinalo con atenuarLuces(set, 0.4)) · gira lento
PZ.silla = ({ foco = true } = {}) => {
  const [g, a] = _dos();
  const sM = std(C.s2, { roughness: 0.7 }), mM = MAT.metal;
  const seat = box(1.7, 0.28, 1.6, sM);
  seat.position.y = 1.5;
  const back = box(1.7, 2.0, 0.24, sM);
  back.position.set(0, 2.65, -0.78);
  back.rotation.x = -0.12;
  const armL = box(0.14, 0.12, 1.1, mM);
  armL.position.set(-0.86, 2.0, -0.1);
  const armR = armL.clone();
  armR.position.x = 0.86;
  const postL = box(0.1, 0.45, 0.1, mM);
  postL.position.set(-0.86, 1.75, -0.1);
  const postR = postL.clone();
  postR.position.x = 0.86;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 8), mM);
  post.position.y = 0.85;
  a.add(seat, back, armL, armR, postL, postR, post);
  for (let k = 0; k < 5; k++) {
    const an = (k / 5) * Math.PI * 2;
    const leg = box(1.0, 0.1, 0.16, mM);
    leg.position.set(Math.cos(an) * 0.5, 0.28, Math.sin(an) * 0.5);
    leg.rotation.y = -an;
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), MAT.dark);
    wh.rotation.x = Math.PI / 2;
    wh.position.set(Math.cos(an) * 0.98, 0.12, Math.sin(an) * 0.98);
    a.add(leg, wh);
  }
  shadowed(a);
  let spot = null;
  if (foco) {
    spot = new THREE.SpotLight(C.ink, 4.2, 0, 0.42, 0.55, 0);
    spot.position.set(0, 12, 2.5);
    spot.target.position.set(0, 0, 0.4);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    g.add(spot, spot.target);
  }
  return { grupo: g, update: (t) => (a.rotation.y = 0.5 + 0.35 * Math.sin(t * 0.45)), foco: spot };
};

// ══ FÁBRICA ════════════════════════════════════════════════════════════════════════════════════
// PZ.fabrica({ cartel, humo }) · techo en diente de sierra, chimeneas con humo (partículas), cartel con texto libre
PZ.fabrica = ({ cartel = "", humo = true } = {}) => {
  const [g, a] = _dos();
  const base = box(7, 2.4, 4, std(C.s1, { metalness: 0.2 }));
  base.position.y = 1.2;
  a.add(base);
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(1.75, 0); sh.lineTo(0, 1.0); sh.lineTo(0, 0);
  const tg = new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: false });
  for (let k = 0; k < 4; k++) { const tt = new THREE.Mesh(tg, std(C.s2)); tt.position.set(-3.5 + k * 1.75, 2.4, -2); a.add(tt); }
  for (const x of [-2.2, -0.9]) {
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.4, 8), std(C.subtle, { roughness: 0.6 }));
    ch.position.set(x, 3.6, -1.2);
    a.add(ch);
  }
  const door = box(1.8, 1.5, 0.05, MAT.dark);
  door.position.set(2.2, 0.75, 2.01);
  a.add(door);
  shadowed(a);
  if (cartel) {
    const sign = labelPlane(4.2, 0.8, [{ t: cartel, f: "m", s: 0.5, c: "--ink", ls: 6 }]);
    sign.position.set(-1.0, 1.7, 2.03);
    a.add(sign);
  }
  const U = humo ? particles(a, { n: 50, box: [2.2, 5, 0.8], center: [-1.55, 0, -1.2], y0: 4.6, color: C.subtle, opacity: 0.5, size: 9, speed: 0.6 }) : null;
  return { grupo: g, update: (t) => { if (U) U.uTime.value = t; } };
};

// ══ MURALLA DE BLOQUES ═════════════════════════════════════════════════════════════════════════
// PZ.muralla({ bloques: ["UNO", …], suben: [t…], resaltes: [t…], todos, sep })
//   cada bloque sube del piso en suben[i] · en resaltes[i] pasa al frente con tapa naranja (los ya vistos quedan en tinta)
//   todos: tiempo desde el que ninguno queda resaltado (vista final) · extras: x(i) para las claves de cámara
PZ.muralla = ({ bloques = ["UNO", "DOS", "TRES", "CUATRO"], suben = null, resaltes = [], todos = Infinity, sep = 3.6 } = {}) => {
  const [g, a] = _dos();
  const n = bloques.length, x = (i) => (i - (n - 1) / 2) * sep;
  suben = suben || bloques.map((_, i) => 0.4 + i * 0.5);
  const bl = bloques.map((nm, i) => {
    const b = new THREE.Group();
    const body = box(3.4, 2.8, 1.6, std(C.s1, { metalness: 0.2 }));
    body.position.y = 1.4;
    b.add(body);
    const gr = [];
    for (const y of [0.93, 1.87]) gr.push(-1.7, y, 0.81, 1.7, y, 0.81);
    const gg = new THREE.BufferGeometry();
    gg.setAttribute("position", new THREE.Float32BufferAttribute(gr, 3));
    b.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: C.line })));
    const capM = std(C.s2, { roughness: 0.45, emissive: C.signal, emissiveIntensity: 0 });
    const cap = box(3.4, 0.16, 1.6, capM);
    cap.position.y = 2.88;
    b.add(cap);
    shadowed(b);
    const lab = labelPlane(3.2, 1.7, [{ t: String(i + 1), f: "m", s: 0.17, c: "--ink-subtle", gap: 0.04 }, { t: nm, f: "d", s: 0.24, c: "--ink", wrap: true }]);
    lab.position.set(0, 1.45, 0.815);
    b.add(lab);
    a.add(b);
    return { b, capM };
  });
  const update = (t) => {
    const cur = t >= todos ? -1 : resaltes.reduce((c, h, i) => (t >= h ? i : c), -1);
    bl.forEach(({ b, capM }, i) => {
      const r = out5(prog(t, suben[i] - 0.4, suben[i]));
      b.visible = r > 0;
      const f = i === cur ? out3(prog(t, resaltes[i], resaltes[i] + 0.5)) : 0;
      b.position.set(x(i), lerp(-3.2, 0, r) + 0.25 * f, 1.0 * f);
      b.rotation.y = 0.08 * f * Math.sin(t * 1.2);
      const visto = resaltes[i] !== undefined && t >= resaltes[i] && i !== cur;
      capM.color.copy(i === cur ? C.signal : visto ? C.ink : C.s2);
      capM.emissiveIntensity = i === cur ? 0.25 : 0;
    });
  };
  return { grupo: g, update, x };
};

// ══ FLUJO DE MONEDAS (plata que va de A a B) ═══════════════════════════════════════════════════
// PZ.monedas({ desde, hasta, n, t0, t1, arco, vel }) · desde/hasta: Vector3 o función t → Vector3 · t1: dejan de salir
PZ.monedas = ({ desde = V(-4, 2, 0), hasta = V(4, 1, 0), n = 24, t0 = 0, t1 = Infinity, arco = 1.6, vel = 0.45 } = {}) => {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10);
  const cs = [];
  for (let i = 0; i < n; i++) { const c = new THREE.Mesh(geo, MAT.gold); c.castShadow = true; g.add(c); cs.push({ c, off: rnd() }); }
  const update = (t) => {
    const a = typeof desde === "function" ? desde(t) : desde, b = typeof hasta === "function" ? hasta(t) : hasta;
    const on = clamp01((t - t0) * 4) * (isFinite(t1) ? 1 - prog(t, t1, t1 + 1.2) : 1);
    cs.forEach(({ c, off }, i) => {
      const f = fase(t, vel, off);
      c.visible = t > t0 && i / n < on;
      c.position.copy(a).lerp(b, f);
      c.position.y += Math.sin(Math.PI * f) * arco;
      c.rotation.set(t * 3 + i, 0, t * 2);
    });
  };
  return { grupo: g, update };
};

window.PZ = PZ;
