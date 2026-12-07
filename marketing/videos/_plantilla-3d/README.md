# Plantilla 3D + 2D (Infopeso)

Punto de partida para todo video con el estándar **3D + 2D** (ver `marca/guia-visual-para-piezas.md`). Código sacado de los videos de Nvidia (short y largo, aprobados). El `index.html` es un **demo** de 16,5 s, vertical, con textos de ejemplo («US$ 000 M», «Titular de contexto»): reemplazalos todos, ninguno es un dato.

## Regla 3D / 2D

- **3D (three.js)** solo en los momentos importantes: el gancho y su primer cuadro (miniatura), la cifra o revelación central, la metáfora principal y las placas de capítulo de los videos largos.
- **2D (GSAP sobre HTML)** para el resto: contexto, listas, comparaciones secundarias, citas, fuente, aviso y cierre.
- Entre una y otra van las **cortinas de marca** (`D2.cortinas`), no fundidos.
- Orientativo: en un short, 2 o 3 escenas 3D; en un largo, 3D al abrir cada capítulo y en su dato central.

## Uso

```bash
cp -r videos/_plantilla-3d videos/AAAA-MM-DD-slug     # PowerShell: Copy-Item -Recurse …
cd videos/AAAA-MM-DD-slug
rm -r referencia                                    # opcional: catálogo de piezas de referencia
```

1. `meta.json` (`id`, `name`) y `package.json` (`name`).
2. En `index.html`: escenas (clips `.escena`, con `.esc2d` las 2D), objeto `CUT` con los cortes, sets 3D y `tomas([...])`. Con locución, los tiempos salen de `assets/audio/locucion.json` y los subtítulos van con `D2.subtitulos(tl, CAPS, CUT.placa)` (sumá `<div id="caps" class="clip" …>`).
3. Audio: ajustá `CONFIG` en `musica.mjs` (duración, BPM, tono, cortes, golpes, contadores, placa, logo) y corré `node musica.mjs && node mezcla.mjs`. Los audios no se versionan: si falta `assets/audio/mezcla.mp3`, el check falla hasta que lo generes.
4. `npx --yes hyperframes@0.9.19 check` → `snapshot --at …` → mirá el contact sheet → `render`.

**Pasar a horizontal (1920×1080):** en `index.html` cambiá `data-resolution="landscape"`, el viewport a `width=1920, height=1080`, `data-width/data-height` del `#root` y `width/height` del `<canvas>`. Listo: `motor3d.js` cambia solo el zoom de cámara (2,3 → 1,3), el punto donde cae el objetivo (centro abajo → derecha, `cx 1240`) y la zona de las etiquetas; `capa2d.css` cambia la escala tipográfica (×0,85), pone el texto en una columna izquierda de 820 px y mueve subtítulos, placa y cierre. Probado con el catálogo (`referencia/catalogo-piezas-horizontal.jpg`).

## Archivos

| Archivo | Qué es |
| --- | --- |
| `assets/js/motor3d.js` | Núcleo 3D: renderer atado a la timeline, tokens → colores, luces/niebla/piso, partículas, cámara por claves, pins, texto sobre 3D, contadores. |
| `assets/js/piezas.js` | Biblioteca `PZ.*` de piezas low-poly (catálogo abajo). |
| `assets/js/capa2d.js` + `assets/capa2d.css` | Helpers `D2.*` para la capa 2D, cortinas, subtítulos, placa y cierre. |
| `assets/vendor/three.min.js` | three.js r159 local (MIT, `three-LICENSE.txt`). Sin CDN. |
| `assets/pulso-video.css`, `*.svg` | Tokens y logos de marca (copias de `_plantilla-dato`). |
| `musica.mjs` / `mezcla.mjs` | Música sintetizada (sin licencias de terceros) y mezcla voz + música. |
| `referencia/catalogo.html`, `referencia/catalogo-piezas-*.jpg` | Todas las piezas en 30 s con su llamada mínima, y sus contact sheets (vertical y horizontal). Va en subcarpeta porque el check no admite dos HTML raíz con `data-composition-id`. |

## Motor (globales, también en `window.M3`)

