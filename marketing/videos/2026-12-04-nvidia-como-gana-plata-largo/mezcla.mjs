// Mezcla del video largo: voz al frente, música con sidechain (se agacha cuando habla Lionel) y −14 LUFS (video largo de YouTube).
// Uso: node musica.mjs && node mezcla.mjs  →  assets/audio/mezcla.mp3
// La voz se corta en los puntos SPL de assets/js/tiempos.js y se le inserta un silencio de GAP segundos antes de
// cada capítulo: ahí va la placa 3D. Así los tiempos de video son T(v) = v + GAP × (capítulos ya empezados).
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

new Function(readFileSync(new URL("./assets/js/tiempos.js", import.meta.url), "utf8"))();
const { GAP, SPL, END } = globalThis.TIEMPOS;
const dir = new URL(".", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const voz = `${dir}assets/audio/locucion.mp3`;
const mus = `${dir}assets/audio/musica.wav`;
const out = `${dir}assets/audio/mezcla.mp3`;

const MUSIC_DB = -0.5; // música antes del sidechain: ≈ −20 LUFS sola, ≈ −26 debajo de la voz
const fmtA = "aformat=sample_rates=44100:channel_layouts=stereo";
const parts = [];
const labels = [];
const cuts = [0, ...SPL, null];
for (let k = 0; k < cuts.length - 1; k++) {
  const a = cuts[k], b = cuts[k + 1];
  parts.push(`[1:a]atrim=start=${a}${b !== null ? `:end=${b}` : ""},asetpts=PTS-STARTPTS,${fmtA}[v${k}]`);
  labels.push(`[v${k}]`);
  if (b !== null) {
    parts.push(`anullsrc=r=44100:cl=stereo,atrim=0:${GAP},asetpts=PTS-STARTPTS[g${k}]`);
    labels.push(`[g${k}]`);
  }
}
const graph = (tail) =>
  [
    ...parts,
    `${labels.join("")}concat=n=${labels.length}:v=0:a=1,apad=whole_dur=${END}[vox]`,
    `[vox]asplit=2[vx][key]`,
    `[0:a]${fmtA},volume=${MUSIC_DB}dB[mus]`,
    `[mus][key]sidechaincompress=threshold=0.04:ratio=4:attack=25:release=450:knee=4[duck]`,
    `[vx][duck]amix=inputs=2:normalize=0:duration=first,atrim=0:${END}${tail}[out]`,
  ].join(";");

const run = (args) => {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-y", "-i", mus, "-i", voz, ...args], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) {
    console.error(r.stderr.slice(-3000));
    process.exit(1);
  }
  return r.stderr;
};

// Pasada 1: medir
const log = run(["-filter_complex", graph(",acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,loudnorm=I=-14:TP=-1:LRA=9:print_format=json"), "-map", "[out]", "-f", "null", "-"]);
const m = JSON.parse(log.slice(log.lastIndexOf("{"), log.lastIndexOf("}") + 1));
// Pasada 2: normalizar con lo medido
const ln = `,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,loudnorm=I=-14:TP=-1:LRA=9:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=44100`;
run(["-filter_complex", graph(ln), "-map", "[out]", "-c:a", "libmp3lame", "-b:a", "192k", out]);
console.log("mezcla.mp3 · entrada", m.input_i, "LUFS → −16");
