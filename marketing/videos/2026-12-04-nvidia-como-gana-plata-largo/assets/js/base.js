// base.js — utilidades y modelos 3D compartidos (three.js r159, local). Adaptado del short vertical a 1920×1080.
// Regla de oro: cada cuadro depende solo del tiempo. Sin requestAnimationFrame, sin Math.random (rnd() tiene semilla).
const W = 1920, H = 1080;
const fmt = (v) => new Intl.NumberFormat("es-AR").format(Math.round(v));
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const prog = (t, a, b) => clamp01((t - a) / (b - a));
const out3 = (k) => 1 - Math.pow(1 - k, 3);
const out5 = (k) => 1 - Math.pow(1 - k, 5);
const in2 = (k) => k * k;
const io3 = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k;
const win = (v, a, b, fi = 0.35, fo = 0.3) => prog(v, a, a + fi) * (1 - prog(v, b - fo, b));
const bell = (v, a, b) => Math.sin(Math.PI * prog(v, a, b));

const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const css = getComputedStyle(document.documentElement);
const cssv = (n) => css.getPropertyValue(n).trim();
const tok = (n) => new THREE.Color(cssv(n));
const C = { ground: tok("--ground-000"), s1: tok("--surface-100"), s2: tok("--surface-200"), line: tok("--line"), ink: tok("--ink"), muted: tok("--ink-muted"), subtle: tok("--ink-subtle"), signal: tok("--signal"), down: tok("--down") };

// Azar determinista
let seed = 20261204;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, flatShading: true, ...o });
const shadowed = (obj) => obj.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

const MAT = {
  s1: std(C.s1, { roughness: 0.6, metalness: 0.25 }),
  s2: std(C.s2, { roughness: 0.7 }),
  metal: std(C.muted, { metalness: 0.65, roughness: 0.32, flatShading: false }),
  dark: std(C.ground, { roughness: 0.5 }),
  subtle: std(C.subtle, { metalness: 0.5, roughness: 0.35 }),
  ink: std(C.ink, { metalness: 0.3, roughness: 0.5 }),
  hot: std(C.signal, { roughness: 0.45, metalness: 0.05, emissive: C.signal, emissiveIntensity: 0.12 }),
  gold: std(C.signal, { metalness: 0.55, roughness: 0.35, emissive: C.signal, emissiveIntensity: 0.08 }),
  blue: std(C.down, { roughness: 0.45, metalness: 0.05, emissive: C.down, emissiveIntensity: 0.15 }),
};

