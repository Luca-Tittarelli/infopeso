---
name: video
description: Fábrica de videos de Infopeso manejada desde el celular - a partir de un pedido corto («hacé un video de X») investiga, escribe el guion, pide un OK, genera la locución con la voz de Lionel (ElevenLabs), compone y renderiza con HyperFrames, manda el MP4 y, con un «sí» explícito, lo sube a YouTube Shorts y TikTok. Usala cuando pidan un video, reel o short de punta a punta, sobre todo si el pedido llega por Remote Control desde la app de Claude.
---

# Fábrica de videos (de punta a punta)

Pensada para que el usuario la maneje **desde el celular** con Remote Control: él escribe una línea y responde dos veces (guion y publicación). Todo lo demás lo hacés solo.

## Cómo escribir mientras trabajás

- Mensajes cortos, para leer en una pantalla chica: sin tablas anchas, sin rutas largas en el cuerpo, sin bloques de código salvo la locución.
- Un aviso breve al terminar cada etapa («Guion listo», «Render listo»). No narres cada comando.
- Solo dos pausas: **guion** y **publicación**. No hagas otras preguntas salvo que falte algo imprescindible (una sola vez, con opciones).

## Etapa 1 — Guion (sin pausas)

1. Leé `contexto/voz-y-tono.md`, `contexto/compliance.md`, `contexto/fuentes-de-datos.md` y las últimas líneas de `contenido/registro.md` (para no repetir ganchos).
2. **Datos reales:** `node herramientas/datos.mjs --json` para dólar, riesgo país e inflación; para noticias, buscá en la web y anotá fuente, fecha y hora de cada cifra. Lo que no puedas confirmar va como «pendiente», nunca inventado.
3. **Guion** con la skill `guion-video`. Elegí vos la línea narrativa recomendada: las otras dos van en una línea cada una, no esperes a que elija. Por defecto: vertical 1080×1920, 30–60 s, unas 2,2 palabras por segundo.
4. Creá `contenido/borradores/AAAA-MM-DD-slug.md` (plantilla `contenido/plantilla-pieza.md`) con guion, datos, fuentes y pendientes.
5. Creá `videos/AAAA-MM-DD-slug/` copiando `videos/_plantilla-3d` (o `_plantilla-dato` si es todo 2D) y escribí ahí `locucion.txt`. Estándar visual: 3D + 2D: 3D (three.js) en los momentos importantes —gancho, cifra central, metáfora principal, placas de capítulo— y 2D en el resto (ver `marca/guia-visual-para-piezas.md`). En el guion, marcá cada escena como [3D] o [2D]:
   - una línea por subtítulo; `voz || subtítulo` cuando la voz dice números con letras y el subtítulo los muestra con cifras;
   - línea vacía entre escenas; `[pausa 0.8]` al final de una línea para un silencio.

### PAUSA 1: mandá el guion

Un solo mensaje con:
- la idea en una frase y la duración estimada;
- la locución completa (es lo que más le importa revisar);
- qué se ve, en 3–5 viñetas cortas;
- los datos con su fuente, y los **pendientes** marcados;
- la pregunta final: «¿Dale, o cambio algo?».

Esperá la respuesta. «Dale», «ok», «sí» = seguí. Si pide cambios, aplicalos y volvé a mandar solo lo que cambió.

## Etapa 2 — Producción (sin pausas)

1. **Locución con Lionel:** desde `marketing/`, `node herramientas/locucion.mjs videos/<slug>/locucion.txt` (opciones `--velocidad 0.95`, `--estabilidad 0.6`). Deja `assets/audio/locucion.mp3` a −16 LUFS y `locucion.json` con los tiempos de cada tramo y escena. Imprime el arreglo `CAPS` para los subtítulos. **Las escenas se ajustan a esos tiempos**, no al revés.
   - Si falla con HTTP 401/402, avisá: la clave de `marketing/.env` no tiene plan pago o venció. No uses otra clave que encuentres en el sistema.
2. **Música:** sintetizada con un `musica.mjs` propio (como en `videos/2026-12-02-homenaje-buffett/musica.mjs`), sin samples ni licencias de terceros. Mezclá con ffmpeg (voz al frente, música baja) en `assets/audio/mezcla.mp3`, con la mezcla final a **−16 LUFS integrados en shorts y TikTok, −14 LUFS en videos largos de YouTube**, pico ≤ −1 dBTP. Medí el MP4 final con `ffmpeg -i video.mp4 -af ebur128=peak=true -f null -` antes de mandarlo.
3. **Composición, chequeo y render:** delegalo al subagente `editor-video`, pasándole la ruta del borrador, de `locucion.json` y de la mezcla. Así esta sesión no se llena de historial. Tiene que devolver el MP4 renderizado, el contact sheet y lo que no pudo verificar.
4. **Revisión:** subagente `revisor-marca` sobre el borrador y el contact sheet. Si devuelve cambios obligatorios, aplicalos (o pedíselos a `editor-video`) antes de seguir.
5. Escribí en el borrador los textos para subir (skill `copy-infopeso`):
   - **YouTube Shorts:** título de hasta 100 caracteres que termine en `#Shorts`, y descripción con fuentes y aviso.
   - **TikTok:** descripción con gancho, fuentes, aviso y 3–5 hashtags.

### PAUSA 2: mandá el video y pedí permiso para publicar

1. Mandá el MP4 con la herramienta para enviar archivos (`SendUserFile`, `status: "proactive"`), así le llega al celular.
2. En el mismo mensaje: duración, título de YouTube, descripción de TikTok y los pendientes que sigan abiertos.
3. Preguntá: «¿Lo publico en YouTube y TikTok?».

**Publicar necesita un «sí» explícito para esta pieza** (regla de `CLAUDE.md`, que no se negocia). «Sí» / «dale, publicalo» = las dos redes; «solo YouTube» = solo esa. Un «sí» de una pieza anterior no vale para esta. Si quedan pendientes de datos sin confirmar, recordalos antes de subir y pedí que los confirme.

## Etapa 3 — Publicación (solo con el «sí»)

Seguí `referencias/subida.md`: subida por **Claude in Chrome**, con las sesiones de YouTube y TikTok que el usuario ya tiene iniciadas en su Chrome.

Al terminar:
- Mandá los dos links.
- Sumá una línea por red a `contenido/registro.md`, con el formato de las existentes y la etiqueta IA.
- Mové el borrador a `contenido/publicados/` y cambiá su `estado` a `publicado`.

## Lo que nunca hacés

- Publicar sin el «sí» de esta pieza, programar publicaciones o subir a otras redes que no pidió.
- Escribir contraseñas, iniciar sesión, resolver captchas, aceptar términos nuevos o cambiar la configuración de las cuentas. Si aparece algo de eso, frená y avisale: lo hace él desde la PC o el celular.
- Usar la voz o la cara de una persona real (clonada o generada).
- Inventar cifras: lo que no esté confirmado queda como pendiente.
