// Música del video largo «¿De dónde saca la plata Nvidia?», sintetizada (sin samples ni licencias de terceros).
// Uso: node musica.mjs  →  assets/audio/musica.wav
// Basada en la del short (electrónica a 118 BPM: bombo, palmas, hi-hat, bajo con bombeo, arpegio pulsado y colchón).
// Para que no canse en 7 minutos, cada capítulo cambia de tonalidad, progresión, patrón de batería, de bajo y de
// arpegio; cada placa de capítulo tiene subida + golpe + floreo del acorde nuevo, y el capítulo arranca con un platillo.
// Acentos en los cortes de toma (barrido que coincide con el panel de transición), ticks en los contadores e impactos
// en los momentos 3D. Baja la energía en los riesgos (batería rala, tonalidad más oscura) y en el cierre (sin batería).
// Los tiempos salen de assets/js/tiempos.js (el mismo archivo que usa index.html).
import { readFileSync, writeFileSync } from "node:fs";

new Function(readFileSync(new URL("./assets/js/tiempos.js", import.meta.url), "utf8"))();
const { T, PLATES, GAP, PLACA, LOGO, END, SHOTS, COUNTS, IMPACTS, SPL } = globalThis.TIEMPOS;

const SR = 44100;
const DUR = END;
const N = Math.ceil(SR * DUR);
const L = new Float32Array(N);
const R = new Float32Array(N);
const wetL = new Float32Array(N);
const wetR = new Float32Array(N);
const TAU = Math.PI * 2;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const sm = (a, b, t) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
let seed = 20261204;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

const BPM = 118;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

// ── Acordes ───────────────────────────────────────────────────────────────────
const NOTE = { C: 60, "C#": 61, Db: 61, D: 62, Eb: 63, E: 64, F: 65, "F#": 66, G: 67, Ab: 68, A: 69, Bb: 70, B: 71 };
const chord = (name) => {
  const minor = name.endsWith("m");
  let r = NOTE[minor ? name.slice(0, -1) : name];
  while (r < 57) r += 12;
  while (r > 68) r -= 12;
  return [r, r + (minor ? 3 : 4), r + 7];
};

// ── Secciones: una por capítulo (0 = gancho … 7 = cierre) ───────────────────────
const CFG = [
  { prog: ["Em", "C", "G", "D"], drums: "full", hats: 16, arp: "A", bass: "off", amp: 1.0 },
  { prog: ["Am", "F", "C", "G"], drums: "half", hats: 8, arp: "B", bass: "long", amp: 0.85 },
  { prog: ["Bm", "G", "D", "A"], drums: "full2", hats: 16, arp: "A", bass: "off", amp: 1.0 },
  { prog: ["Dm", "Bb", "F", "C"], drums: "full", hats: 16, arp: "C", bass: "eighth", amp: 1.0 },
  { prog: ["Gm", "Eb", "Bb", "F"], drums: "full", hats: 16, arp: "B16", bass: "off", amp: 1.0 },
  { prog: ["C#m", "A", "E", "B"], drums: "full2", hats: 16, arp: "A", bass: "eighth", amp: 1.0, alt: { at: T(285.7), prog: ["A", "E", "B", "C#m"], arp: "C" } },
  { prog: ["Fm", "Db", "Ab", "C"], drums: "sparse", hats: 8, arp: "Q", bass: "long", amp: 0.72 },
  { prog: ["Em", "C", "G", "D"], drums: "none", hats: 0, arp: "Q", bass: "none", amp: 0.6 },
];
const SEC = CFG.map((c, i) => ({ ...c, a: i === 0 ? 0 : PLATES[i - 1] + GAP, b: i < 7 ? PLATES[i] : DUR }));
const secAt = (t) => {
  for (let i = SEC.length - 1; i >= 0; i--) if (t >= SEC[i].a) return i;
  return 0;
};
const plateAt = (t) => PLATES.findIndex((p) => t >= p && t < p + GAP);
const progOf = (s, t) => (s.alt && t >= s.alt.at ? s.alt.prog : s.prog);
const arpOf = (s, t) => (s.alt && t >= s.alt.at ? s.alt.arp : s.arp);
const chordAt = (t) => {
  const pk = plateAt(t);
  if (pk >= 0) return chord(CFG[pk + 1].prog[0]);
  const s = SEC[secAt(t)];
  const p = progOf(s, t);
  return chord(p[Math.floor((t - s.a) / (BAR * 2)) % 4]);
};
const rootAt = (t) => chordAt(t)[0] - 24;

