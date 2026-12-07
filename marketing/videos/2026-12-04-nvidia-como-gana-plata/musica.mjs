// Música del short «¿De dónde saca la plata Nvidia?», sintetizada (sin samples ni licencias de terceros).
// Uso: node musica.mjs  →  assets/audio/musica.wav
// Electrónica a 118 BPM en mi menor, más enérgica que la de Vaca Muerta: bombo en negras, palmas en 2 y 4,
// hi-hat en semicorcheas, bajo con bombeo, arpegio pulsado y colchón. Golpe en cada corte de escena (con un
// barrido de ruido que coincide con el panel de transición), ticks en los contadores, impactos en los momentos
// 3D (joystick que cae y se tacha, billete que se parte, China que se apaga). Se vacía en la pregunta final.
import { writeFileSync } from "node:fs";

const SR = 44100;
const DUR = 52.3;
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
let seed = 20261204;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

// Tiempos del video (index.html)
const CUTS = [6.28, 7.84, 14.76, 21.24, 26.04, 32.22, 36.14, 42.52, 45.9, 49.9];
const T = { q: 42.52, placa: 45.9, logo: 49.9, end: DUR };
const COUNTS = [
  [0.2, 1.3], // rodillo 700
  [7.95, 2.5], // 0 → 115.800
  [15.0, 1.9], // 0 → 93 (cubos)
  [27.9, 1.2], // 0 → 52 %
  [34.1, 0.9], // 100 → 56
];
const IMPACTS = [
  [4.55, 0.42], // cae el joystick
  [5.45, 0.3], // se tacha
  [34.1, 0.45], // se parte el billete
  [41.55, 0.4], // China se apaga
];

const BPM = 118;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

// Intensidades
const drums = (t) => sm(0, 0.05, t) * (1 - sm(T.q - 0.1, T.q + 0.25, t));
const hats = (t) => sm(0, 0.05, t) * (0.55 + 0.45 * sm(7.6, 8.2, t)) * (1 - sm(T.q - 0.1, T.q + 0.2, t));
const arpG = (t) => (0.35 + 0.65 * sm(7.6, 8.4, t)) * (1 - 0.6 * sm(T.q, T.q + 0.6, t)) * (1 - sm(T.logo - 0.2, T.end, t));
const padG = (t) => sm(0, 0.05, t) * (1 - sm(T.end - 2.2, T.end - 0.05, t));
// Hueco breve en la pregunta «¿De dónde saca la plata?» para que el golpe del corte pegue más
const gap = (t) => 1 - 0.75 * (sm(6.2, 6.3, t) * (1 - sm(7.5, 7.84, t)));

// mi menor – do – sol – re (dos compases cada uno)
const PROG = [
  [64, 67, 71],
  [60, 64, 67],
  [62, 67, 71],
  [62, 66, 69],
];
const chordAt = (t) => (t >= T.q ? PROG[0] : PROG[Math.floor(t / (BAR * 2)) % 4]);
const rootAt = (t) => chordAt(t)[0] - 24;

// Bombeo (como un sidechain): la música respira con cada negra
const pump = (t) => {
  if (drums(t) < 0.05) return 1;
  const ph = (t % BEAT) / BEAT;
  return 0.45 + 0.55 * Math.min(1, ph / 0.45);
};

// ── Colchón ───────────────────────────────────────────────────────────────────
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const g = padG(t);
  if (g <= 0) continue;
  const notes = chordAt(t);
  const pos = (t % (BAR * 2)) / (BAR * 2);
  const xf = Math.min(1, pos * 40, (1 - pos) * 40) * 0.6 + 0.4;
  let sL = 0, sR = 0;
  notes.forEach((m, k) => {
    const f = hz(m);
    const det = 1 + 0.0026 * (k % 2 ? 1 : -1);
    for (let h = 1; h <= 4; h++) {
      const w = 1 / (h * h * 1.2);
      sL += w * Math.sin(TAU * f * h * det * t + k);
      sR += w * Math.sin(TAU * (f * h) / det * t + k * 1.3);
    }
  });
  const p = pump(t);
  L[i] += 0.032 * g * xf * sL * p * gap(t);
  R[i] += 0.032 * g * xf * sR * p * gap(t);
}

// ── Bajo en corcheas a contratiempo (con octava) ─────────────────────────────
for (let t0 = 0; t0 < T.q + 0.5; t0 += BEAT / 2) {
  const g = drums(t0) * gap(t0);
  if (g <= 0.01) continue;
  const step = Math.round(t0 / (BEAT / 2)) % 8;
  const f = hz(rootAt(t0) + (step % 2 ? 12 : 0) + (step === 7 ? 7 : 0));
  const i0 = Math.floor(t0 * SR);
  const len = Math.floor(BEAT * 0.42 * SR);
  let ph = 0;
  for (let k = 0; k < len && i0 + k < N; k++) {
    const tau = k / SR;
    const env = Math.min(1, tau / 0.005) * Math.exp(-tau / 0.12);
    ph += (TAU * f) / SR;
    const saw = Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.18 * Math.sin(3 * ph);
    const s = 0.085 * g * env * saw;
    L[i0 + k] += s;
    R[i0 + k] += s;
  }
}