// La cámara se aleja ZOOM veces de su objetivo (escala común para todo el video)
const ZOOM = 1.3;
function baseScene(fogNear, fogFar, shadowSize = 16) {
  const s = new THREE.Scene();
  s.background = C.ground;
  s.fog = new THREE.Fog(C.ground, fogNear * ZOOM, fogFar * ZOOM);
  s.add(new THREE.HemisphereLight(C.ink, C.ground, 0.85));
  const key = new THREE.DirectionalLight(C.ink, 2.4);
  key.position.set(-8, 14, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: 1, far: 80 });
  key.shadow.bias = -0.0006;
  key.shadow.radius = 3;
  s.add(key, key.target);
  const rim = new THREE.DirectionalLight(C.muted, 0.9);
  rim.position.set(10, 6, -12);
  s.add(rim);
  s.userData.key = key;
  return s;
}
function addFloor(s, size, color, step) {
  size *= 2.5;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0 }));
  f.rotation.x = -Math.PI / 2;
  f.receiveShadow = true;
  s.add(f);
  if (step) {
    const g = new THREE.GridHelper(size, Math.round(size / step), C.line, C.line);
    g.position.y = 0.005;
    s.add(g);
  }
  return f;
}
// Set = escena + cámara + partículas (siempre algo se mueve)
function mkSet(fogNear = 22, fogFar = 50, shadow = 14, floor = { color: C.ground, step: 1.2 }, part = {}) {
  const scene = baseScene(fogNear, fogFar, shadow);
  if (floor) addFloor(scene, 90, floor.color, floor.step);
  const cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 500);
  const P = particles(scene, { box: [34, 14, 34], ...part });
  return { scene, cam, P };
}
// Partículas cuadradas que flotan; posición = f(tiempo)
function particles(s, { n = 260, color = C.subtle, opacity = 0.45, size = 5, box = [24, 14, 24], speed = 0.35, dir = 1, y0 = -1, center = [0, 0, 0] }) {
  const pos = new Float32Array(n * 3), sd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = center[0] + (rnd() - 0.5) * box[0];
    pos[i * 3 + 1] = rnd() * box[1];
    pos[i * 3 + 2] = center[2] + (rnd() - 0.5) * box[2];
    sd[i] = rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(sd, 1));
  const U = { uTime: { value: 0 }, uColor: { value: color }, uOpacity: { value: opacity }, uSize: { value: size }, uH: { value: box[1] }, uDir: { value: dir }, uSpeed: { value: speed }, uY0: { value: y0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime, uSize, uH, uDir, uSpeed, uY0; attribute float aSeed; varying float vA;
      void main(){ vec3 p = position; float h = mod(p.y + uDir * uTime * uSpeed * (0.6 + aSeed), uH); p.y = uY0 + h;
        p.x += sin(uTime * 0.5 + aSeed * 6.2831) * 0.35; p.z += cos(uTime * 0.4 + aSeed * 4.0) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = min(uSize * (0.55 + aSeed) * (16.0 / -mv.z), 9.0);
        gl_Position = projectionMatrix * mv; vA = smoothstep(0.0, 1.5, h) * (1.0 - smoothstep(uH - 1.5, uH, h)); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vA;
      void main(){ gl_FragColor = vec4(uColor, uOpacity * vA);
      #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  s.add(p);
  return U;
}

// Encuadre: la cámara mira a `tgt` y ese punto cae en (cx, cy) del lienzo
function aim(cam, pos, tgt, fov = 34, cx = 960, cy = 540, zoom = ZOOM) {
  pos = tgt.clone().add(pos.clone().sub(tgt).multiplyScalar(zoom));
  const fw = cx >= 960 ? 2 * cx : 2 * (W - cx), ox = cx >= 960 ? 0 : fw - W;
  const fh = cy >= 540 ? 2 * cy : 2 * (H - cy), oy = cy >= 540 ? 0 : fh - H;
  cam.fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (fh / H)) * 180) / Math.PI; // el fov visible queda en `fov`
  cam.aspect = fw / fh;
  cam.setViewOffset(fw, fh, ox, oy, W, H);
  cam.position.copy(pos);
  cam.lookAt(tgt);
  cam.updateMatrixWorld();
}
// Cámara por claves: K(tiempo, objetivo, ángulo, radio, altura sobre el objetivo, cx, cy). Entre claves, io3.
const SETS = {};
const K = (v, t, ang, r, h, cx = 1240, cy = 520) => ({ v, t: V(t[0], t[1], t[2]), ang, r, h, cx, cy });
function camPath(S, v, keys, c0, fov = 34, zoom = ZOOM, swayAmt = 0.2) {
  let i = 0;
  while (i < keys.length - 1 && v >= keys[i + 1].v) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const k = b === a ? 0 : io3(prog(v, a.v, b.v));
  const tgt = a.t.clone().lerp(b.t, k);
  const ang = lerp(a.ang, b.ang, k), r = lerp(a.r, b.r, k), h = lerp(a.h, b.h, k);
  let pos = V(tgt.x + Math.sin(ang) * r, tgt.y + h, tgt.z + Math.cos(ang) * r).add(sway(v, swayAmt));
  if (c0 !== undefined) pos = pushed(pos, tgt, kick(v, c0));
  aim(S.cam, pos, tgt, fov, lerp(a.cx, b.cx, k), lerp(a.cy, b.cy, k), zoom);
  return S.cam;
}
// Golpe de cámara al entrar a una toma: arranca un poco más lejos y se clava
const kick = (t, c, amt = 0.2) => 1 + amt * (1 - out5(prog(t, c, c + 0.6)));
const orbit = (tgt, radius, height, ang) => V(tgt.x + Math.sin(ang) * radius, height, tgt.z + Math.cos(ang) * radius);
const pushed = (pos, tgt, k) => tgt.clone().add(pos.clone().sub(tgt).multiplyScalar(k));
// Respiración de cámara: deriva lenta para que nunca quede quieta
const sway = (t, a = 0.25) => V(a * Math.sin(t * 0.37), a * 0.6 * Math.sin(t * 0.29 + 1), a * Math.cos(t * 0.31));

// ── Etiquetas HTML ancladas a puntos 3D ────────────────────────────────────────
const PINS = [];
const pinLayer = document.getElementById("pins");
const tmpV = new THREE.Vector3();
function mkPin(set, v0, v1, html, cls, at, dy = 0) {
  const el = document.createElement("div");
  el.className = "pin v-label " + (cls || "");
  el.innerHTML = html;
  pinLayer.appendChild(el);
  PINS.push({ set, v0, v1, el, at, dy, on: true });
}
function drawPins(set, v, cam) {
  for (const p of PINS) {
    const show = p.set === set && v >= p.v0 && v <= p.v1;
    if (!show) {
      if (p.on) { p.el.style.opacity = "0"; p.on = false; }
      continue;
    }
    const pt = typeof p.at === "function" ? p.at(v) : p.at;
    tmpV.copy(pt).project(cam);
    const w = p.el.offsetWidth, h = p.el.offsetHeight;
    const x = Math.min(W - 96 - w / 2, Math.max((set.pinLeft || 1000) + w / 2, ((tmpV.x + 1) / 2) * W)); // la columna izquierda es del texto
    const y = Math.min(880, Math.max(110 + h, ((1 - tmpV.y) / 2) * H + p.dy));
    p.el.style.left = x.toFixed(1) + "px";
    p.el.style.top = y.toFixed(1) + "px";
    p.el.style.opacity = win(v, p.v0, p.v1, 0.3, 0.25).toFixed(3);
    p.on = true;
  }
}

// ── Texto sobre superficies 3D (canvas → textura). Se redibuja cuando cargan las fuentes ────────────
const TEXTS = [];
let fontsOK = false;
function fontsCheck() {
  if (fontsOK || !document.fonts) return;
  if (document.fonts.check('800 64px "Bricolage Grotesque"') && document.fonts.check('500 32px "Geist Mono"')) {
    fontsOK = true;
    TEXTS.forEach((d) => d());
  }
}
const FONT = { d: '"Bricolage Grotesque", system-ui, sans-serif', m: '"Geist Mono", ui-monospace, monospace' };
function wrap(ctx, text, maxW) {
  const words = text.split(" "), lines = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
// rows: [{ t, f: "d"|"m", w: 800, s: alto en fracción del lienzo, c: "--ink", ls: espaciado px }]
function textTex(pw, ph, rows, { align = "center", bg = null, border = null, pad = 0.08, valign = "center" } = {}) {
  const c = document.createElement("canvas");
  c.width = pw;
  c.height = ph;
  const ctx = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const draw = () => {
    ctx.clearRect(0, 0, pw, ph);
    if (bg) {
      ctx.fillStyle = cssv(bg);
      ctx.fillRect(0, 0, pw, ph);
    }
    if (border) {
      ctx.strokeStyle = cssv(border);
      ctx.lineWidth = Math.max(4, ph * 0.02);
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, pw - ctx.lineWidth, ph - ctx.lineWidth);
    }
    const maxW = pw * (1 - 2 * pad);
    const blocks = rows.map((r) => {
      let size = Math.round(r.s * ph), lines;
      // si una palabra no entra, achica la letra hasta que entre
      for (let i = 0; i < 12; i++) {
        ctx.font = `${r.w || (r.f === "m" ? 500 : 800)} ${size}px ${FONT[r.f || "d"]}`;
        ctx.letterSpacing = (r.ls || 0) + "px";
        lines = r.wrap ? wrap(ctx, r.t, maxW) : [r.t];
        const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
        if (widest <= maxW) break;
        size = Math.floor(size * Math.max(0.6, (maxW / widest) * 0.98));
      }
      return { r, size, lines };
    });
    const total = blocks.reduce((a, b) => a + b.lines.length * b.size * 1.12 + (b.r.gap || 0) * ph, 0);
    let y = valign === "top" ? pad * ph : valign === "bottom" ? ph - pad * ph - total : (ph - total) / 2;
    for (const b of blocks) {
      ctx.font = `${b.r.w || (b.r.f === "m" ? 500 : 800)} ${b.size}px ${FONT[b.r.f || "d"]}`;
      ctx.letterSpacing = (b.r.ls || 0) + "px";
      ctx.fillStyle = cssv(b.r.c || "--ink");
      ctx.textBaseline = "top";
      ctx.textAlign = align;
      const x = align === "center" ? pw / 2 : align === "left" ? pad * pw : pw - pad * pw;
      for (const ln of b.lines) {
        ctx.fillText(ln, x, y + b.size * 0.06);
        y += b.size * 1.12;
      }
      y += (b.r.gap || 0) * ph;
    }
    tex.needsUpdate = true;
  };
  draw();
  TEXTS.push(draw);
  return tex;
}
// Plano con texto (no lo afectan las luces). ww × wh en unidades del mundo.
function labelPlane(ww, wh, rows, o = {}) {
  const k = Math.min(256, 2048 / Math.max(ww, wh));
  const tex = textTex(Math.round(ww * k), Math.round(wh * k), rows, o);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 2;
  return m;
}

// ══ Modelos ═════════════════════════════════════════════════════════════════════════════════════
// Chip (del short). opts.lid: color de la tapa; opts.label: texto grabado (chips genéricos de otros)
function mkChip({ lid = C.muted, label = null, dieHot = false } = {}) {
  const chip = new THREE.Group();
  chip.add(box(5, 0.26, 5, std(C.s2, { roughness: 0.8 })));
  const lidM = std(lid, { metalness: 0.65, roughness: 0.32, flatShading: false });
  const l = box(3.5, 0.32, 3.5, lidM);
  l.position.y = 0.29;
  chip.add(l);
  const dieM = dieHot ? MAT.hot : std(C.s1, { roughness: 0.4 });
  const die = box(2.1, 0.05, 2.1, dieM);
  die.position.y = 0.47;
  chip.add(die);
  const dieEdge = new THREE.LineSegments(new THREE.EdgesGeometry(die.geometry), new THREE.LineBasicMaterial({ color: C.subtle }));
  dieEdge.position.y = 0.47;
  chip.add(dieEdge);
  const gl = [];
  for (let k = 1; k < 6; k++) {
    const c = -1.05 + k * 0.35;
    gl.push(c, 0.5, -1.05, c, 0.5, 1.05, -1.05, 0.5, c, 1.05, 0.5, c);
  }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute("position", new THREE.Float32BufferAttribute(gl, 3));
  if (!label) chip.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: C.line })));
  for (let s = 0; s < 4; s++)
    for (let k = 0; k < 14; k++) {
      const m = box(0.16, 0.08, 0.34, MAT.subtle);
      const o = -2.15 + k * 0.33, a = (s * Math.PI) / 2;
      m.position.set(Math.cos(a) * 2.6 - Math.sin(a) * o, -0.06, Math.sin(a) * 2.6 + Math.cos(a) * o);
      m.rotation.y = -a + Math.PI / 2;
      chip.add(m);
    }
  for (let k = 0; k < 20; k++) {
    const m = box(0.22, 0.16, 0.14, MAT.ink);
    const s = k % 4, o = -1.6 + Math.floor(k / 4) * 0.8, a = (s * Math.PI) / 2;
    m.position.set(Math.cos(a) * 2.1 - Math.sin(a) * o, 0.21, Math.sin(a) * 2.1 + Math.cos(a) * o);
    m.rotation.y = -a;
    chip.add(m);
  }
  shadowed(chip);
  if (label) {
    const p = labelPlane(3.3, 1.1, [{ t: label, f: "m", s: 0.5, c: "--ink", ls: 6 }]);
    p.rotation.x = -Math.PI / 2;
    p.position.y = 0.52;
    chip.add(p);
  }
  chip.userData = { lidM, dieM };
  return chip;
}
// Pistas del circuito con pulsos naranjas (shader en función del tiempo)
function mkTraces(scene, reach = 9) {
  const U = { uTime: { value: 0 }, uGlow: { value: 1 }, uBase: { value: C.line.clone().lerp(C.subtle, 0.25) }, uHot: { value: C.signal }, uGround: { value: C.s1 } };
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
      const d1 = 2.9 + rnd() * 1.6, sh = (rnd() - 0.5) * 2.6, d3 = d1 + 2 + rnd() * reach;
      const pts = [[2.8, o], [d1, o], [d1 + Math.abs(sh), o + sh], [d3, o + sh]].map(([x, z]) => rot(x, z));
      const off = rnd();
      let u = 0;
      for (let j = 0; j < 3; j++) u = addSeg(pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1], 0.1, u, off);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("aU", new THREE.Float32BufferAttribute(AU, 1));
  g.setAttribute("aOff", new THREE.Float32BufferAttribute(AO, 1));
  g.setIndex(IDX);
  const m = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `attribute float aU; attribute float aOff; varying float vU; varying float vOff; varying float vD;
      void main(){ vU = aU; vOff = aOff; vD = length(position.xz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime, uGlow; uniform vec3 uBase, uHot, uGround; varying float vU; varying float vOff; varying float vD;
      void main(){ float f = fract(vU * 0.11 - uTime * 0.8 + vOff); float p = smoothstep(0.0, 0.04, f) * (1.0 - smoothstep(0.04, 0.2, f));
        vec3 c = mix(uBase, uHot, p * uGlow); c = mix(c, uGround, smoothstep(7.0, 15.0, vD)); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  scene.add(mesh);
  return { U, mesh };
}
// Joystick low-poly (del short)
function mkJoy() {
  const joy = new THREE.Group();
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
  [base, plate, stick, ball, b1, b2].forEach((m) => joy.add(m));
  shadowed(joy);
  joy.userData = { mats, base: mats.map((m) => m.color.clone()) };
  return joy;
}
// Servidores (del short)
const unitGeo = new THREE.BoxGeometry(1.5, 0.84, 1.3), faceGeo = new THREE.BoxGeometry(1.34, 0.66, 0.04);
const ledGeo = new THREE.BoxGeometry(0.86, 0.07, 0.05), dotGeo = new THREE.BoxGeometry(0.12, 0.08, 0.05);
const unitBodyM = std(C.s1, { roughness: 0.6, metalness: 0.25 }), unitFaceM = std(C.s2, { roughness: 0.5, metalness: 0.2 });
const LED = {
  hot: [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: C.signal.clone() })),
  cool: [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: C.subtle.clone() })),
  ink: [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: C.ink.clone() })),
  off: new THREE.MeshBasicMaterial({ color: C.s2 }),
};
function mkUnit(k) {
  const u = new THREE.Group();
  const body = new THREE.Mesh(unitGeo, unitBodyM);
  const f = new THREE.Mesh(faceGeo, unitFaceM);
  f.position.z = 0.66;
  const l = new THREE.Mesh(ledGeo, LED.cool[k % 3]);
  l.position.set(-0.12, 0.15, 0.69);
  const d = new THREE.Mesh(dotGeo, LED.cool[(k + 1) % 3]);
  d.position.set(0.5, -0.16, 0.69);
  u.add(body, f, l, d);
  [body, f].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  u.userData.leds = [l, d];
  u.userData.body = body;
  return u;
}
function setLeds(unit, kind, k) {
  unit.userData.leds.forEach((l, j) => (l.material = kind === "off" ? LED.off : LED[kind][(k + j) % 3]));
}
function blink(t) {
  LED.hot.forEach((m, i) => m.color.copy(C.signal).multiplyScalar(0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * (5 + i * 1.7) + i * 2))));
  LED.cool.forEach((m, i) => m.color.copy(C.subtle).multiplyScalar(0.7 + 0.3 * (0.5 + 0.5 * Math.sin(t * (4 + i * 1.3) + i))));
  LED.ink.forEach((m, i) => m.color.copy(C.ink).multiplyScalar(0.75 + 0.25 * (0.5 + 0.5 * Math.sin(t * (4.6 + i * 1.1) + i * 3))));
}
function mkRack(n = 6, k0 = 0) {
  const g = new THREE.Group();
  const units = [];
  for (let u = 0; u < n; u++) {
    const un = mkUnit(k0 + u);
    un.position.y = 0.42 + u * 0.86;
    g.add(un);
    units.push(un);
  }
  g.userData.units = units;
  return g;
}
// Pala y pila de oro (del short)
const shovelM = { handle: std(C.subtle, { roughness: 0.6 }), blade: std(C.ink, { metalness: 0.7, roughness: 0.28 }), collar: std(C.muted, { metalness: 0.5, roughness: 0.35 }) };
function mkShovel() {
  const s = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 7), shovelM.handle);
  h.position.y = 1.0;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.75, 7), shovelM.handle);
  grip.rotation.z = Math.PI / 2;
  grip.position.y = 2.75;
  const gl = box(0.08, 0.36, 0.08, shovelM.handle);
  gl.position.set(-0.33, 2.58, 0);
  const gr = gl.clone();
  gr.position.x = 0.33;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.42, 7), shovelM.collar);
  collar.position.y = -0.7;
  const sh = new THREE.Shape();
  sh.moveTo(-0.55, 0); sh.lineTo(0.55, 0); sh.lineTo(0.58, -0.95); sh.lineTo(0, -1.55); sh.lineTo(-0.58, -0.95); sh.lineTo(-0.55, 0);
  const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false });
  bg.translate(0, 0, -0.035);
  const blade = new THREE.Mesh(bg, shovelM.blade);
  blade.position.y = -0.88;
  [h, grip, gl, gr, collar, blade].forEach((m) => s.add(m));
  shadowed(s);
  return s;
}
function mkPile(n = 80, rad = 2.6, hgt = 1.3, mat = MAT.gold) {
  const pile = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const r = 0.18 + rnd() * 0.3;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat);
    const rho = rad * Math.sqrt(rnd()), a = rnd() * Math.PI * 2;
    m.position.set(Math.cos(a) * rho, Math.max(0, (1 - rho / rad) * hgt * Math.sqrt(rnd())) + r * 0.5, Math.sin(a) * rho);
    m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    pile.add(m);
  }
  shadowed(pile);
  return pile;
}
function mkRoughFloor(scene) {
  const g = new THREE.PlaneGeometry(150, 150, 75, 75);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, (rnd() - 0.5) * 0.35 * Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / 4));
  const ng = g.toNonIndexed();
  ng.computeVertexNormals();
  const f = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ color: C.s2, roughness: 1, flatShading: true }));
  f.receiveShadow = true;
  scene.add(f);
}
// Billete de US$ 100 que se parte 56 | 44 (del short)
function mkBill() {
  const BW = 6.4, BH = 2.8, WA = BW * 0.56, WB = BW * 0.44;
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
  A.add(new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 6, 40), std(C.subtle, { metalness: 0.3 })).translateX(-0.1).translateY(0.035).rotateX(Math.PI / 2));
  const corner = std(C.subtle, { metalness: 0.3 });
  [[0.75, 0.8], [0.75, -0.8]].forEach(([x, z]) => {
    const c = box(0.5, 0.06, 0.34, corner);
    c.position.set(x, 0.01, z);
    B.add(c);
  });
  const cutLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(-BW / 2 + WA, 0.034, -BH / 2), V(-BW / 2 + WA, 0.034, BH / 2)]), new THREE.LineDashedMaterial({ color: C.muted, dashSize: 0.14, gapSize: 0.1, transparent: true }));
  cutLine.computeLineDistances();
  bill.add(A, B, cutLine);
  const sC = C.s2.clone();
  bodyA.emissive = new THREE.Color();
  // sp: 0 entero → 1 partido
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
  return { bill, A, B, split };
}
// Placa de video (GPU): placa, tapa con dos ventiladores, chapa y contactos. La tapa se puede levantar.
function mkGPU() {
  const g = new THREE.Group();
  const pcb = box(6, 0.12, 2.6, std(C.s2, { roughness: 0.8 }));
  pcb.position.y = 0.06;
  const fingers = box(2.4, 0.03, 0.3, MAT.subtle);
  fingers.position.set(0.6, 0.06, 1.42);
  const bracket = box(0.08, 0.9, 2.6, MAT.metal);
  bracket.position.set(-3.04, 0.45, 0);
  const lid = new THREE.Group();
  lid.position.y = 0.12;
  const shroud = box(5.4, 0.5, 2.4, std(C.s1, { metalness: 0.3, roughness: 0.5 }));
  shroud.position.y = 0.25;
  lid.add(shroud);
  const fans = [];
  for (const x of [-1.35, 1.35]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.06, 24), MAT.dark);
    ring.position.set(x, 0.51, 0);
    lid.add(ring);
    const fan = new THREE.Group();
    fan.position.set(x, 0.56, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), MAT.metal);
    fan.add(hub);
    for (let b = 0; b < 7; b++) {
      const bl = box(0.62, 0.025, 0.26, MAT.subtle);
      bl.position.x = 0.55;
      bl.rotation.x = 0.35;
      const arm = new THREE.Group();
      arm.rotation.y = (b / 7) * Math.PI * 2;
      arm.add(bl);
      fan.add(arm);
    }
    lid.add(fan);
    fans.push(fan);
  }
  g.add(pcb, fingers, bracket, lid);
  shadowed(g);
  g.userData = { lid, fans };
  return g;
}
// Bloque de código: pantalla con líneas que se escriben (cada barra escala desde la izquierda)
function mkCode(rows = 9, title = "CUDA") {
  const g = new THREE.Group();
  const slab = box(4.8, 3.4, 0.35, std(C.s1, { metalness: 0.25 }));
  slab.position.y = 1.7;
  const scr = box(4.4, 3.0, 0.02, MAT.dark);
  scr.position.set(0, 1.7, 0.18);
  g.add(slab, scr);
  const mats = [MAT.subtle, std(C.muted, { roughness: 0.5 }), MAT.ink];
  const bars = [];
  for (let i = 0; i < rows; i++) {
    const len = 0.7 + rnd() * 2.4, indent = [0, 0.35, 0.7, 0.35][i % 4];
    const geo = new THREE.BoxGeometry(len, 0.12, 0.04);
    geo.translate(len / 2, 0, 0);
    const b = new THREE.Mesh(geo, mats[i % 3]);
    b.position.set(-1.95 + indent, 2.85 - i * 0.3, 0.2);
    g.add(b);
    bars.push(b);
  }
  shadowed(g);
  if (title) {
    const p = labelPlane(3.2, 1.0, [{ t: title, f: "d", s: 0.8, c: "--ink" }]);
    p.position.set(0, 3.95, 0);
    g.add(p);
    g.userData.title = p;
  }
  g.userData.bars = bars;
  return g;
}
// Tarjeta 3D con número y título (índice del gancho y riesgos)
function mkTarjeta(num, title) {
  const g = new THREE.Group();
  const slab = box(3.4, 4.4, 0.16, std(C.s1, { metalness: 0.2 }));
  g.add(slab);
  shadowed(g);
  const face = labelPlane(3.2, 4.2, [
    { t: num, f: "m", s: 0.075, c: "--ink-subtle", ls: 8, gap: 0.42 },
    { t: title, f: "d", s: 0.13, c: "--ink", wrap: true },
  ], { align: "left", pad: 0.09, valign: "top" });
  face.position.z = 0.085;
  g.add(face);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(slab.geometry), new THREE.LineBasicMaterial({ color: C.line }));
  g.add(edge);
  g.userData = { slab, face };
  return g;
}
// Flecha extruida (arriba: suba naranja; abajo: baja azul)
function mkArrow(mat, w = 0.7, len = 2.2, head = 1.8, hl = 1.3, depth = 0.5) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, len); s.lineTo(head / 2, len); s.lineTo(0, len + hl); s.lineTo(-head / 2, len); s.lineTo(-w / 2, len); s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}
// Silla de oficina vacía
function mkChair() {
  const g = new THREE.Group();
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
  g.add(seat, back, armL, armR, postL, postR, post);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const leg = box(1.0, 0.1, 0.16, mM);
    leg.position.set(Math.cos(a) * 0.5, 0.28, Math.sin(a) * 0.5);
    leg.rotation.y = -a;
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), MAT.dark);
    wh.rotation.x = Math.PI / 2;
    wh.position.set(Math.cos(a) * 0.98, 0.12, Math.sin(a) * 0.98);
    g.add(leg, wh);
  }
  shadowed(g);
  return g;
}
// Fábrica (techo en diente de sierra, chimeneas) con cartel de texto
function mkFactory(name) {
  const g = new THREE.Group();
  const bM = std(C.s1, { metalness: 0.2 });
  const base = box(7, 2.4, 4, bM);
  base.position.y = 1.2;
  g.add(base);
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(1.75, 0); sh.lineTo(0, 1.0); sh.lineTo(0, 0);
  const tg = new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: false });
  for (let k = 0; k < 4; k++) {
    const t = new THREE.Mesh(tg, std(C.s2));
    t.position.set(-3.5 + k * 1.75, 2.4, -2);
    g.add(t);
  }
  for (const x of [-2.2, -0.9]) {
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.4, 8), std(C.subtle, { roughness: 0.6 }));
    ch.position.set(x, 3.6, -1.2);
    g.add(ch);
  }
  const door = box(1.8, 1.5, 0.05, MAT.dark);
  door.position.set(2.2, 0.75, 2.01);
  g.add(door);
  shadowed(g);
  const sign = labelPlane(4.2, 0.8, [{ t: name, f: "m", s: 0.5, c: "--ink", ls: 6 }]);
  sign.position.set(-1.0, 1.7, 2.03);
  g.add(sign);
  return g;
}
// Switch de red (Mellanox) con puertos y luces
function mkSwitch() {
  const g = new THREE.Group();
  const body = box(5.6, 0.7, 2.6, std(C.s2, { metalness: 0.4, roughness: 0.4 }));
  body.position.y = 0.35;
  g.add(body);
  const leds = [];
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 14; c++) {
      const port = box(0.26, 0.16, 0.06, MAT.dark);
      port.position.set(-2.35 + c * 0.36, 0.22 + r * 0.24, 1.31);
      g.add(port);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), LED.cool[(r + c) % 3]);
      l.position.set(-2.24 + c * 0.36, 0.33 + r * 0.24, 1.33);
      g.add(l);
      leds.push(l);
    }
  shadowed(g);
  g.userData.leds = leds;
  return g;
}
// Objetos chicos para Edge Computing: auto, monitor (PC) y brazo robot
function mkCar() {
  const g = new THREE.Group();
  const b = box(1.9, 0.42, 0.95, std(C.muted, { roughness: 0.45 }));
  b.position.y = 0.4;
  const cab = box(1.0, 0.36, 0.85, std(C.s2));
  cab.position.set(-0.1, 0.79, 0);
  g.add(b, cab);
  for (const [x, z] of [[-0.6, 0.48], [0.6, 0.48], [-0.6, -0.48], [0.6, -0.48]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 10), MAT.dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.22, z);
    g.add(w);
  }
  shadowed(g);
  return g;
}
function mkMonitor() {
  const g = new THREE.Group();
  const s = box(1.6, 1.0, 0.1, std(C.s2));
  s.position.y = 1.25;
  const sc = box(1.46, 0.86, 0.02, std(C.subtle, { roughness: 0.3 }));
  sc.position.set(0, 1.25, 0.06);
  const st = box(0.12, 0.6, 0.12, MAT.metal);
  st.position.y = 0.45;
  const ba = box(0.7, 0.06, 0.45, MAT.metal);
  ba.position.y = 0.15;
  g.add(s, sc, st, ba);
  shadowed(g);
  return g;
}
function mkRobot() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.3, 8), std(C.s2));
  base.position.y = 0.15;
  const a1 = box(0.22, 1.1, 0.22, std(C.muted));
  a1.position.set(0, 0.8, 0);
  a1.rotation.z = 0.3;
  const a2 = box(0.18, 0.9, 0.18, std(C.muted));
  a2.position.set(0.45, 1.45, 0);
  a2.rotation.z = -0.9;
  const hd = box(0.3, 0.2, 0.3, MAT.ink);
  hd.position.set(0.85, 1.65, 0);
  g.add(base, a1, a2, hd);
  shadowed(g);
  return g;
}
// Dígitos de cubos (placas de capítulo): bitmaps de 5×7
const GLYPH = {
  0: ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "▲": ["0000001000000", "0000011100000", "0000111110000", "0001111111000", "0011111111100", "0111111111110", "1111111111111"],
};
function glyphCells(ch, x0) {
  const rows = GLYPH[ch], cells = [];
  rows.forEach((r, i) => [...r].forEach((b, j) => { if (b === "1") cells.push([x0 + j, 6 - i]); }));
  return { cells, w: rows[0].length };
}
