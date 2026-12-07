// Música del short «Argentina LNG», sintetizada (sin samples ni licencias de terceros).
// Uso: node musica.mjs  →  assets/audio/musica.wav
// Base electrónica sobria a 96 BPM en la menor: colchón, bajo en corcheas, bombo suave y hi-hat de ruido.
// Golpe grave cuando entra la barra de Argentina LNG, tick en los count-up, tono que baja con los −162 °C.
// Se aquieta en la escena 5 («Por ahora, es una firma») y se apaga con el logo.
import { writeFileSync } from "node:fs";

const SR = 44100;
const DUR = 60.2;
const N = Math.floor(SR * DUR);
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
// Ruido determinista (mismo archivo en cada corrida)
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

// Tiempos del video (segundos, de locucion.json e index.html)
const T = {
  s2: 12.72, // «¿Es mucho?»
  lng: 18.4, // entra la barra de Argentina LNG («Más que todas las reservas») → golpe grave
  s3: 25.92,
  s4: 35.52,
  s5: 51.84, // se aquieta
  placa: 55.95,
  logo: 57.9,
  end: DUR,
};
// Count-up: [inicio, duración]
const COUNTS = [
  [6.7, 1.8], // US$ 50.750 millones
  [18.4, 0.7], // barra Argentina LNG
  [19.05, 0.7], // reservas
  [21.5, 0.7], // Qatar
  [43.5, 2.4], // 524 km
];
const FRIO = [30.7, 1.7]; // 15 °C → −162 °C

const BPM = 96;
const BEAT = 60 / BPM;

// Intensidad de la base rítmica y del colchón
const drums = (t) => sm(0.0, 0.4, t) * (1 - sm(T.s5 - 0.3, T.s5 + 1.0, t)) * (0.85 + 0.15 * sm(T.s2, T.s2 + 1, t));
const hats = (t) => sm(T.s2 - 0.2, T.s2 + 0.8, t) * (1 - sm(T.s5 - 0.3, T.s5 + 0.6, t));
const pad = (t) => sm(0, 0.3, t) * (1 - 0.35 * sm(T.s5, T.s5 + 1.5, t)) * (1 - sm(T.logo - 0.4, T.end - 0.1, t));

// Acordes (MIDI): la menor – fa – do – sol, dos compases cada uno
const Am = [57, 60, 64];
const F = [53, 57, 60];
const C = [55, 60, 64];
const G = [55, 59, 62];
const PROG = [Am, F, C, G];
const BAR = BEAT * 4;
const chordAt = (t) => (t >= T.s5 ? Am : PROG[Math.floor(t / (BAR * 2)) % 4]);
const rootAt = (t) => chordAt(t)[0] - 24;

// ── Colchón ───────────────────────────────────────────────────────────────────
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const g = pad(t);
  if (g <= 0) continue;
  const notes = chordAt(t);
  // fundido corto entre acordes para que no haya clics
  const pos = (t % (BAR * 2)) / (BAR * 2);
  const xf = Math.min(1, pos * 40, (1 - pos) * 40) * 0.6 + 0.4;
  let sL = 0;
  let sR = 0;
  notes.forEach((m, k) => {
    const f = hz(m);
    const det = 1 + 0.0021 * (k % 2 ? 1 : -1);
    for (let h = 1; h <= 3; h++) {
      const w = 1 / (h * h * 1.4);
      sL += w * Math.sin(TAU * f * h * det * t + k);
      sR += w * Math.sin(TAU * (f * h) / det * t + k * 1.3);
    }
  });
  const breathe = 0.88 + 0.12 * Math.sin(TAU * 0.11 * t);
  L[i] += 0.045 * g * breathe * xf * sL;
  R[i] += 0.045 * g * breathe * xf * sR;
}

// ── Bajo en corcheas ──────────────────────────────────────────────────────────
for (let t0 = 0; t0 < T.s5 + 1; t0 += BEAT / 2) {
  const g = drums(t0);
  if (g <= 0.01) continue;
  const f = hz(rootAt(t0) + (Math.round(t0 / (BEAT / 2)) % 8 === 7 ? 7 : 0));
  const i0 = Math.floor(t0 * SR);
  const len = Math.floor(BEAT * 0.45 * SR);
  for (let k = 0; k < len && i0 + k < N; k++) {
    const tau = k / SR;
    const env = Math.min(1, tau / 0.008) * Math.exp(-tau / 0.16);
    const s = 0.11 * g * env * (Math.sin(TAU * f * tau) + 0.25 * Math.sin(TAU * 2 * f * tau));
    L[i0 + k] += s;
    R[i0 + k] += s;
  }
}

