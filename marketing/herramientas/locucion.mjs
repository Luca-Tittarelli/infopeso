#!/usr/bin/env node
// Genera la locución de un video con ElevenLabs (voz Lionel por defecto, modelo Eleven v4) y los tiempos de cada frase
// para sincronizar subtítulos y escenas.
//
// Uso:
//   node herramientas/locucion.mjs videos/AAAA-MM-DD-slug/locucion.txt [--velocidad 0.95] [--estabilidad 0.55] [--estilo 0.15] [--modelo eleven_v3] [--sin-normalizar]
//
// Formato de locucion.txt (UTF-8):
//   - Cada línea no vacía es un subtítulo (un tramo de voz).
//   - «voz || subtítulo»: la voz lee la parte izquierda (números con letras) y el subtítulo muestra la derecha
//     (números con cifras). Sin «||», el subtítulo es el mismo texto.
//   - Una línea vacía separa escenas.
//   - «[pausa 0.8]» al final de una línea agrega un silencio de 0,8 s después de ese tramo.
//   - Las líneas que empiezan con «#» son comentarios.
//
// Salida, junto al proyecto (videos/<slug>/assets/audio/):
//   - locucion.mp3   audio normalizado a −16 LUFS (si hay ffmpeg; si no, el original)
//   - locucion.json  { duracion, voz, tramos: [[inicio, fin, subtítulo]], escenas: [[inicio, fin]] }
// e imprime el arreglo CAPS listo para pegar en index.html.
//
// Lee ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID y ELEVENLABS_MODEL_ID de marketing/.env (no se versiona).
// Requiere Node 22+.

import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, unlinkSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parseEnv } from "node:util";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ENV = resolve(AQUI, "../.env");
// marketing/.env le gana a las variables de entorno de Windows: en esta PC hay otra
// ELEVENLABS_API_KEY global (de una cuenta gratuita) que no puede usar voces de la biblioteca.
if (existsSync(ENV)) Object.assign(process.env, parseEnv(readFileSync(ENV, "utf8")));

const args = process.argv.slice(2);
const opcion = (nombre, def) => {
  const i = args.indexOf(`--${nombre}`);
  return i >= 0 ? args[i + 1] : def;
};
const entrada = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--") && args[i - 1] !== "--sin-normalizar"));
if (!entrada) {
  console.error("Uso: node herramientas/locucion.mjs videos/<slug>/locucion.txt [--velocidad 0.95] [--estabilidad 0.55]");
  process.exit(1);
}

const CLAVE = process.env.ELEVENLABS_API_KEY;
const VOZ = opcion("voz", process.env.ELEVENLABS_VOICE_ID || "MjtZn5tagxL1RO6w9ER5");
const MODELO = opcion("modelo", process.env.ELEVENLABS_MODEL_ID || "eleven_v4");
if (!CLAVE) {
  console.error(`Falta ELEVENLABS_API_KEY en ${ENV}`);
  process.exit(1);
}

// ── Leer el guion de voz ────────────────────────────────────────────────────────────────────
const lineas = readFileSync(entrada, "utf8").replace(/^﻿/, "").split(/\r?\n/);
const tramos = []; // { voz, sub, pausa, escena }
let escena = 0;
let anteriorVacia = false;
for (const cruda of lineas) {
  const l = cruda.trim();
  if (l.startsWith("#")) continue;
  if (!l) {
    if (tramos.length && !anteriorVacia) escena++;
    anteriorVacia = true;
    continue;
  }
  anteriorVacia = false;
  let texto = l;
  let pausa = 0;
  // «[pausa X]» puede ir al final de la línea o antes de «||»: se saca de la voz y del subtítulo.
  const m = texto.match(/\[pausa\s+([\d.,]+)\]/i);
  if (m) pausa = Number(m[1].replace(",", "."));
  texto = texto.replace(/\s*\[pausa\s+[\d.,]+\]\s*/gi, " ").trim();
  const [voz, sub] = texto.split("||").map((s) => s.trim());
  tramos.push({ voz, sub: sub || voz, pausa, escena });
}
if (!tramos.length) {
  console.error("El archivo no tiene texto.");
  process.exit(1);
}

const ES_V3 = MODELO.startsWith("eleven_v3");
const ES_V4 = MODELO.startsWith("eleven_v4");
const SIN_BREAK = ES_V3 || ES_V4;

// Texto que se manda: tramos separados por espacio, con <break> donde hay pausa.
// Guardamos dónde empieza y termina cada tramo (en caracteres) para mapear los tiempos.
let texto = "";
for (const t of tramos) {
  if (texto) texto += " ";
  t.c0 = texto.length;
  texto += t.voz;
  t.c1 = texto.length;
  // Eleven v3 no acepta <break>: usa etiquetas de audio ([short pause] / [long pause]).
  // v4: sin etiquetas, la pausa la marca la puntuación (no arriesgamos que lea la etiqueta).
  if (t.pausa > 0 && ES_V4) texto += "";
  else if (t.pausa > 0) texto += ES_V3 ? (t.pausa >= 0.8 ? " [long pause]" : " [short pause]") : ` <break time="${Math.min(t.pausa, 3).toFixed(1)}s" />`;
}