- **Tiempo:** `prog(t, a, b)`, `out3`, `out5`, `in2`, `io3`, `lerp`, `win(t, a, b)`, `bell`, `fase(t, vel, off)`. Azar: `rnd()` con `semilla(n)`. **Nunca** `Math.random`, `requestAnimationFrame` ni `setTimeout`.
- **Set:** `mkSet({ niebla: [22, 50], sombra: 14, piso: { color: C.ground, paso: 1.2 } | null, particulas: {…} | null, fov: 34 })` → `{ scene, cam, P }`. Le asignás `S.draw = (t, t0) => { pieza.update(t); return camPath(S, t, keys, t0); }`.
- **Cámara:** `K(t, [x, y, z], ángulo, radio, altura, cx?, cy?)`; `camPath(S, t, keys, t0)` interpola con `io3`, respira (`sway`) y da el golpe de entrada (`kick`) al empezar la toma.
- **Orquestación:** `tomas([[0, A], [3.4, null], [6.0, G]])` (null = tramo 2D, el canvas se oculta) y `atar3D(tl, fin)`.
- **Pins:** `mkPin(set, desde, hasta, "texto", "hot" | "dim" | "", Vector3 | (t) => Vector3, dy)`.
- **Texto en 3D:** `labelPlane(ancho, alto, [{ t, f: "d" | "m", s, c: "--ink", ls, wrap }], { bg, border, align })`.
- **Contadores HTML:** `contar(tl, "#id", desde, hasta, t0, dur, fmtD(1))`, `rodillo(tl, "#id", "700", t0)` (el cuadro 0 ya muestra el valor final). `fmt(v, dec)` en es-AR.
- **Materiales:** `C.*` (tokens), `MAT.hot | gold | blue | ink | subtle | s1 | s2 | metal | dark`, `std(color, opciones)`, `atenuarLuces(S, 0.4)`.

## Catálogo de piezas (`PZ.*`)

Todas devuelven `{ grupo, update(t), …extras }`. Ubicá `grupo` (position/rotation/scale), sumalo a `S.scene` y llamá `update(t)` en `S.draw`. **Los tiempos son absolutos** (segundos de la timeline). Ninguna trae textos ni cifras: todo entra por parámetros.

| Pieza | Firma (valores por defecto) | Extras | Ejemplo en Nvidia (largo: `escenas-*.js`) |
| --- | --- | --- | --- |
| Chip | `chip({ tapa: C.muted, etiqueta: null, nucleoCaliente: false, entra: null, sale: null, giro: 0.42, flota: 0.12, alto: 1.7 })` | `lidM`, `dieM` | Set A, gancho: el chip gira sobre las pistas |
| Pistas | `pistas({ alcance: 9, brillo: 1 })` · `update(t, brillo?)` | — | Set A, pulsos naranjas debajo del chip |
| Columnas / barras | `columnas({ valores: [1, 2], altoMax: 7, ancho: 2.6, sep: 1.4, materiales: null, contorno: [], forma: "redondeada" \| "caja", t0: 0, dur: 1.6, escalon: 0.6, base: true })` | `tope(i, t)`, `valor(i, t)`, `k(i, t)`, `x(i)` | COL (facturación con pronóstico en contorno), BARS (margen), BLK (dos negocios) |
| Grilla de cubos | `grilla({ total: 100, columnas: 10, encendidas: 50, t0: 0, dur: 1.6, ola: true, tam: 0.96, sep: 1.12 })` · `update(t)` devuelve cuántos se dieron vuelta | `conteo(t)` | GRID: 93 de cada 100 dólares (el contador sigue a los cubos) |
| Billete que se parte | `billete({ parte: 0.5, ancho: 6.4, alto: 2.8, entra: null, t0: 1, dur: 0.7 })` | `split(sp)`, `puntoA(dy)`, `puntoB(dy)` | BILL: US$ 100 → 56 \| 44 |
| Oro + pala | `oro({ piezas: 80, radio: 2.6, alto: 1.3, pala: true, chispas: true, brillo: true })` · sueltos `pala()`, `pila({…})`, `sueloRugoso(scene)` | `pila`, `pala` | GOLD: fiebre del oro (todos buscan oro, Nvidia vende palas) |
| Racks / servidores | `racks({ filas: 1, columnas: 4, unidades: 6, sepX: 2.4, sepZ: 2.4, apilar: { t0, paso }, encender: { t0, color: "hot" \| "ink", cuales }, tambalear: { t0, amp }, apagar: { t0, paso, cuales } })` · sueltos `rack(n)`, `unidad(k)`, `setLeds(u, tipo)` | `racks`, `centro(i)` | RACKS (25 racks que se apilan y encienden), FEW (tambalean; China se apaga), AISLE |
| Joystick | `joystick({ cae: null, sale: null, giro: true })` | — | Set A: cae, se achica y deja lugar al chip |
| Línea de tiempo | `lineaDeTiempo({ hitos: [{ etiqueta, t }], sep: 6, alto: 2.4, marcas: 4 })` | `x(i)`, `tope(i)`, `largo` | H: 1993 → 1999 → 2006 → 2012 |
| Placa de capítulo | `placaCapitulo({ texto: "01", t0: 0, calientes: "ultimo" \| "todos" \| "ninguno", sep: 0.56, tam: 0.5 })` (dígitos 0–9 y «▲») | `ancho`, `alto`, `centro` | PLATE: placas 01–06 y ▲ del cierre (horizontal: número a la izquierda con `cx ≈ 600`, título 2D a la derecha) |
| Flecha ▲ / ▼ | `flecha({ sentido: "sube" \| "baja", t0: 0, ancho: 0.8, largo: 2, punta: 2, gira: true })` (sube naranja, baja azul) | `alto` | RACKS: ▲ +195 % sobre el grupo que más crece |
| Tarjetas que giran | `tarjetas({ items: [{ num, titulo }], sep: 3.9, t0: 0, escalon: 0.25, focos: [] })` | `x(i)` | IDX («En este video») y CARDS (cuatro riesgos) |
| Silla vacía | `silla({ foco: true })` + `atenuarLuces(S, 0.4)` | `foco` | CHAIR: el liderazgo (sin caras) |
| Fábrica | `fabrica({ cartel: "", humo: true })` | — | FAB: diseña uno, fabrica otro |
| Muralla de bloques | `muralla({ bloques: ["UNO", …], suben: [t…], resaltes: [t…], todos: Infinity, sep: 3.6 })` | `x(i)` | WALL: las cuatro ventajas (se vuelve a visitar en cada una) |
| Flujo de monedas | `monedas({ desde, hasta, n: 24, t0: 0, t1: Infinity, arco: 1.6, vel: 0.45 })` (`desde/hasta`: Vector3 o `(t) => Vector3`) | — | FEW, FAB y COMP: la plata que va de los clientes al chip |