// ── Bombo suave (negras) y hi-hat (corcheas a contratiempo) ──────────────────
function kick(t0, gain) {
  const i0 = Math.floor(t0 * SR);
  let ph = 0;
  for (let k = 0; k < 0.35 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const f = 48 + 90 * Math.exp(-tau / 0.035);
    ph += (TAU * f) / SR;
    const s = gain * Math.exp(-tau / 0.12) * Math.sin(ph);
    L[i0 + k] += s;
    R[i0 + k] += s;
  }
}
function hat(t0, gain, pan) {
  const i0 = Math.floor(t0 * SR);
  let prev = 0;
  for (let k = 0; k < 0.05 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const n = rnd();
    const hp = n - prev; // pasa altos simple
    prev = n;
    const s = gain * Math.exp(-tau / 0.012) * hp;
    L[i0 + k] += s * (1 - pan);
    R[i0 + k] += s * pan;
  }
}
for (let b = 0; b * BEAT < T.s5 + 1; b++) {
  const t = b * BEAT;
  const g = drums(t);
  if (g > 0.01) kick(t, 0.32 * g);
  const th = t + BEAT / 2;
  const gh = hats(th);
  if (gh > 0.01) hat(th, 0.05 * gh, b % 2 ? 0.35 : 0.65);
}

// ── Golpe grave: entra la barra de Argentina LNG ──────────────────────────────
function boom(t0, gain) {
  const i0 = Math.floor(t0 * SR);
  let ph = 0;
  for (let k = 0; k < 2.2 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const f = 38 + 70 * Math.exp(-tau / 0.06);
    ph += (TAU * f) / SR;
    const env = Math.min(1, tau / 0.004) * Math.exp(-tau / 0.55);
    const s = gain * env * (Math.sin(ph) + 0.2 * Math.sin(2 * ph));
    L[i0 + k] += s;
    R[i0 + k] += s;
    wetL[i0 + k] += s * 0.25;
    wetR[i0 + k] += s * 0.25;
  }
}
boom(T.lng, 0.5);

// ── Ticks de los count-up (más espaciados al final, como el conteo) ───────────
function tick(t0, gain, f = 2400) {
  const i0 = Math.floor(t0 * SR);
  for (let k = 0; k < 0.03 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const s = gain * Math.exp(-tau / 0.006) * Math.sin(TAU * f * tau);
    L[i0 + k] += s;
    R[i0 + k] += s;
  }
}
for (const [a, d] of COUNTS) {
  const n = Math.max(5, Math.round(d / 0.075));
  for (let k = 0; k < n; k++) {
    const p = k / n;
    const t = a + d * (1 - Math.pow(1 - p, 2)); // se frena hacia el final
    tick(t, 0.07 * (1 - 0.5 * p));
  }
}

// ── −162 °C: tono agudo que baja durante el conteo, con ticks graves ──────────
{
  const [a, d] = FRIO;
  const i0 = Math.floor(a * SR);
  let ph = 0;
  for (let k = 0; k < (d + 0.6) * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const f = 1500 * Math.pow(220 / 1500, Math.min(1, tau / d));
    ph += (TAU * f) / SR;
    const env = sm(0, 0.15, tau) * (1 - sm(d, d + 0.6, tau));
    const s = 0.035 * env * Math.sin(ph);
    L[i0 + k] += s;
    R[i0 + k] += s;
    wetL[i0 + k] += s * 0.5;
    wetR[i0 + k] += s * 0.5;
  }
  for (let k = 0; k < 18; k++) tick(a + d * (1 - Math.pow(1 - k / 18, 2)), 0.05, 1400);
}

// ── Escena 5: una nota sola, sin ritmo ────────────────────────────────────────
function note(t0, m, gain, pan) {
  const i0 = Math.floor(t0 * SR);
  const f = hz(m);
  for (let k = 0; k < 3.5 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const env = Math.min(1, tau / 0.006) * Math.exp(-tau / 1.0);
    const s = gain * env * (Math.sin(TAU * f * tau) + 0.35 * Math.exp(-tau / 0.4) * Math.sin(TAU * 2 * f * tau));
    L[i0 + k] += s * (1 - pan);
    R[i0 + k] += s * pan;
    wetL[i0 + k] += s * 0.5 * pan;
    wetR[i0 + k] += s * 0.5 * (1 - pan);
  }
}
note(T.s5 + 0.1, 69, 0.05, 0.55);
note(T.placa, 64, 0.04, 0.45);

// ── Espacio (ecos cortos) ─────────────────────────────────────────────────────
for (const [dl, fb] of [[0.31, 0.35], [0.47, 0.28]]) {
  const d = Math.floor(dl * SR);
  for (let i = 0; i + d < N; i++) {
    wetL[i + d] += wetR[i] * fb;
    wetR[i + d] += wetL[i] * fb;
  }
}

// ── Mezcla y salida ───────────────────────────────────────────────────────────
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const out = 1 - sm(DUR - 1.6, DUR - 0.05, t);
  L[i] = Math.tanh((L[i] + 0.5 * wetL[i]) * out * 1.3);
  R[i] = Math.tanh((R[i] + 0.5 * wetR[i]) * out * 1.3);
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
console.log("musica.wav", DUR, "s · pico", peak.toFixed(3));