// ── Batería ───────────────────────────────────────────────────────────────────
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
    L[i0 + k] += s * (1 - pan) * 2 * 0.5 + s * 0.5 * (1 - pan);
    R[i0 + k] += s * pan * 2 * 0.5 + s * 0.5 * pan;
    if (wet) {
      wetL[i0 + k] += s * wet;
      wetR[i0 + k] += s * wet;
    }
  }
}
const clap = (t0, g) => {
  for (const d of [0, 0.011, 0.022]) noiseHit(t0 + d, g * (d ? 0.6 : 1), 0.16, d === 0.022 ? 0.06 : 0.01, 0.9, 0.5, 0.25);
};
const hat = (t0, g, pan) => noiseHit(t0, g, 0.045, 0.011, 1.0, pan);

for (let b = 0; b * BEAT < T.q + 0.5; b++) {
  const t = b * BEAT;
  const g = drums(t) * gap(t);
  if (g > 0.01) {
    kick(t, 0.36 * g);
    if (b % 2 === 1 && t > 1.6) clap(t, 0.11 * g);
  }
  for (let s = 0; s < 4; s++) {
    const th = t + (s * BEAT) / 4;
    const gh = hats(th) * gap(th);
    if (gh > 0.01) hat(th, (s === 2 ? 0.06 : 0.032) * gh, s % 2 ? 0.35 : 0.65);
  }
}

// ── Arpegio pulsado (semicorcheas) ───────────────────────────────────────────
for (let t0 = 0; t0 < T.end - 1.0; t0 += BEAT / 4) {
  const g = arpG(t0) * gap(t0);
  if (g <= 0.01) continue;
  const step = Math.round(t0 / (BEAT / 4));
  if (t0 >= T.q && step % 2) continue; // en la pregunta, la mitad de notas
  const notes = chordAt(t0);
  const pat = [0, 1, 2, 1, 0, 2, 1, 2];
  const m = notes[pat[step % 8]] + 12 + (step % 16 >= 12 ? 12 : 0);
  const f = hz(m);
  const i0 = Math.floor(t0 * SR);
  const pan = 0.5 + 0.3 * Math.sin(step * 0.7);
  for (let k = 0; k < 0.22 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const env = Math.min(1, tau / 0.003) * Math.exp(-tau / 0.07);
    const s = 0.03 * g * env * (Math.sin(TAU * f * tau) + 0.3 * Math.sin(TAU * 2 * f * tau) + 0.12 * Math.sin(TAU * 3 * f * tau));
    L[i0 + k] += s * (1 - pan) * 1.4;
    R[i0 + k] += s * pan * 1.4;
    wetL[i0 + k] += s * 0.35;
    wetR[i0 + k] += s * 0.35;
  }
}

// ── Golpes en los cortes: bombo grave + barrido de ruido (whoosh del panel) ──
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
  const i0 = Math.floor(a * SR);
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
CUTS.forEach((c, i) => {
  const last = c >= T.placa;
  whoosh(c, last ? 0.05 : 0.09);
  boom(c, last ? 0.22 : 0.42);
  if (!last) noiseHit(c, 0.09, 0.3, 0.06, 0.6, 0.5, 0.4);
});
// Subida antes de «¿De dónde saca la plata?» (tono que asciende)
{
  const a = 5.4, b = 6.28;
  const i0 = Math.floor(a * SR);
  let ph = 0;
  for (let k = 0; k < (b - a) * SR; k++) {
    const tau = k / SR;
    const p = tau / (b - a);
    ph += (TAU * (220 * Math.pow(2, p * 2))) / SR;
    const s = 0.03 * p * p * Math.sin(ph);
    L[i0 + k] += s;
    R[i0 + k] += s;
    wetL[i0 + k] += s * 0.5;
    wetR[i0 + k] += s * 0.5;
  }
}
IMPACTS.forEach(([t, g]) => {
  boom(t, g * 0.8, 1.0);
  noiseHit(t, g * 0.18, 0.2, 0.03, 0.4, 0.5, 0.3);
});

// ── Ticks de los contadores (más espaciados al final) ─────────────────────────
function tick(t0, gain, f = 2600) {
  const i0 = Math.floor(t0 * SR);
  for (let k = 0; k < 0.03 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const s = gain * Math.exp(-tau / 0.005) * Math.sin(TAU * f * tau);
    L[i0 + k] += s;
    R[i0 + k] += s;
  }
}
for (const [a, d] of COUNTS) {
  const n = Math.max(6, Math.round(d / 0.06));
  for (let k = 0; k < n; k++) {
    const p = k / n;
    tick(a + d * (1 - Math.pow(1 - p, 2)), 0.075 * (1 - 0.45 * p), 2400 + 600 * p);
  }
  tick(a + d, 0.11, 3300); // llegada
}

// ── Pregunta final, placa y logo: notas largas ────────────────────────────────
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
note(T.q + 0.05, 76, 0.05, 0.55);
note(T.placa + 0.05, 71, 0.045, 0.45);
[64, 67, 71, 76].forEach((m, k) => note(T.logo + 0.05 + k * 0.06, m, 0.035, 0.35 + k * 0.1, 1.8));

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
  const t = i / SR;
  const out = 1 - sm(DUR - 1.2, DUR - 0.02, t);
  L[i] = Math.tanh((L[i] + 0.5 * wetL[i]) * out * 1.25);
  R[i] = Math.tanh((R[i] + 0.5 * wetR[i]) * out * 1.25);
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