// ── Pedir el audio con tiempos ───────────────────────────────────────────────────────────────
const cuerpo = {
  text: texto,
  model_id: MODELO,
  // v3: la estabilidad solo admite 0 (creativa), 0.5 (natural) o 1 (robusta); sin style ni speed.
  voice_settings: SIN_BREAK
    ? { stability: Number(opcion("estabilidad", "0.5")), similarity_boost: 0.8, use_speaker_boost: true }
    : {
    stability: Number(opcion("estabilidad", "0.55")),
    similarity_boost: 0.8,
    style: Number(opcion("estilo", "0.15")),
    use_speaker_boost: true,
    speed: Number(opcion("velocidad", "1")),
  },
};
const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOZ}/with-timestamps?output_format=mp3_44100_128`, {
  method: "POST",
  headers: { "xi-api-key": CLAVE, "Content-Type": "application/json" },
  body: JSON.stringify(cuerpo),
});
if (!res.ok) {
  const det = await res.text();
  console.error(`ElevenLabs respondió HTTP ${res.status}: ${det.slice(0, 400)}`);
  process.exit(1);
}
const data = await res.json();
const al = data.alignment || data.normalized_alignment;
if (!data.audio_base64 || !al) {
  console.error("ElevenLabs no devolvió audio o tiempos.");
  process.exit(1);
}

// ── Tiempos por tramo ────────────────────────────────────────────────────────────────────────
// La alineación viene por carácter del texto enviado (sin las etiquetas <break>, que no se leen).
// Reconstruimos el texto alineado y buscamos cada tramo en orden.
const chars = al.characters.join("");
const t0s = al.character_start_times_seconds;
const t1s = al.character_end_times_seconds;
let cursor = 0;
const r2 = (x) => Math.round(x * 100) / 100;
for (const t of tramos) {
  let i = chars.indexOf(t.voz, cursor);
  if (i < 0) i = chars.indexOf(t.voz.slice(0, 12), cursor); // por si la API normalizó algún carácter
  if (i < 0) {
    t.inicio = t.fin = null;
    continue;
  }
  const j = Math.min(i + t.voz.length - 1, t1s.length - 1);
  t.inicio = r2(t0s[i]);
  t.fin = r2(t1s[j]);
  cursor = i + t.voz.length;
}
// Huecos: si un tramo no se encontró, queda entre el anterior y el siguiente.
tramos.forEach((t, k) => {
  if (t.inicio != null) return;
  t.inicio = k ? tramos[k - 1].fin : 0;
  const sig = tramos.slice(k + 1).find((x) => x.inicio != null);
  t.fin = sig ? sig.inicio : r2(t1s.at(-1));
});

// ── Guardar ──────────────────────────────────────────────────────────────────────────────────
const carpetaAudio = join(dirname(resolve(entrada)), "assets", "audio");
mkdirSync(carpetaAudio, { recursive: true });
const mp3 = join(carpetaAudio, "locucion.mp3");
writeFileSync(mp3, Buffer.from(data.audio_base64, "base64"));

let normalizado = false;
if (!args.includes("--sin-normalizar")) {
  const tmp = join(carpetaAudio, "locucion.norm.mp3");
  const ff = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", mp3, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", "-b:a", "192k", tmp]);
  if (ff.status === 0) {
    unlinkSync(mp3);
    renameSync(tmp, mp3);
    normalizado = true;
  }
}

let duracion = r2(t1s.at(-1));
const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3], { encoding: "utf8" });
if (probe.status === 0 && Number(probe.stdout)) duracion = r2(Number(probe.stdout));

const escenas = [];
for (const t of tramos) {
  const e = escenas[t.escena];
  if (!e) escenas[t.escena] = [t.inicio, t.fin];
  else e[1] = t.fin;
}
const salida = {
  duracion,
  voz: VOZ,
  modelo: MODELO,
  caracteres: texto.length,
  tramos: tramos.map((t) => [t.inicio, t.fin, t.sub]),
  escenas,
};
writeFileSync(join(carpetaAudio, "locucion.json"), JSON.stringify(salida, null, 2) + "\n");

console.log(`Locución: ${mp3}${normalizado ? " (−16 LUFS)" : " (sin normalizar)"}`);
console.log(`Duración: ${duracion} s · ${salida.caracteres} caracteres · ${escenas.length} escenas · ${tramos.length} tramos`);
console.log("\nEscenas [inicio, fin]:");
escenas.forEach((e, k) => console.log(`  ${k + 1}: ${e[0]} – ${e[1]}`));
console.log("\nconst CAPS = [");
for (const [a, b, s] of salida.tramos) console.log(`  [${a}, ${b}, ${JSON.stringify(s)}],`);
console.log("];");
