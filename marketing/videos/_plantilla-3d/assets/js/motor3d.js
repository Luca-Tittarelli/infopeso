// motor3d.js — núcleo 3D genérico de Infopeso (three.js r159 local, assets/vendor/three.min.js).
// Extraído de videos/2026-12-04-nvidia-como-gana-plata-largo/assets/js/base.js (aprobado).
//
// Regla de oro: cada cuadro depende SOLO del tiempo de la timeline.
//   · Nada de requestAnimationFrame, setTimeout ni Math.random: el azar sale de rnd() (generador con semilla).
//   · draw3D(t) se llama desde el onUpdate de un tween de la timeline (atar3D). El render salta a cualquier cuadro.
//
// Formato (una sola opción): el atributo data-resolution del <html>.
//   "portrait"  → 1080×1920 (short / reel) · "landscape" → 1920×1080 (video largo).
//   El encuadre por defecto (zoom de cámara, punto donde cae el objetivo, zona de etiquetas) cambia solo.
//
// Uso mínimo (ver index.html):
//   const S = mkSet();                         // escena + cámara + partículas, con luces/niebla de marca
//   const chipA = PZ.chip({ entra: 0 }); S.scene.add(chipA.grupo);
//   const keys = [K(0, [0, 1.4, 0], 0.1, 10, 6), K(3, [0, 1.4, 0], 0.5, 8, 4)];
//   S.draw = (t, t0) => { chipA.update(t); return camPath(S, t, keys, t0); };
//   tomas([[0, S], [3.6, null]]);              // null = tramo 2D (el canvas se oculta)
//   atar3D(tl, FIN_3D);
// Todo queda también en window.M3 para inspección.

// ── Formato y encuadre ─────────────────────────────────────────────────────────────────────────
const FORMATO = (window.M3_FORMATO || (document.documentElement.dataset.resolution === "landscape" ? "horizontal" : "vertical"));
const W = FORMATO === "horizontal" ? 1920 : 1080;
const H = FORMATO === "horizontal" ? 1080 : 1920;
// zoom: cuántas veces se aleja la cámara de su objetivo (el vertical deja poco ancho visible).
// cx, cy: punto del lienzo donde cae el objetivo de la cámara. pins: zona permitida para las etiquetas ancladas.
const ENCUADRE = FORMATO === "horizontal"
  ? { zoom: 1.3, cx: 1240, cy: 520, pins: { x0: 1000, x1: W - 96, y0: 110, y1: 880 } }
  : { zoom: 2.3, cx: 540, cy: 1100, pins: { x0: 96, x1: W - 96, y0: 800, y1: 1370 } };

// ── Matemática de tiempo (todas puras) ─────────────────────────────────────────────────────────
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const prog = (t, a, b) => clamp01((t - a) / (b - a)); // 0 antes de a, 1 después de b
const out3 = (k) => 1 - Math.pow(1 - k, 3);
const out5 = (k) => 1 - Math.pow(1 - k, 5);
const in2 = (k) => k * k;
const io3 = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k;
const win = (t, a, b, fi = 0.35, fo = 0.3) => prog(t, a, a + fi) * (1 - prog(t, b - fo, b)); // ventana con fundido
const bell = (t, a, b) => Math.sin(Math.PI * prog(t, a, b));
const fase = (t, vel, off = 0) => ((((t * vel + off) % 1) + 1) % 1); // 0→1 cíclico (flujos, monedas)

// ── Formato es-AR para contadores ──────────────────────────────────────────────────────────────
const fmt = (v, dec = 0) => new Intl.NumberFormat("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(dec ? v : Math.round(v));
const fmtD = (dec) => (v) => fmt(v, dec);

// ── Azar determinista ──────────────────────────────────────────────────────────────────────────
let _seed = 20261205;
const semilla = (n) => (_seed = n >>> 0);
const rnd = () => (_seed = (_seed * 1664525 + 1013904223) >>> 0) / 4294967296;

// ── Renderer (un solo canvas WebGL) ────────────────────────────────────────────────────────────
const canvas = document.getElementById("gl");
canvas.width = W;
canvas.height = H;
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
} catch (e) {
  console.error("WebGL no disponible: el 3D queda en blanco", e);
}

// ── Tokens de marca → colores 3D (nunca hex sueltos) ───────────────────────────────────────────
const _css = getComputedStyle(document.documentElement);
const cssv = (n) => _css.getPropertyValue(n).trim();
const tok = (n) => new THREE.Color(cssv(n));
const C = { ground: tok("--ground-000"), s1: tok("--surface-100"), s2: tok("--surface-200"), line: tok("--line"), ink: tok("--ink"), muted: tok("--ink-muted"), subtle: tok("--ink-subtle"), signal: tok("--signal"), down: tok("--down") };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, flatShading: true, ...o });
const shadowed = (obj) => (obj.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }), obj);
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