// Energía general: los riesgos y el cierre más bajos; sale al final
const master = (t) => {
  const s = SEC[secAt(t)];
  return s.amp * (1 - sm(DUR - 2.0, DUR - 0.05, t));
};
const drumsOn = (t) => plateAt(t) < 0 && SEC[secAt(t)].drums !== "none" && t < PLACA;

// Bombeo (como un sidechain): la música respira con cada negra de la sección
const pump = (t) => {
  if (!drumsOn(t)) return 1;
  const s = SEC[secAt(t)];
  const ph = ((t - s.a) % BEAT) / BEAT;
  const depth = s.drums === "sparse" ? 0.3 : 0.55;
  return 1 - depth + depth * Math.min(1, ph / 0.45);
};

// ── Colchón ───────────────────────────────────────────────────────────────────
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const notes = chordAt(t);
  const pk = plateAt(t);
  const g = master(t) * (pk >= 0 ? 1.35 : 1) * (secAt(t) >= 6 ? 1.25 : 1);
  const pos = ((t - SEC[secAt(t)].a) % (BAR * 2)) / (BAR * 2);
  const xf = Math.min(1, pos * 40, (1 - pos) * 40) * 0.6 + 0.4;
  let sL = 0, sR = 0;
  for (let k = 0; k < 3; k++) {
    const f = hz(notes[k]);
    const det = 1 + 0.0026 * (k % 2 ? 1 : -1);
    for (let h = 1; h <= 4; h++) {
      const w = 1 / (h * h * 1.2);
      sL += w * Math.sin(TAU * f * h * det * t + k);
      sR += w * Math.sin(((TAU * (f * h)) / det) * t + k * 1.3);
    }
  }
  const p = pump(t);
  L[i] += 0.03 * g * xf * sL * p;
  R[i] += 0.03 * g * xf * sR * p;
}

// ── Instrumentos ─────────────────────────────────────────────────────────────
function bassNote(t0, f, gain, len, dec) {
  const i0 = Math.floor(t0 * SR);
  let ph = 0;
  for (let k = 0; k < len * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const env = Math.min(1, tau / 0.005) * Math.exp(-tau / dec) * (1 - sm(len - 0.02, len, tau));
    ph += (TAU * f) / SR;
    const s = gain * env * (Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.18 * Math.sin(3 * ph));
    L[i0 + k] += s;
    R[i0 + k] += s;
  }
}
function kick(t0, gain) {
  const i0 = Math.floor(t0 * SR);
  let ph = 0;
  for (let k = 0; k < 0.4 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const f = 46 + 120 * Math.exp(-tau / 0.03);
    ph += (TAU * f) / SR;
    const s = gain * Math.exp(-tau / 0.14) * Math.sin(ph) + gain * 0.25 * Math.exp(-tau / 0.004) * rnd();
    L[i0 + k] += s;
    R[i0 + k] += s;
  }
}
function noiseHit(t0, gain, dur, decay, hpAmt, pan = 0.5, wet = 0) {
  const i0 = Math.floor(t0 * SR);
  let prev = 0, lp = 0;
  for (let k = 0; k < dur * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const n = rnd();
    const hp = n - prev * hpAmt;
    prev = n;
    lp += 0.5 * (hp - lp);
    const s = gain * Math.exp(-tau / decay) * lp;
    L[i0 + k] += s * (1 - pan);
    R[i0 + k] += s * pan;
    if (wet) {
      wetL[i0 + k] += s * wet;
      wetR[i0 + k] += s * wet;
    }
  }
}
const clap = (t0, g) => {
  for (const d of [0, 0.011, 0.022]) noiseHit(t0 + d, g * (d ? 0.6 : 1), 0.16, d === 0.022 ? 0.06 : 0.01, 0.9, 0.5, 0.25);
};
const hat = (t0, g, pan, open = false) => noiseHit(t0, g, open ? 0.2 : 0.045, open ? 0.06 : 0.011, 1.0, pan);
const crash = (t0, g) => noiseHit(t0, g, 1.6, 0.55, 0.97, 0.5, 0.35);
function pluck(t0, m, gain, pan, dec = 0.07, len = 0.22) {
  const f = hz(m);
  const i0 = Math.floor(t0 * SR);
  for (let k = 0; k < len * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const env = Math.min(1, tau / 0.003) * Math.exp(-tau / dec);
    const s = gain * env * (Math.sin(TAU * f * tau) + 0.3 * Math.sin(TAU * 2 * f * tau) + 0.12 * Math.sin(TAU * 3 * f * tau));
    L[i0 + k] += s * (1 - pan) * 1.4;
    R[i0 + k] += s * pan * 1.4;
    wetL[i0 + k] += s * 0.35;
    wetR[i0 + k] += s * 0.35;
  }
}

