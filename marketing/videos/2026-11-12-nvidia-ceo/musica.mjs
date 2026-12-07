// Música de suspenso del reel, sintetizada (sin samples ni licencias de terceros).
// Uso: node musica.mjs  →  assets/audio/musica.wav
// Los tiempos de T siguen a la locución (assets/audio/locucion.mp3). Si cambia la voz, se ajustan acá.
import { writeFileSync } from "node:fs";

const SR = 44100;
const DUR = 54.5;
const N = Math.floor(SR * DUR);
const L = new Float32Array(N);
const R = new Float32Array(N);
const wetL = new Float32Array(N);
const wetR = new Float32Array(N);

const T = {
  tickStart: 10.4, // «Todo había empezado el fin de semana»
  riser1: 19.2,
  reveal: Number(process.env.T_REVEAL ?? 21.0), // «espía china»
  riser2: 34.9,
  hit2: Number(process.env.T_HIT2 ?? 36.6), // «setecientos mil millones»
  cut: 39.12, // silencio antes de «¿Y él?»
  back: 40.1, // «Según Trump…»
  pulseBack: 45.57, // «Pero el martes…»
  end: 50.85, // fin de la voz
};

let seed = 20261112;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed / 4294967296) * 2 - 1;
};
const sm = (a, b, t) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const TAU = Math.PI * 2;

// ── Colchón grave (re) + tensión de segunda menor ─────────────────────────────
const D2 = 73.42;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  // A: desde el inicio hasta el corte. B: vuelve suave después de «¿Y él?».
  const gateA = 1 - sm(T.cut, T.cut + 0.06, t);
  const gateB = sm(T.back, T.back + 2.5, t) * (1 - sm(T.end + 0.6, DUR - 0.2, t));
  const inten = sm(8, 36, t); // la tensión crece hasta la cifra
  const ampA = sm(0, 2.5, t) * (0.5 + 0.5 * inten) * gateA;
  const ampB = 0.55 * gateB;
  const amp = ampA + ampB;
  if (amp <= 0) continue;
  const lfo = 0.85 + 0.15 * Math.sin(TAU * 0.11 * t);
  const bright = 1.3 - 0.75 * (t < T.cut ? inten : 0.4);
  let a = 0;
  let b = 0;
  for (let n = 1; n <= 8; n++) {
    const w = (1 / n) * Math.exp(-(n - 1) * bright);
    a += w * Math.sin(TAU * D2 * 0.9975 * n * t);
    b += w * Math.sin(TAU * D2 * 1.0025 * n * t + 1.3);
  }
  const fifth = 0.22 * Math.sin(TAU * 110 * t);
  // Segunda menor (mi bemol) entra con la revelación; batido agudo re/mi bemol, muy bajo.
  const ten = sm(18.2, T.reveal, t) * gateA + 0.8 * gateB;
  const eb = 0.2 * ten * Math.sin(TAU * 155.56 * t) * (0.8 + 0.2 * Math.sin(TAU * 4.7 * t));
  const hiAmp = 0.035 * (sm(14, 30, t) * gateA + 1.4 * gateB) * (0.6 + 0.4 * Math.sin(TAU * 0.23 * t));
  const hiL = hiAmp * (Math.sin(TAU * 587.33 * t) + Math.sin(TAU * 622.25 * t));
  const hiR = hiAmp * (Math.sin(TAU * 587.33 * t + 0.9) + Math.sin(TAU * 623.1 * t));
  L[i] += 0.3 * amp * lfo * (a * 0.8 + b * 0.2 + fifth) + eb + hiL;
  R[i] += 0.3 * amp * lfo * (a * 0.2 + b * 0.8 + fifth) + eb + hiR;
}

