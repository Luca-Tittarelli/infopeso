# Subida a YouTube Shorts y TikTok (Claude in Chrome)

Solo después del «sí» explícito del usuario para **esta** pieza. Se sube con la extensión Claude in Chrome (herramientas `mcp__claude-in-chrome__*`), en el Chrome del usuario, donde YouTube y TikTok ya tienen la sesión iniciada en la cuenta de Infopeso.

## Antes de empezar

1. Leé la skill `chrome-browser` si está disponible y cargá en una sola llamada las herramientas: `tabs_context_mcp`, `tabs_create_mcp`, `navigate`, `computer`, `read_page`, `find`, `form_input` y `file_upload`.
2. Trabajá en una pestaña nueva y no toques las que el usuario tiene abiertas.
3. Si la extensión no responde o Chrome está cerrado, avisá: «Abrí Chrome en la PC con la extensión de Claude conectada y decime “listo”». No pases a otro navegador sin preguntar.
4. Si una página pide iniciar sesión, un captcha, verificación en dos pasos o aceptar términos, **frená y avisá**. No lo resolvés vos.
5. Antes de hacer clic, confirmá que la cuenta activa sea la de Infopeso (avatar o nombre del canal). Si es otra, frená.

Las interfaces cambian. Si un botón no está donde dice esta guía, mirá la pantalla (`read_page` o una captura) y buscá el equivalente. No adivines: si dudás, avisá.

## YouTube Shorts

1. Abrí `https://studio.youtube.com` → **Crear** → **Subir videos**.
2. Subí el MP4 con `file_upload` en el campo de archivo (ruta absoluta de `videos/<slug>/renders/<slug>.mp4`).
3. **Detalles:**
   - Título: el del borrador (termina en `#Shorts`).
   - Descripción: la del borrador, con fuentes y «No es recomendación de inversión.».
   - Audiencia: «No, no es contenido creado para niños».
   - En «Mostrar más»: **Contenido alterado o sintético → Sí** (la locución es una voz sintética realista). Idioma: español (Latinoamérica), si está la opción.
4. **Elementos del video:** no agregues nada.
5. **Visibilidad: Pública** → **Publicar**.
6. Copiá el link del diálogo final. Si es del tipo `youtu.be/...`, guardalo también como `https://youtube.com/shorts/<id>`.

## TikTok

1. Abrí `https://www.tiktok.com/tiktokstudio/upload`.
2. Subí el MP4 con `file_upload`.
3. **Descripción:** la del borrador. Si al escribir hashtags se abre una lista de sugerencias, cerrala con Escape: no elijas una sugerencia distinta.
4. **Portada:** dejá la que propone (el cuadro 0 ya es la miniatura).
5. **Configuración:**
   - Quién puede verlo: **Todos**.
   - **Contenido generado por IA: activado**.
   - Comentarios, dúos y pegues: como vengan.
6. **Publicar**. Si aparece una revisión de contenido («comprobando…»), esperala.
7. Abrí el perfil `https://www.tiktok.com/@infopeso` y copiá el link del video nuevo.

## Al final

- Mandale al usuario los dos links.
- Una línea por red en `contenido/registro.md` (la más reciente arriba), con el formato de las existentes: `Público. <link> · etiqueta IA: sí`.
- Si una de las dos falló, decí cuál, en qué paso y qué se ve en pantalla. No reintentes más de una vez.