// ── Secciones: batería, bajo y arpegio con el patrón de cada capítulo ─────────
const ARP = {
  A: { step: 4, pat: [0, 1, 2, 1, 0, 2, 1, 2], oct: (s) => (s % 16 >= 12 ? 12 : 0), dec: 0.07 },
  B: { step: 2, pat: [0, 2, 1, 2], oct: (s) => (s % 8 >= 6 ? 12 : 0), dec: 0.12 },
  B16: { step: 4, pat: [0, 2, 1, 2, 0, 1, 2, 1], oct: () => -12, dec: 0.09 },
  C: { step: 4, pat: [0, 1, 2, 3, 2, 1], oct: () => 0, dec: 0.07 },
  Q: { step: 1, pat: [0, 1, 2, 1], oct: (s) => (s % 8 >= 4 ? 12 : 0), dec: 0.35 },
};
SEC.forEach((s, si) => {
  const end = Math.min(s.b, PLACA + (si === 7 ? 30 : 0));
  // Batería
  for (let b = 0; s.a + b * BEAT < Math.min(s.b, PLACA) - 0.02; b++) {
    const t = s.a + b * BEAT;
    const g = master(t) * Math.min(1, 0.35 + b * 0.33); // entra en un compás corto
    const bb = b % 4, bar = Math.floor(b / 4);
    if (s.drums === "full" || s.drums === "full2") {
      kick(t, 0.34 * g);
      if (bb === 1 || bb === 3) clap(t, 0.1 * g);
      if (s.drums === "full2" && bar % 2 === 1 && bb === 2) kick(t + BEAT * 0.75, 0.22 * g);
    } else if (s.drums === "half") {
      if (bb === 0) kick(t, 0.34 * g);
      if (bb === 2) {
        kick(t + BEAT / 2, 0.26 * g);
        clap(t, 0.085 * g);
      }
    } else if (s.drums === "sparse") {
      if (bb === 0 || bb === 2) kick(t, 0.24 * g);
      if (bb === 3) noiseHit(t, 0.05 * g, 0.05, 0.008, 0.5, 0.6);
    }
    if (s.hats) {
      for (let k = 0; k < 4; k++) {
        if (s.hats === 8 && k % 2) continue;
        const th = t + (k * BEAT) / 4;
        const open = s.drums === "full2" && k === 2;
        hat(th, (k === 2 ? 0.055 : 0.03) * g * (s.drums === "sparse" ? 0.6 : 1), k % 2 ? 0.35 : 0.65, open);
      }
    }
  }
  if (si > 0 && s.drums !== "none") {
    crash(s.a, 0.07 * s.amp);
    kick(s.a, 0.42 * s.amp);
  }
  // Bajo
  if (s.bass !== "none") {
    const st = s.bass === "long" ? BEAT * 2 : BEAT / 2;
    for (let t0 = s.a; t0 < Math.min(s.b, PLACA) - 0.05; t0 += st) {
      const g = master(t0);
      const step = Math.round((t0 - s.a) / st);
      const r = rootAt(t0 + 0.01);
      if (s.bass === "off") bassNote(t0, hz(r + (step % 2 ? 12 : 0) + (step % 8 === 7 ? 7 : 0)), 0.082 * g, BEAT * 0.42, 0.12);
      else if (s.bass === "eighth") bassNote(t0, hz(r + (step % 4 === 3 ? 12 : 0)), 0.075 * g, BEAT * 0.45, 0.1);
      else bassNote(t0, hz(r), 0.09 * g, BEAT * 1.9, 0.6);
    }
  }
  // Arpegio
  for (let t0 = s.a; t0 < end - 0.3; ) {
    const a = ARP[arpOf(s, t0)];
    const dt = BEAT / a.step;
    const step = Math.round((t0 - s.a) / dt);
    const notes = chordAt(t0 + 0.01);
    const idx = a.pat[step % a.pat.length];
    const m = (idx === 3 ? notes[0] + 12 : notes[idx]) + 12 + a.oct(step);
    const g = master(t0) * (si === 0 ? 0.35 + 0.65 * sm(6.5, 7.5, t0) : 1) * (t0 >= LOGO ? 1 - sm(LOGO, LOGO + 1.5, t0) : 1);
    if (g > 0.01) pluck(t0, m, 0.03 * g, 0.5 + 0.3 * Math.sin(step * 0.7), a.dec, a.step === 1 ? 0.9 : 0.25);
    t0 += dt;
  }
});