// ── Latido ────────────────────────────────────────────────────────────────────
function thump(t0, gain, base = 46, len = 0.5, decay = 0.15) {
  const i0 = Math.floor(t0 * SR);
  let ph = 0;
  for (let k = 0; k < len * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const f = base + 70 * Math.exp(-tau / 0.03);
    ph += (TAU * f) / SR;
    const env = Math.exp(-tau / decay) * Math.min(1, tau / 0.003);
    const s = gain * env * (Math.sin(ph) + 0.35 * Math.sin(2 * ph) + 0.12 * Math.sin(3 * ph));
    L[i0 + k] += s;
    R[i0 + k] += s;
  }
}
for (let t0 = 0.5; t0 < T.cut - 0.4; t0 += 1.0) {
  const g = 0.32 + 0.3 * sm(0, 34, t0);
  thump(t0, g);
  thump(t0 + 0.27, g * 0.6, 42);
}
for (let t0 = T.pulseBack; t0 < T.end - 0.3; t0 += 1.0) {
  thump(t0, 0.5);
  thump(t0 + 0.27, 0.3, 42);
}

// ── Tic de reloj ──────────────────────────────────────────────────────────────
let tickN = 0;
for (let t0 = T.tickStart; t0 < T.cut - 0.1; t0 += 0.5, tickN++) {
  const i0 = Math.floor(t0 * SR);
  const g = (tickN % 2 ? 0.05 : 0.085) * (0.6 + 0.4 * sm(T.tickStart, 34, t0));
  const pan = tickN % 2 ? 0.3 : 0.7;
  let prev = 0;
  for (let k = 0; k < 0.02 * SR && i0 + k < N; k++) {
    const x = rnd();
    const hp = x - prev; // pasa-altos de un polo
    prev = x;
    const s = g * hp * Math.exp(-k / (0.004 * SR));
    L[i0 + k] += s * (1 - pan);
    R[i0 + k] += s * pan;
    wetL[i0 + k] += s * 0.6 * pan;
    wetR[i0 + k] += s * 0.6 * (1 - pan);
  }
}

// ── Subidas de ruido y golpes ─────────────────────────────────────────────────
function riser(t0, t1, gain) {
  const i0 = Math.floor(t0 * SR);
  const len = Math.floor((t1 - t0) * SR);
  let lp = 0;
  for (let k = 0; k < len && i0 + k < N; k++) {
    const x = k / len;
    const c = 0.01 + 0.25 * x * x; // el filtro se abre
    lp += c * (rnd() - lp);
    const s = gain * x * x * lp;
    L[i0 + k] += s;
    R[i0 + k] += s * 0.9;
  }
}
function hit(t0, gain) {
  const i0 = Math.floor(t0 * SR);
  let ph = 0;
  let lp = 0;
  for (let k = 0; k < 3.2 * SR && i0 + k < N; k++) {
    const tau = k / SR;
    const f = 36 + 60 * Math.exp(-tau / 0.07);
    ph += (TAU * f) / SR;
    lp += 0.08 * (rnd() - lp);
    const boom = Math.exp(-tau / 0.85) * (Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.2 * Math.sin(3 * ph));
    const crack = 2.2 * Math.exp(-tau / 0.22) * lp;
    const s = gain * Math.min(1, tau / 0.002) * (boom + crack);
    L[i0 + k] += s;
    R[i0 + k] += s;
    wetL[i0 + k] += s * 0.35;
    wetR[i0 + k] += s * 0.35;
  }
}
riser(T.riser1, T.reveal, 0.5);
hit(T.reveal, 0.8);
riser(T.riser2, T.hit2, 0.55);
hit(T.hit2, 0.85);
hit(T.end, 0.6);

// ── Eco corto (da aire a tics y golpes) ───────────────────────────────────────
const dL = Math.floor(0.31 * SR);
const dR = Math.floor(0.43 * SR);
for (let i = 0; i < N; i++) {
  if (i + dL < N) wetL[i + dL] += wetL[i] * 0.42;
  if (i + dR < N) wetR[i + dR] += wetR[i] * 0.42;
}

// ── Corte seco antes de «¿Y él?», mezcla y salida ─────────────────────────────
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const mute = t < T.cut ? 1 : t < T.cut + 0.06 ? 1 - (t - T.cut) / 0.06 : t < T.back ? 0 : sm(T.back, T.back + 0.4, t);
  const out = sm(DUR - 1.2, DUR - 0.05, t);
  const g = mute * (1 - out);
  L[i] = Math.tanh((L[i] + wetL[i]) * g * 1.1);
  R[i] = Math.tanh((R[i] + wetR[i]) * g * 1.1);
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
console.log("musica.wav", DUR, "s · pico", peak.toFixed(3), "· T", JSON.stringify(T));