// Materiales de marca. hot = naranja (dato/suba), blue = baja, gold = oro (naranja metálico).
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
// Acepta un material, un nombre de MAT ("hot") o un color.
const mat = (m) => (typeof m === "string" ? MAT[m] : m && m.isColor ? std(m) : m);

// ── Escena base: luz clave con sombra suave, luz de recorte, hemisférica y niebla del color del fondo ──
function baseScene(fogNear = 22, fogFar = 50, shadowSize = 14) {
  const s = new THREE.Scene();
  s.background = C.ground;
  s.fog = new THREE.Fog(C.ground, fogNear * ENCUADRE.zoom, fogFar * ENCUADRE.zoom);
  const hemi = new THREE.HemisphereLight(C.ink, C.ground, 0.85);
  s.add(hemi);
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
  s.userData = { key, rim, hemi };
  return s;
}
// Baja las luces (escena íntima, p. ej. la silla con foco). k = 1 normal, 0,3 penumbra.
function atenuarLuces(S, k = 0.35) {
  const u = S.scene.userData;
  u.hemi.intensity = 0.85 * k;
  u.key.intensity = 2.4 * k * 0.6;
}
function addFloor(s, size = 90, color = C.ground, step = 1.2) {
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

// Partículas cuadradas que flotan (siempre algo se mueve); posición = f(uTime). Devuelve los uniforms: U.uTime.value = t.
function particles(parent, { n = 260, color = C.subtle, opacity = 0.45, size = 5, box = [24, 14, 24], speed = 0.35, dir = 1, y0 = -1, center = [0, 0, 0] } = {}) {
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
  const U = { uTime: { value: 0 }, uColor: { value: color }, uOpacity: { value: opacity }, uSize: { value: size * (FORMATO === "vertical" ? 0.9 : 1) }, uH: { value: box[1] }, uDir: { value: dir }, uSpeed: { value: speed }, uY0: { value: y0 } };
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
  parent.add(p);
  return U;
}

// Set = escena + cámara + partículas. Opciones: niebla [cerca, lejos], sombra (medio lado del área con sombra),
// piso { color, paso } (paso 0 = sin grilla; piso: null = sin piso), particulas { …opciones de particles }.
function mkSet({ niebla = [22, 50], sombra = 14, piso = { color: C.ground, paso: 1.2 }, particulas = {}, fov = 34 } = {}) {
  const scene = baseScene(niebla[0], niebla[1], sombra);
  if (piso) addFloor(scene, 90, piso.color || C.ground, piso.paso === undefined ? 1.2 : piso.paso);
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.1, 500);
  const P = particulas ? particles(scene, { box: [34, 14, 34], ...particulas }) : { uTime: { value: 0 } };
  return { scene, cam, P, fov, draw: null };
}