// ── Golpes y barridos ─────────────────────────────────────────────────────────
function boom(t0, gain, len = 1.6) {
  const i0 = Math.floor(t0 * SR);
  let ph = 0;
  for (let k = 0; k < len * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const f = 40 + 80 * Math.exp(-tau / 0.05);
    ph += (TAU * f) / SR;
    const env = Math.min(1, tau / 0.003) * Math.exp(-tau / 0.42);
    const s = gain * env * (Math.sin(ph) + 0.25 * Math.sin(2 * ph));
    L[i0 + k] += s;
    R[i0 + k] += s;
    wetL[i0 + k] += s * 0.2;
    wetR[i0 + k] += s * 0.2;
  }
}
function whoosh(tEnd, gain, len = 0.45) {
  const a = tEnd - len;
  const i0 = Math.max(0, Math.floor(a * SR));
  let lp = 0;
  for (let k = 0; k < (len + 0.25) * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const p = Math.min(1, tau / len);
    const env = p * p * (1 - sm(len, len + 0.25, tau));
    lp += (0.03 + 0.4 * p) * (rnd() - lp);
    const s = gain * env * lp;
    const pan = 0.2 + 0.6 * p;
    L[i0 + k] += s * (1 - pan) * 1.4;
    R[i0 + k] += s * pan * 1.4;
    wetL[i0 + k] += s * 0.3;
    wetR[i0 + k] += s * 0.3;
  }
}
function riser(a, b, gain, f0 = 220) {
  const i0 = Math.floor(a * SR);
  let ph = 0;
  for (let k = 0; k < (b - a) * SR && i0 + k < N; k++) {
    const p = k / SR / (b - a);
    ph += (TAU * (f0 * Math.pow(2, p * 2))) / SR;
    const s = gain * p * p * Math.sin(ph);
    L[i0 + k] += s;
    R[i0 + k] += s;
    wetL[i0 + k] += s * 0.5;
    wetR[i0 + k] += s * 0.5;
  }
}
// Cortes de toma (los que no son placa)
SHOTS.forEach(([v], i) => {
  if (i === 0 || SPL.some((s) => Math.abs(s - v) < 0.05)) return;
  const c = T(v);
  const g = c > T(322) ? 0.6 : 1;
  whoosh(c, 0.06 * g);
  boom(c, 0.2 * g, 1.0);
});
// Placas de capítulo: subida, golpe grande, floreo del acorde nuevo
PLATES.forEach((p, k) => {
  riser(p - 1.5, p, 0.028);
  whoosh(p, 0.1);
  boom(p, 0.46);
  noiseHit(p, 0.08, 0.3, 0.06, 0.6, 0.5, 0.4);
  const ch = chord(CFG[k + 1].prog[0]);
  [0, 1, 2, 3, 4, 5].forEach((j) => pluck(p + 0.35 + j * BEAT / 4, (j % 3 === 0 && j ? 12 : 0) + ch[j % 3] + 12 + (j >= 3 ? 12 : 0), 0.04, 0.3 + j * 0.08, 0.15, 0.6));
  whoosh(p + GAP, 0.06, 0.35);
});
IMPACTS.forEach(([v, g]) => {
  const t = T(v);
  const k = t > T(322) ? 0.75 : 1;
  boom(t, g * 0.8 * k, 1.0);
  noiseHit(t, g * 0.18 * k, 0.2, 0.03, 0.4, 0.5, 0.3);
});
// Ticks de los contadores
function tick(t0, gain, f = 2600) {
  const i0 = Math.floor(t0 * SR);
  for (let k = 0; k < 0.03 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const s = gain * Math.exp(-tau / 0.005) * Math.sin(TAU * f * tau);
    L[i0 + k] += s;
    R[i0 + k] += s;
  }
}
for (const [v, d] of COUNTS) {
  const a = T(v);
  const n = Math.max(6, Math.round(d / 0.06));
  for (let k = 0; k < n; k++) {
    const p = k / n;
    tick(a + d * (1 - Math.pow(1 - p, 2)), 0.07 * (1 - 0.45 * p), 2400 + 600 * p);
  }
  tick(a + d, 0.1, 3300);
}

