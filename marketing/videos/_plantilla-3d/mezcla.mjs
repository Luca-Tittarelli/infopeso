// mezcla.mjs — voz al frente + música con sidechain (se agacha cuando habla Lionel) → assets/audio/mezcla.mp3
// Estándar de audio Infopeso (05/12/2026): shorts −16 LUFS integrados (por defecto), videos largos −14 (--lufs -14); pico ≤ −1 dBTP, LRA < 9 LU.
//   compresión suave (acompressor threshold −20 dB, ratio 3, attack 5 ms, release 120 ms, makeup 2)
//   + loudnorm de dos pasadas (I=−16 por defecto, TP=−1, LRA=9).
//
// Uso:  node musica.mjs && node mezcla.mjs
//       node mezcla.mjs --voz assets/audio/locucion.mp3 --musica assets/audio/musica.wav --salida assets/audio/mezcla.mp3
//       node mezcla.mjs --sin-voz                          (solo música: el demo)
//       node mezcla.mjs --tiempos assets/js/tiempos.js     (video largo: corta la voz en TIEMPOS.SPL e inserta
//                                                          TIEMPOS.GAP s de silencio antes de cada capítulo para la placa 3D)
//       --lufs -16 --tp -1 --lra 9 --musica-db -0.5       (para cambiar el estándar en un caso puntual)
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const p = (x) => resolve(here, x);

const mus = p(arg("--musica", "assets/audio/musica.wav"));
const vozPath = p(arg("--voz", "assets/audio/locucion.mp3"));
const out = p(arg("--salida", "assets/audio/mezcla.mp3"));
const conVoz = !args.includes("--sin-voz") && existsSync(vozPath);
const LUFS = +arg("--lufs", -16), TP = +arg("--tp", -1), LRA = +arg("--lra", 9);
const MUSIC_DB = +arg("--musica-db", -0.5); // música antes del sidechain: ≈ −20 LUFS sola, ≈ −26 debajo de la voz
if (!existsSync(mus)) { console.error("Falta la música: corré node musica.mjs"); process.exit(1); }
if (!conVoz && !args.includes("--sin-voz")) console.warn("Sin locución en", vozPath, "→ mezcla solo de música");

// Duración final = la de la música (musica.mjs ya tiene la duración del video)
const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mus], { encoding: "utf8" });
const END = +(+probe.stdout.trim()).toFixed(3);

// Huecos para placas de capítulo (opcional)
let GAP = 0, SPL = [];
if (arg("--tiempos")) {
  new Function(readFileSync(p(arg("--tiempos")), "utf8"))();
  ({ GAP, SPL } = globalThis.TIEMPOS);
}

const fmtA = "aformat=sample_rates=44100:channel_layouts=stereo";
const COMP = "acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2";
const graph = (tail) => {
  if (!conVoz) return [`[0:a]${fmtA},volume=${MUSIC_DB}dB,${COMP},atrim=0:${END}${tail}[out]`].join(";");
  const parts = [], labels = [];
  const cuts = [0, ...SPL, null];
  for (let k = 0; k < cuts.length - 1; k++) {
    const a = cuts[k], b = cuts[k + 1];
    parts.push(`[1:a]atrim=start=${a}${b !== null ? `:end=${b}` : ""},asetpts=PTS-STARTPTS,${fmtA}[v${k}]`);
    labels.push(`[v${k}]`);
    if (b !== null) { parts.push(`anullsrc=r=44100:cl=stereo,atrim=0:${GAP},asetpts=PTS-STARTPTS[g${k}]`); labels.push(`[g${k}]`); }
  }
  return [
    ...parts,
    `${labels.join("")}concat=n=${labels.length}:v=0:a=1,apad=whole_dur=${END}[vox]`,
    `[vox]asplit=2[vx][key]`,
    `[0:a]${fmtA},volume=${MUSIC_DB}dB[mus]`,
    `[mus][key]sidechaincompress=threshold=0.04:ratio=4:attack=25:release=450:knee=4[duck]`,
    `[vx][duck]amix=inputs=2:normalize=0:duration=first,atrim=0:${END},${COMP}${tail}[out]`,
  ].join(";");
};
const run = (extra) => {
  const inputs = ["-i", mus, ...(conVoz ? ["-i", vozPath] : [])];
  const r = spawnSync("ffmpeg", ["-hide_banner", "-y", ...inputs, ...extra], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) { console.error(r.stderr.slice(-3000)); process.exit(1); }
  return r.stderr;
};
const LN = `loudnorm=I=${LUFS}:TP=${TP}:LRA=${LRA}`;
// Pasada 1: medir
const log = run(["-filter_complex", graph(`,${LN}:print_format=json`), "-map", "[out]", "-f", "null", "-"]);
const m = JSON.parse(log.slice(log.lastIndexOf("{"), log.lastIndexOf("}") + 1));
// Pasada 2: normalizar con lo medido
const ln = `,${LN}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=json,aresample=44100`;
const log2 = run(["-filter_complex", graph(ln), "-map", "[out]", "-c:a", "libmp3lame", "-b:a", "192k", out]);
const m2 = JSON.parse(log2.slice(log2.lastIndexOf("{"), log2.lastIndexOf("}") + 1));
console.log(`mezcla.mp3 · ${conVoz ? "voz + música" : "solo música"} · entrada ${m.input_i} LUFS → ${m2.output_i} LUFS · pico ${m2.output_tp} dBTP · LRA ${m2.output_lra} LU (${m2.normalization_type})`);
