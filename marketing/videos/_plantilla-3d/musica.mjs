// musica.mjs — música de Infopeso sintetizada (sin samples ni licencias de terceros). Sacada de los videos de Nvidia.
// Electrónica sobria: bombo en negras, palmas en 2 y 4, hi-hat, bajo con bombeo, arpegio pulsado y colchón.
// Golpe + barrido en cada corte (coincide con la cortina), ticks en los contadores, impactos en los momentos 3D,
// subida + golpe grande en las placas de capítulo. La batería se corta en la placa de fuente; notas largas en el logo.
//
// Uso:  node musica.mjs                         → assets/audio/musica.wav con el CONFIG de abajo (sincronizado con el demo)
//       node musica.mjs --dur 52.3 --bpm 120 --tono Am
//       node musica.mjs --config audio.json     (JSON con cualquiera de las claves de CONFIG; pisa lo de abajo)
// Después: node mezcla.mjs (voz + música, −14 LUFS).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

// ─── CONFIG: lo único que hay que editar para un video nuevo (tiempos en segundos de video) ─────
let CONFIG = {
  duracion: 16.5,
  bpm: 118,
  tono: "Em", // "Em", "Am", "C#m", "G", "F"… (menor: i–VI–III–VII · mayor: I–V–vi–IV)
  progresion: null, // o una lista propia: ["Em", "C", "G", "D"]
  compasesPorAcorde: 2,
  cortes: [3.4, 6.0, 9.0], // cortes de escena: golpe + barrido (los mismos de D2.cortinas, sin la placa)
  golpes: [[0.25, 0.3], [6.35, 0.3]], // [tiempo, intensidad 0–0,5]: impactos en momentos 3D
  contadores: [[0.2, 1.3], [6.3, 2.1]], // [inicio, duración]: ticks que acompañan contadores y rodillos
  placas: [], // inicios de placas de capítulo (video largo): subida + golpe grande + floreo
  placa: 11.6, // placa de fuente: se corta la batería
  logo: 14.0, // logo: notas largas y salida
  intro: 3.4, // hasta acá el arpegio y los hi-hats van más suaves (entra todo en el primer corte)
  salida: "assets/audio/musica.wav",
};

// ─── Parámetros por línea de comandos ──────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
if (arg("--config")) CONFIG = { ...CONFIG, ...JSON.parse(readFileSync(arg("--config"), "utf8")) };
if (arg("--dur")) CONFIG.duracion = +arg("--dur");
if (arg("--bpm")) CONFIG.bpm = +arg("--bpm");
if (arg("--tono")) { CONFIG.tono = arg("--tono"); CONFIG.progresion = null; }
if (arg("--salida")) CONFIG.salida = arg("--salida");

const { duracion: DUR, bpm: BPM, placa: PLACA, logo: LOGO } = CONFIG;
const SR = 44100;
const N = Math.ceil(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N), wetL = new Float32Array(N), wetR = new Float32Array(N);
const TAU = Math.PI * 2;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const sm = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
let seed = 20261205;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const BEAT = 60 / BPM, BAR = BEAT * 4;

// ─── Armonía ───────────────────────────────────────────────────────────────────────────────────
const NOTE = { C: 60, "C#": 61, Db: 61, D: 62, "D#": 63, Eb: 63, E: 64, F: 65, "F#": 66, Gb: 66, G: 67, "G#": 68, Ab: 68, A: 69, "A#": 70, Bb: 70, B: 71 };
const NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const parse = (name) => { const minor = name.endsWith("m"); return { r: NOTE[minor ? name.slice(0, -1) : name], minor }; };
const chord = (name) => {
  let { r, minor } = parse(name);
  if (r === undefined) throw new Error("Acorde desconocido: " + name);
  while (r < 57) r += 12;
  while (r > 68) r -= 12;
  return [r, r + (minor ? 3 : 4), r + 7];
};
const autoProg = (tono) => {
  const { r, minor } = parse(tono);
  const n = (k, m) => NAMES[(r + k) % 12] + (m ? "m" : "");
  return minor ? [n(0, 1), n(8), n(3), n(10)] : [n(0), n(7), n(9, 1), n(5)];
};
const PROG = (CONFIG.progresion || autoProg(CONFIG.tono)).map(chord);
const SPAN = BAR * CONFIG.compasesPorAcorde;
const chordAt = (t) => PROG[Math.floor(Math.max(0, t) / SPAN) % PROG.length];
const plateAt = (t) => CONFIG.placas.findIndex((p) => t >= p && t < p + 2.6);