// ── Placa de fuentes y logo: notas largas ─────────────────────────────────────
function note(t0, m, gain, pan, dec = 1.3) {
  const i0 = Math.floor(t0 * SR);
  const f = hz(m);
  for (let k = 0; k < 4 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const env = Math.min(1, tau / 0.006) * Math.exp(-tau / dec);
    const s = gain * env * (Math.sin(TAU * f * tau) + 0.35 * Math.exp(-tau / 0.4) * Math.sin(TAU * 2 * f * tau));
    L[i0 + k] += s * (1 - pan);
    R[i0 + k] += s * pan;
    wetL[i0 + k] += s * 0.5 * pan;
    wetR[i0 + k] += s * 0.5 * (1 - pan);
  }
}
note(PLACA + 0.05, 71, 0.045, 0.45);
[64, 67, 71, 76].forEach((m, k) => note(LOGO + 0.05 + k * 0.06, m, 0.035, 0.35 + k * 0.1, 1.8));

// ── Espacio (ecos cortos) ─────────────────────────────────────────────────────
for (const [dl, fb] of [[BEAT * 0.75, 0.32], [BEAT * 0.5, 0.24]]) {
  const d = Math.floor(dl * SR);
  for (let i = 0; i + d < N; i++) {
    wetL[i + d] += wetR[i] * fb;
    wetR[i + d] += wetL[i] * fb;
  }
}

// ── Mezcla y salida ───────────────────────────────────────────────────────────
let peak = 0;
for (let i = 0; i < N; i++) {
  L[i] = Math.tanh((L[i] + 0.5 * wetL[i]) * 1.25);
  R[i] = Math.tanh((R[i] + 0.5 * wetR[i]) * 1.25);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.89 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + N * 4, 4);
buf.write("WAVEfmt ", 8);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(L[i] * norm * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(R[i] * norm * 32767), 46 + i * 4);
}
writeFileSync(new URL("./assets/audio/musica.wav", import.meta.url), buf);
console.log("musica.wav", DUR.toFixed(2), "s · pico", peak.toFixed(3));