Otras piezas del video largo que no se generalizaron (placa de video, bloque de código, switch, auto, monitor, robot, escalera, red neuronal, mar de núcleos): copialas de `videos/2026-12-04-nvidia-como-gana-plata-largo/assets/js/base.js` y `escenas-*.js` si hacen falta; usan las mismas funciones del motor.

## Capa 2D (`D2.*`, marcado de ejemplo en `index.html`)

| Helper | Marcado |
| --- | --- |
| `D2.punch(tl, sel, t)` / `D2.fuera(tl, sel, t)` | Entrada con empujón corto / salida hacia arriba. Con `t <= 0` el bloque ya está (cuadro 0). |
| `D2.titular(tl, sel, t)` | `.caja` con hijos `.v-label` + `.v-title` + `.v-sub` (entran escalonados). |
| `D2.lista(tl, "#id", t, paso)` | `<ul class="d2-lista v-sub">` con `<li>` (viñeta cuadrada gris; el naranja queda para el dato). |
| `D2.comparacion(tl, sel, t)` | `.d2-comp` > `.fila[.dato][data-valor data-dec data-pre data-suf]` > `.cab` (`.v-sub` + `.val`) + `.barra > i`. La barra se llena en proporción y el valor cuenta. |
| `D2.cita(tl, sel, t)` | `.d2-cita` > `.comilla` + `.texto.v-sub` + `.autor.v-label`. |
| `D2.aparece`, `D2.reemplazo`, `D2.tachar` | Elemento `.late` que entra después; texto que cambia por otro; `<span class="tachado">texto<i></i></span>`. |
| `D2.placa(tl, t, hasta)` / `D2.cierre(tl, t)` | `#placa` (▲ + `.aviso` + `.fuente`) y `#outro` (logo SVG + `.url`). |
| `D2.cortinas(tl, [cortes])` | `#wipe` con `.tri-ico`: tapa 0,15 s antes de cada corte, destapa 0,24 s después. |
| `D2.subtitulos(tl, CAPS, fin)` | `#caps`: tramos de `locucion.json` tal cual. |

## Audio

Estándar desde el 05/12/2026: **−16 LUFS integrados en shorts (por defecto) y −14 LUFS en videos largos de YouTube (`--lufs -14`), pico ≤ −1 dBTP, LRA < 9 LU**. `mezcla.mjs` aplica compresión suave (`acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2`) y `loudnorm` de dos pasadas (`I=-14:TP=-1:LRA=9`, `linear=true`). Los videos de Nvidia, a −16, sonaban bajos. Opciones: `--sin-voz`, `--voz`, `--musica`, `--salida`, `--tiempos assets/js/tiempos.js` (video largo con hueco para las placas, como Nvidia) y `--lufs/--tp/--lra` para casos puntuales. Medido: demo solo música −14,0 LUFS / −1,1 dBTP; con voz −14,2 LUFS / −1,3 dBTP / LRA 0,6.

## Errores que ya nos pasaron

- Nada de `transform` en el CSS de `#wipe`: GSAP lo lee como píxeles y las cortinas verticales quedan tapando la escena (el check lo marca como `text_occluded`).
- Tiempos mínimos de lectura del check (Craft `line_unread`): unos 0,5 s + 0,3 s por palabra. Placa de fuente y aviso ≥ 2,4 s con fuente corta; logo ≥ 2,5 s; el último ítem de una lista necesita ~1,3 s en pantalla.
- Video sin `<audio>` → aviso `film_silent`. Generá la música aunque no haya locución.
- Los avisos `nested_structure_needs_subcomposition` son aceptables en esta plantilla.
- Si un plano en el piso no se ve, probá `side: THREE.DoubleSide` (así se arregló `PZ.pistas`).
