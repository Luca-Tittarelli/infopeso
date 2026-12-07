// Música del short «Qué le espera a Vaca Muerta», sintetizada (sin samples ni licencias de terceros).
// Uso: node musica.mjs  →  assets/audio/musica.wav
// Base electrónica sobria a 100 BPM en re menor: colchón, bajo en corcheas, bombo suave y hi-hat de ruido.
// Ticks en los contadores (724.000, 180.000 → 550.000, 1.500.000 y 1.000.000), un soplo que sube mientras
// se construye el caño, golpe grave cuando el contador llega a 1.500.000. Se aquieta en la escena 6.
import { writeFileSync } from "node:fs";

const SR = 44100;
const DUR = 60.4;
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
let seed = 20261203;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

// Tiempos del video (segundos, de locucion.json e index.html)
const T = {
  s2: 8.28,
  s3: 13.84,
  build: [16.12, 21.0], // el caño se construye
  millon: 32.0, // el contador llega a 1.500.000 (meta de producción del país) → golpe grave
  s5: 39.2,
  s6: 48.48, // se aquieta
  placa: 55.25,
  logo: 58.1,
  end: DUR,
};
// Contadores: [inicio, duración]
const COUNTS = [
  [8.8, 1.9], // 724.000
  [24.6, 1.8], // 180.000 → 550.000
  [29.3, 2.7], // 0 → 1.500.000
  [33.4, 1.5], // 0 → 1.000.000 para exportar
];

const BPM = 100;
const BEAT = 60 / BPM;

// Intensidad de la base rítmica y del colchón
const drums = (t) => sm(0.0, 0.4, t) * (1 - sm(T.s6 - 0.3, T.s6 + 1.0, t)) * (0.85 + 0.15 * sm(T.s2, T.s2 + 1, t));
const hats = (t) => sm(T.s3 - 0.2, T.s3 + 0.8, t) * (1 - sm(T.s6 - 0.3, T.s6 + 0.6, t));
const pad = (t) => sm(0, 0.3, t) * (1 - 0.35 * sm(T.s6, T.s6 + 1.5, t)) * (1 - sm(T.logo - 0.4, T.end - 0.1, t));

// Acordes (MIDI): re menor – si bemol – fa – do, dos compases cada uno
const Am = [57, 62, 65]; // re menor (nombre heredado: es el acorde de reposo)
const F = [58, 62, 65];
const C = [57, 60, 65];
const G = [55, 60, 64];
const PROG = [Am, F, C, G];
const BAR = BEAT * 4;
const chordAt = (t) => (t >= T.s6 ? Am : PROG[Math.floor(t / (BAR * 2)) % 4]);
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
for (let t0 = 0; t0 < T.s6 + 1; t0 += BEAT / 2) {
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
for (let b = 0; b * BEAT < T.s6 + 1; b++) {
  const t = b * BEAT;
  const g = drums(t);
  if (g > 0.01) kick(t, 0.32 * g);
  const th = t + BEAT / 2;
  const gh = hats(th);
  if (gh > 0.01) hat(th, 0.05 * gh, b % 2 ? 0.35 : 0.65);
}

// ── Golpe grave: el contador llega a 1.000.000 ──────────────────────────────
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
boom(T.millon, 0.5);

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

// ── Soplo que sube mientras se construye el caño (ruido filtrado + tono que asciende) ──
{
  const [a, b] = T.build;
  const i0 = Math.floor(a * SR);
  let lp = 0;
  let ph = 0;
  for (let k = 0; k < (b - a + 0.8) * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const p = Math.min(1, tau / (b - a));
    const env = sm(0, 0.6, tau) * (0.3 + 0.7 * p) * (1 - sm(b - a, b - a + 0.8, tau));
    const n = rnd();
    lp += (0.02 + 0.18 * p) * (n - lp); // paso bajo que se abre
    ph += (TAU * (110 * Math.pow(2, p * 1.0))) / SR;
    const s = 0.05 * env * lp + 0.018 * env * Math.sin(ph);
    L[i0 + k] += s * 0.9;
    R[i0 + k] += s;
    wetL[i0 + k] += s * 0.4;
    wetR[i0 + k] += s * 0.4;
  }
}

// ── Escena 6: notas sueltas, sin ritmo ────────────────────────────────────────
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
note(T.s6 + 0.1, 69, 0.05, 0.55);
note(53.28, 65, 0.04, 0.45);
note(T.placa, 62, 0.04, 0.5);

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