// ── Cámara ─────────────────────────────────────────────────────────────────────────────────────
// Encuadre: la cámara mira a `tgt` y ese punto cae en (cx, cy) del lienzo; el fov vertical visible queda en `fov`.
function aim(cam, pos, tgt, fov = 34, cx = ENCUADRE.cx, cy = ENCUADRE.cy, zoom = ENCUADRE.zoom) {
  pos = tgt.clone().add(pos.clone().sub(tgt).multiplyScalar(zoom));
  const fw = cx >= W / 2 ? 2 * cx : 2 * (W - cx), ox = cx >= W / 2 ? 0 : fw - W;
  const fh = cy >= H / 2 ? 2 * cy : 2 * (H - cy), oy = cy >= H / 2 ? 0 : fh - H;
  cam.fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (fh / H)) * 180) / Math.PI;
  cam.aspect = fw / fh;
  cam.setViewOffset(fw, fh, ox, oy, W, H);
  cam.position.copy(pos);
  cam.lookAt(tgt);
  cam.updateMatrixWorld();
}
// Clave de cámara: K(tiempo, objetivo [x,y,z], ángulo (rad, 0 = de frente), radio, altura sobre el objetivo, cx, cy).
const K = (t, tgt, ang, r, h, cx, cy) => ({ v: t, t: V(tgt[0], tgt[1], tgt[2]), ang, r, h, cx: cx === undefined ? ENCUADRE.cx : cx, cy: cy === undefined ? ENCUADRE.cy : cy });
// Golpe de cámara al entrar a una toma: arranca `amt` más lejos y se clava en 0,6 s.
const kick = (t, c, amt = 0.2) => 1 + amt * (1 - out5(prog(t, c, c + 0.6)));
const orbit = (tgt, radius, height, ang) => V(tgt.x + Math.sin(ang) * radius, height, tgt.z + Math.cos(ang) * radius);
const pushed = (pos, tgt, k) => tgt.clone().add(pos.clone().sub(tgt).multiplyScalar(k));
// Respiración: deriva lenta para que la cámara nunca quede quieta.
const sway = (t, a = 0.25) => V(a * Math.sin(t * 0.37), a * 0.6 * Math.sin(t * 0.29 + 1), a * Math.cos(t * 0.31));
// Recorre las claves con io3 entre una y otra. t0 = inicio de la toma (golpe de entrada); undefined = sin golpe.
function camPath(S, t, keys, t0, fov = S.fov || 34, zoom = ENCUADRE.zoom, swayAmt = 0.2) {
  let i = 0;
  while (i < keys.length - 1 && t >= keys[i + 1].v) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const k = b === a ? 0 : io3(prog(t, a.v, b.v));
  const tgt = a.t.clone().lerp(b.t, k);
  const ang = lerp(a.ang, b.ang, k), r = lerp(a.r, b.r, k), h = lerp(a.h, b.h, k);
  let pos = V(tgt.x + Math.sin(ang) * r, tgt.y + h, tgt.z + Math.cos(ang) * r).add(sway(t, swayAmt));
  if (t0 !== undefined) pos = pushed(pos, tgt, kick(t, t0));
  aim(S.cam, pos, tgt, fov, lerp(a.cx, b.cx, k), lerp(a.cy, b.cy, k), zoom);
  return S.cam;
}

// ── Etiquetas HTML ancladas a puntos 3D («pins») ────────────────────────────────────────────────
// mkPin(set, desde, hasta, html, clase ("hot" | "dim" | ""), punto (Vector3 o función t → Vector3), dy px)
const PINS = [];
const _tmpV = new THREE.Vector3();
function mkPin(set, t0, t1, html, cls, at, dy = 0) {
  const layer = document.getElementById("pins");
  const el = document.createElement("div");
  el.className = "pin v-label " + (cls || "");
  el.innerHTML = html;
  layer.appendChild(el);
  const p = { set, t0, t1, el, at, dy, on: true };
  PINS.push(p);
  return p;
}
function drawPins(set, t, cam) {
  const Z = ENCUADRE.pins;
  for (const p of PINS) {
    const show = set && p.set === set && t >= p.t0 && t <= p.t1;
    if (!show) {
      if (p.on) { p.el.style.opacity = "0"; p.on = false; }
      continue;
    }
    const pt = typeof p.at === "function" ? p.at(t) : p.at;
    _tmpV.copy(pt).project(cam);
    const w = p.el.offsetWidth, h = p.el.offsetHeight;
    const x = Math.min(Z.x1 - w / 2, Math.max(Z.x0 + w / 2, ((_tmpV.x + 1) / 2) * W));
    const y = Math.min(Z.y1, Math.max(Z.y0 + h, ((1 - _tmpV.y) / 2) * H + p.dy));
    p.el.style.left = x.toFixed(1) + "px";
    p.el.style.top = y.toFixed(1) + "px";
    p.el.style.opacity = win(t, p.t0, p.t1, 0.3, 0.25).toFixed(3);
    p.on = true;
  }
}

// ── Texto sobre superficies 3D (canvas → textura; se redibuja cuando cargan las fuentes) ────────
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
function _wrap(ctx, text, maxW) {
  const words = text.split(" "), lines = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
// rows: [{ t: texto, f: "d" (display) | "m" (mono), w: peso, s: alto de letra en fracción del lienzo, c: "--ink", ls: espaciado px, wrap, gap }]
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
    if (bg) { ctx.fillStyle = cssv(bg); ctx.fillRect(0, 0, pw, ph); }
    if (border) {
      ctx.strokeStyle = cssv(border);
      ctx.lineWidth = Math.max(4, ph * 0.02);
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, pw - ctx.lineWidth, ph - ctx.lineWidth);
    }
    const maxW = pw * (1 - 2 * pad);
    const blocks = rows.map((r) => {
      let size = Math.round(r.s * ph), lines;
      for (let i = 0; i < 12; i++) { // si una palabra no entra, achica la letra hasta que entre
        ctx.font = `${r.w || (r.f === "m" ? 500 : 800)} ${size}px ${FONT[r.f || "d"]}`;
        ctx.letterSpacing = (r.ls || 0) + "px";
        lines = r.wrap ? _wrap(ctx, r.t, maxW) : [r.t];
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
      for (const ln of b.lines) { ctx.fillText(ln, x, y + b.size * 0.06); y += b.size * 1.12; }
      y += (b.r.gap || 0) * ph;
    }
    tex.needsUpdate = true;
  };
  draw();
  TEXTS.push(draw);
  return tex;
}
// Plano con texto que no afectan las luces. ww × wh en unidades del mundo. Para que mire a cámara: p.quaternion.copy(cam.quaternion).
function labelPlane(ww, wh, rows, o = {}) {
  const k = Math.min(256, 2048 / Math.max(ww, wh));
  const tex = textTex(Math.round(ww * k), Math.round(wh * k), rows, o);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 2;
  return m;
}

