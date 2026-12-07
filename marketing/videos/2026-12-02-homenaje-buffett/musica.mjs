// Música del homenaje, sintetizada (sin samples ni licencias de terceros).
// Uso: node musica.mjs  →  assets/audio/musica.wav
// Colchón cálido en re mayor + notas sueltas tipo piano. Los acordes cambian con las escenas.
// Silencio desde «Hace unas semanas escribió» hasta la segunda parte de la cita; resuelve en re con la firma.
import { writeFileSync } from "node:fs";

const SR = 44100;
const DUR = 51.1;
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

const T = {
  cut: 28.8, // fin del 99 %
  silent: 29.4, // «Hace unas semanas escribió:» y primera parte de la cita, sin música
  back: 37.0, // «Agradecele…»
  firma: 43.2, // resolución en re
  end: DUR,
};

// Acordes (MIDI) alineados con los cortes de escena
const D = [50, 57, 62, 66];
const Bm = [47, 54, 59, 62];
const G = [43, 50, 59, 62];
const A = [45, 52, 61, 64];
const CHORDS = [
  [0, D], [4.1, Bm], [7.15, G], [10.15, A], [15.15, D], [21.55, Bm], [24.9, G], [27.0, A],
  [37.0, G], [40.4, A], [43.2, D],
];

// Volumen general del colchón a lo largo del video
const level = (t) => {
  const a = sm(0, 1.2, t) * (1 - sm(T.cut, T.silent, t));
  const b = 0.75 * sm(T.back, T.back + 2.5, t) * (1 - sm(T.end - 2.2, T.end - 0.1, t));
  const lift = 1 + 0.25 * sm(15.5, 20.9, t) * (1 - sm(21.5, 24, t)); // leve subida con la curva
  return (a * lift + b) * (1 + 0.15 * sm(T.firma - 0.5, T.firma + 1, t));
};

// ── Colchón ───────────────────────────────────────────────────────────────────
for (let c = 0; c < CHORDS.length; c++) {
  const [t0, notes] = CHORDS[c];
  const t1 = c + 1 < CHORDS.length ? CHORDS[c + 1][0] : DUR;
  const i0 = Math.floor(Math.max(0, t0 - 0.6) * SR);
  const i1 = Math.min(N, Math.floor((t1 + 1.2) * SR));
  for (let i = i0; i < i1; i++) {
    const t = i / SR;
    const env = sm(t0 - 0.6, t0 + 0.9, t) * (1 - sm(t1 - 0.2, t1 + 1.2, t));
    const g = env * level(t);
    if (g <= 0) continue;
    let sL = 0;
    let sR = 0;
    notes.forEach((m, k) => {
      const f = hz(m);
      const det = 1 + 0.0018 * (k % 2 ? 1 : -1);
      for (let h = 1; h <= 4; h++) {
        const w = 1 / (h * h * 1.3);
        sL += w * Math.sin(TAU * f * h * det * t + k);
        sR += w * Math.sin(TAU * f * h / det * t + k * 1.7);
      }
    });
    const breathe = 0.9 + 0.1 * Math.sin(TAU * 0.13 * t);
    L[i] += 0.07 * g * breathe * sL;
    R[i] += 0.07 * g * breathe * sR;
  }
}

// ── Notas tipo piano (arpegio lento) ──────────────────────────────────────────
function note(t0, m, gain, pan) {
  const i0 = Math.floor(t0 * SR);
  const f = hz(m);
  for (let k = 0; k < 3.5 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const env = Math.min(1, tau / 0.006) * Math.exp(-tau / 0.9);
    const s =
      gain * env * (Math.sin(TAU * f * tau) + 0.45 * Math.exp(-tau / 0.4) * Math.sin(TAU * 2 * f * tau) + 0.18 * Math.exp(-tau / 0.2) * Math.sin(TAU * 3.01 * f * tau));
    L[i0 + k] += s * (1 - pan);
    R[i0 + k] += s * pan;
    wetL[i0 + k] += s * 0.5 * pan;
    wetR[i0 + k] += s * 0.5 * (1 - pan);
  }
}
const chordAt = (t) => {
  let ch = D;
  for (const [t0, n] of CHORDS) if (t >= t0) ch = n;
  return ch;
};
let step = 0;
for (let t = 0.6; t < T.cut - 0.8; t += 1.0, step++) {
  const ch = chordAt(t);
  const m = ch[[1, 2, 3, 2][step % 4]] + 12;
  note(t, m, 0.055 * level(t), step % 2 ? 0.35 : 0.65);
}
// Con la firma: tres notas que resuelven
[[T.firma, 74], [T.firma + 0.9, 78], [T.firma + 1.8, 81], [T.firma + 3.0, 74], [T.firma + 4.4, 69]].forEach(([t, m], k) => note(t, m, 0.06, k % 2 ? 0.4 : 0.6));

// ── Campana suave cuando la curva llega a 2024 ────────────────────────────────
function bell(t0, m, gain) {
  const i0 = Math.floor(t0 * SR);
  const f = hz(m);
  for (let k = 0; k < 4 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const env = Math.min(1, tau / 0.004) * Math.exp(-tau / 1.4);
    const s = gain * env * (Math.sin(TAU * f * tau) + 0.35 * Math.sin(TAU * 2.76 * f * tau) * Math.exp(-tau / 0.5) + 0.2 * Math.sin(TAU * 5.4 * f * tau) * Math.exp(-tau / 0.25));
    L[i0 + k] += s;
    R[i0 + k] += s;
    wetL[i0 + k] += s * 0.6;
    wetR[i0 + k] += s * 0.6;
  }
}
bell(20.9, 86, 0.05);

// ── Espacio (ecos cortos) ─────────────────────────────────────────────────────
for (const [dl, fb] of [[0.29, 0.38], [0.41, 0.33], [0.67, 0.25]]) {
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
  const out = 1 - sm(DUR - 1.5, DUR - 0.05, t);
  L[i] = Math.tanh((L[i] + 0.6 * wetL[i]) * out * 1.4);
  R[i] = Math.tanh((R[i] + 0.6 * wetR[i]) * out * 1.4);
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