// ─── Energía ───────────────────────────────────────────────────────────────────────────────────
const master = (t) => 1 - sm(DUR - 2.0, DUR - 0.05, t);
const drumsOn = (t) => t < PLACA - 0.05 && plateAt(t) < 0;
const introK = (t) => 0.4 + 0.6 * sm(CONFIG.intro - 0.4, CONFIG.intro + 0.2, t);
const pump = (t) => (drumsOn(t) ? 0.45 + 0.55 * Math.min(1, ((t % BEAT) / BEAT) / 0.45) : 1);

// ─── Colchón ───────────────────────────────────────────────────────────────────────────────────
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const notes = chordAt(t);
  const pos = (t % SPAN) / SPAN;
  const xf = Math.min(1, pos * 40, (1 - pos) * 40) * 0.6 + 0.4;
  const g = master(t) * (t >= PLACA ? 1.25 : 1) * sm(0, 0.05, t);
  let sL = 0, sR = 0;
  for (let k = 0; k < 3; k++) {
    const f = hz(notes[k]), det = 1 + 0.0026 * (k % 2 ? 1 : -1);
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

// ─── Instrumentos ──────────────────────────────────────────────────────────────────────────────
// pan null = centro a pleno en ambos canales (bajo, bombo, golpes); pan 0–1 reparte como en los originales
function add(i, s, pan = null, wet = 0) { if (i < 0 || i >= N) return; if (pan === null) { L[i] += s; R[i] += s; } else { L[i] += s * (1 - pan); R[i] += s * pan; } if (wet) { wetL[i] += s * wet; wetR[i] += s * wet; } }
function bassNote(t0, f, gain, len, dec) {
  const i0 = Math.floor(t0 * SR); let ph = 0;
  for (let k = 0; k < len * SR; k++) {
    const tau = k / SR, env = Math.min(1, tau / 0.005) * Math.exp(-tau / dec) * (1 - sm(len - 0.02, len, tau));
    ph += (TAU * f) / SR;
    add(i0 + k, gain * env * (Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.18 * Math.sin(3 * ph)));
  }
}
function kick(t0, gain) {
  const i0 = Math.floor(t0 * SR); let ph = 0;
  for (let k = 0; k < 0.4 * SR; k++) {
    const tau = k / SR; ph += (TAU * (46 + 120 * Math.exp(-tau / 0.03))) / SR;
    add(i0 + k, gain * Math.exp(-tau / 0.14) * Math.sin(ph) + gain * 0.25 * Math.exp(-tau / 0.004) * rnd());
  }
}
function noiseHit(t0, gain, dur, decay, hpAmt, pan = 0.5, wet = 0) {
  const i0 = Math.floor(t0 * SR); let prev = 0, lp = 0;
  for (let k = 0; k < dur * SR; k++) {
    const n = rnd(), hp = n - prev * hpAmt; prev = n; lp += 0.5 * (hp - lp);
    add(i0 + k, gain * Math.exp(-(k / SR) / decay) * lp, pan, wet);
  }
}
const clap = (t0, g) => { for (const d of [0, 0.011, 0.022]) noiseHit(t0 + d, g * (d ? 0.6 : 1), 0.16, d === 0.022 ? 0.06 : 0.01, 0.9, 0.5, 0.25); };
const hat = (t0, g, pan, open = false) => noiseHit(t0, g, open ? 0.2 : 0.045, open ? 0.06 : 0.011, 1.0, pan);
const crash = (t0, g) => noiseHit(t0, g, 1.6, 0.55, 0.97, 0.5, 0.35);
function pluck(t0, m, gain, pan, dec = 0.07, len = 0.22) {
  const f = hz(m), i0 = Math.floor(t0 * SR);
  for (let k = 0; k < len * SR; k++) {
    const tau = k / SR, env = Math.min(1, tau / 0.003) * Math.exp(-tau / dec);
    add(i0 + k, 1.4 * gain * env * (Math.sin(TAU * f * tau) + 0.3 * Math.sin(TAU * 2 * f * tau) + 0.12 * Math.sin(TAU * 3 * f * tau)), pan, 0.35);
  }
}
function boom(t0, gain, len = 1.2) {
  const i0 = Math.floor(t0 * SR); let ph = 0;
  for (let k = 0; k < len * SR; k++) {
    const tau = k / SR; ph += (TAU * (40 + 80 * Math.exp(-tau / 0.05))) / SR;
    add(i0 + k, gain * Math.min(1, tau / 0.003) * Math.exp(-tau / 0.42) * (Math.sin(ph) + 0.25 * Math.sin(2 * ph)), null, 0.2);
  }
}
function whoosh(tEnd, gain, len = 0.45) {
  const i0 = Math.max(0, Math.floor((tEnd - len) * SR)); let lp = 0;
  for (let k = 0; k < (len + 0.25) * SR; k++) {
    const tau = k / SR, p = Math.min(1, tau / len), env = p * p * (1 - sm(len, len + 0.25, tau));
    lp += (0.03 + 0.4 * p) * (rnd() - lp);
    add(i0 + k, 1.4 * gain * env * lp, 0.2 + 0.6 * p, 0.3);
  }
}
function riser(a, b, gain, f0 = 220) {
  const i0 = Math.floor(a * SR); let ph = 0;
  for (let k = 0; k < (b - a) * SR; k++) { const p = k / SR / (b - a); ph += (TAU * (f0 * Math.pow(2, p * 2))) / SR; add(i0 + k, gain * p * p * Math.sin(ph), null, 0.5); }
}
function tick(t0, gain, f = 2600) {
  const i0 = Math.floor(t0 * SR);
  for (let k = 0; k < 0.03 * SR; k++) { const tau = k / SR; add(i0 + k, gain * Math.exp(-tau / 0.005) * Math.sin(TAU * f * tau)); }
}
function note(t0, m, gain, pan, dec = 1.3) {
  const i0 = Math.floor(t0 * SR), f = hz(m);
  for (let k = 0; k < 4 * SR; k++) {
    const tau = k / SR, env = Math.min(1, tau / 0.006) * Math.exp(-tau / dec);
    add(i0 + k, gain * env * (Math.sin(TAU * f * tau) + 0.35 * Math.exp(-tau / 0.4) * Math.sin(TAU * 2 * f * tau)), pan, 0.5);
  }
}

// ─── Batería, bajo y arpegio ───────────────────────────────────────────────────────────────────
for (let b = 0; b * BEAT < DUR; b++) {
  const t = b * BEAT;
  if (!drumsOn(t)) continue;
  const g = master(t), bb = b % 4;
  kick(t, 0.34 * g);
  if (bb === 1 || bb === 3) clap(t, 0.1 * g * introK(t));
  for (let k = 0; k < 4; k++) hat(t + (k * BEAT) / 4, (k === 2 ? 0.055 : 0.03) * g * introK(t), k % 2 ? 0.35 : 0.65);
}
for (let t0 = 0, s = 0; t0 < Math.min(DUR, PLACA) - 0.05; t0 += BEAT / 2, s++) {
  if (plateAt(t0) >= 0) continue;
  const r = chordAt(t0 + 0.01)[0] - 24;
  bassNote(t0, hz(r + (s % 2 ? 12 : 0) + (s % 8 === 7 ? 7 : 0)), 0.082 * master(t0), BEAT * 0.42, 0.12);
}
const PAT = [0, 1, 2, 1, 0, 2, 1, 2];
for (let t0 = 0, s = 0; t0 < DUR - 0.3; t0 += BEAT / 4, s++) {
  const notes = chordAt(t0 + 0.01);
  const m = notes[PAT[s % 8]] + 12 + (s % 16 >= 12 ? 12 : 0);
  const g = master(t0) * introK(t0) * (t0 >= PLACA ? 0.45 : 1) * (t0 >= LOGO ? 1 - sm(LOGO, LOGO + 1.5, t0) : 1);
  if (g > 0.01) pluck(t0, m, 0.03 * g, 0.5 + 0.3 * Math.sin(s * 0.7));
}

// ─── Golpes, barridos, placas y ticks ──────────────────────────────────────────────────────────
for (const c of CONFIG.cortes) { whoosh(c, 0.06); boom(c, 0.2, 1.0); }
for (const [t, g] of CONFIG.golpes) { boom(t, g * 0.8, 1.0); noiseHit(t, g * 0.18, 0.2, 0.03, 0.4, 0.5, 0.3); }
CONFIG.placas.forEach((p, k) => {
  riser(p - 1.5, p, 0.028);
  whoosh(p, 0.1);
  boom(p, 0.46);
  noiseHit(p, 0.08, 0.3, 0.06, 0.6, 0.5, 0.4);
  const ch = chordAt(p + 2.7);
  [0, 1, 2, 3, 4, 5].forEach((j) => pluck(p + 0.35 + (j * BEAT) / 4, ch[j % 3] + 12 + (j >= 3 ? 12 : 0), 0.04, 0.3 + j * 0.08, 0.15, 0.6));
  crash(p + 2.6, 0.07);
  kick(p + 2.6, 0.42);
});
for (const [a, d] of CONFIG.contadores) {
  const n = Math.max(6, Math.round(d / 0.06));
  for (let k = 0; k < n; k++) { const p = k / n; tick(a + d * (1 - Math.pow(1 - p, 2)), 0.07 * (1 - 0.45 * p), 2400 + 600 * p); }
  tick(a + d, 0.1, 3300);
}
if (PLACA < DUR) { whoosh(PLACA, 0.06); note(PLACA + 0.05, 71, 0.045, 0.45); }
if (LOGO < DUR) [64, 67, 71, 76].forEach((m, k) => note(LOGO + 0.05 + k * 0.06, m + (chordAt(0)[0] - 64 + 120) % 12 - ((chordAt(0)[0] - 64 + 120) % 12 > 6 ? 12 : 0), 0.035, 0.35 + k * 0.1, 1.8));

// ─── Espacio (ecos cortos) y salida ────────────────────────────────────────────────────────────
for (const [dl, fb] of [[BEAT * 0.75, 0.32], [BEAT * 0.5, 0.24]]) {
  const d = Math.floor(dl * SR);
  for (let i = 0; i + d < N; i++) { wetL[i + d] += wetR[i] * fb; wetR[i + d] += wetL[i] * fb; }
}
let peak = 0;
for (let i = 0; i < N; i++) {
  L[i] = Math.tanh((L[i] + 0.5 * wetL[i]) * 1.25);
  R[i] = Math.tanh((R[i] + 0.5 * wetR[i]) * 1.25);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.89 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(L[i] * norm * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] * norm * 32767), 46 + i * 4); }
const here = dirname(fileURLToPath(import.meta.url));
const out = CONFIG.salida.match(/^([A-Za-z]:|\/)/) ? CONFIG.salida : `${here}/${CONFIG.salida}`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, buf);
console.log(`musica.wav · ${DUR.toFixed(2)} s · ${BPM} BPM · ${(CONFIG.progresion || autoProg(CONFIG.tono)).join("–")} · pico ${peak.toFixed(3)}`);