// ── Orquestación: qué set se ve en cada momento ────────────────────────────────────────────────
// tomas([[inicio, set], [inicio, null], …]). Cada toma sigue hasta la siguiente. null = tramo 2D: el canvas se oculta.
let TOMAS = [];
const HOOKS = []; // funciones (t) que corren en cada cuadro antes de dibujar (p. ej. el parpadeo de LEDs)
const alCuadro = (fn) => HOOKS.push(fn);
const tomas = (lista) => (TOMAS = lista.slice().sort((a, b) => a[0] - b[0]));
function tomaEn(t) {
  let i = 0;
  while (i < TOMAS.length - 1 && t >= TOMAS[i + 1][0]) i++;
  return TOMAS[i] || [0, null];
}
let _visible = true;
function draw3D(t) {
  if (!renderer) return;
  fontsCheck();
  const [t0, S] = tomaEn(t);
  if (!S || !S.draw) {
    if (_visible) { canvas.style.visibility = "hidden"; _visible = false; }
    drawPins(null, t, null);
    return;
  }
  if (!_visible) { canvas.style.visibility = "visible"; _visible = true; }
  HOOKS.forEach((f) => f(t));
  S.P.uTime.value = t;
  const cam = S.draw(t, t0);
  drawPins(S, t, cam);
  renderer.render(S.scene, cam);
}
// Ata el 3D a la timeline: un tween lineal de 0 a `fin` que llama a draw3D en cada cuadro. Dibuja el cuadro 0.
function atar3D(tl, fin) {
  const p = { t: 0 };
  tl.fromTo(p, { t: 0 }, { t: fin, duration: fin, ease: "none", immediateRender: false, onUpdate: () => draw3D(p.t) }, 0);
  draw3D(0);
}

// ── Contadores (HTML) atados a la timeline ─────────────────────────────────────────────────────
// contar(tl, el|"#id", desde, hasta, t0, dur, f = fmt). El valor final queda fijo al terminar.
// Para el cuadro 0, si el contador está en el gancho, usá rodillo() o arrancá con el valor real (miniatura honesta).
function contar(tl, el, desde, hasta, t0, dur, f = fmt) {
  el = typeof el === "string" ? document.querySelector(el) : el;
  const o = { v: desde };
  el.textContent = f(desde);
  tl.fromTo(o, { v: desde }, { v: hasta, duration: dur, ease: "power2.out", immediateRender: false, onUpdate: () => (el.textContent = f(o.v)) }, t0);
}
// rodillo(tl, el, "700", t0, dur): cada dígito gira a su velocidad y cae en su valor. El cuadro 0 ya muestra el valor final.
function rodillo(tl, el, digitos, t0 = 0.2, dur = 1.3) {
  el = typeof el === "string" ? document.querySelector(el) : el;
  const ds = String(digitos).split("");
  const o = { e: 1 };
  const draw = () => (el.textContent = ds.map((d, i) => (/\d/.test(d) ? Math.floor(+d + 10 * (2 + i) * o.e) % 10 : d)).join(""));
  draw();
  tl.fromTo(o, { e: 0 }, { e: 1, duration: dur, ease: "power3.out", immediateRender: false, onUpdate: draw }, t0);
}

window.M3 = { FORMATO, W, H, ENCUADRE, C, MAT, mat, V, std, box, shadowed, rnd, semilla, prog, out3, out5, in2, io3, lerp, win, bell, fase, fmt, fmtD, baseScene, addFloor, atenuarLuces, particles, mkSet, aim, K, camPath, kick, sway, orbit, pushed, mkPin, drawPins, labelPlane, textTex, tomas, alCuadro, draw3D, atar3D, contar, rodillo, renderer };
