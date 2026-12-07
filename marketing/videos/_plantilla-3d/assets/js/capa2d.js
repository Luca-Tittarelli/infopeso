// capa2d.js — helpers GSAP para la capa 2D (HTML/SVG) de Infopeso. Requiere gsap; usa contar()/rodillo() de motor3d.js si están.
// Todos reciben la timeline (pausada) y tiempos absolutos en segundos. Eases sin rebote: expo.out / power3.out / power2.in.
// El HTML de cada bloque está en index.html (marcado de ejemplo) y los estilos en assets/capa2d.css.
const D2 = (() => {
  const q = (s) => (typeof s === "string" ? document.querySelector(s) : s);
  const qa = (s, root = document) => (typeof s === "string" ? root.querySelectorAll(s) : s);
  const IR = { immediateRender: false };

  // Entrada con empujón corto (bloque de texto de una escena). Si t <= 0 el bloque ya está (cuadro 0 = miniatura).
  const punch = (tl, sel, t) => (t <= 0 ? gsap.set(q(sel), { opacity: 1 }) : tl.fromTo(q(sel), { opacity: 0, y: 70, scale: 1.05 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "expo.out", ...IR }, t));
  // Salida corta hacia arriba (antes del corte siguiente).
  const fuera = (tl, sel, t) => tl.fromTo(q(sel), { opacity: 1, y: 0 }, { opacity: 0, y: -30, duration: 0.22, ease: "power2.in", ...IR }, t);
  // Elemento interno que aparece más tarde (ponele la clase .late para que arranque oculto).
  const aparece = (tl, sel, t) => tl.fromTo(qa(sel), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", ...IR }, t);
  // Cambia un texto por otro en el mismo lugar (a sale, b entra).
  const reemplazo = (tl, a, b, t) => {
    tl.fromTo(q(a), { opacity: 1, y: 0 }, { opacity: 0, y: -40, duration: 0.25, ease: "power2.in", ...IR }, t);
    tl.fromTo(q(b), { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out", ...IR }, t + 0.2);
  };
  // Tachado: <span class="tachado">texto<i></i></span>
  const tachar = (tl, sel, t) => tl.fromTo(q(sel).querySelector("i"), { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: "power3.out", ...IR }, t);

  // Titular + subtítulo: los hijos directos del bloque entran escalonados.
  const titular = (tl, sel, t, paso = 0.14) => tl.fromTo(q(sel).children, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out", stagger: paso, ...IR }, t);
  // Lista: <ul class="d2-lista"><li>…</li></ul> · cada ítem entra `paso` s después del anterior.
  const lista = (tl, sel, t, paso = 0.35) => tl.fromTo(qa(sel + " li"), { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out", stagger: paso, ...IR }, t);
  // Comparación: <div class="d2-comp"><div class="fila [dato]" data-valor="12.5" data-dec="1" data-pre="US$ " data-suf=" M">…</div></div>
  //   La barra se llena en proporción al mayor y el valor cuenta hasta data-valor (formato es-AR).
  const comparacion = (tl, sel, t, { paso = 0.4, dur = 1.0 } = {}) => {
    const filas = [...qa(sel + " .fila")];
    const max = Math.max(...filas.map((f) => +f.dataset.valor));
    filas.forEach((f, i) => {
      const t0 = t + i * paso, v = +f.dataset.valor, dec = +(f.dataset.dec || 0);
      const pre = f.dataset.pre || "", suf = f.dataset.suf || "";
      const val = f.querySelector(".val");
      tl.fromTo(f, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", ...IR }, t0);
      tl.fromTo(f.querySelector(".barra i"), { scaleX: 0 }, { scaleX: v / max, duration: dur, ease: "power3.out", ...IR }, t0 + 0.1);
      if (val && typeof contar === "function") contar(tl, val, 0, v, t0 + 0.1, dur, (x) => pre + fmt(x, dec) + suf);
    });
  };
  // Cita: <div class="d2-cita"><div class="comilla">«</div><div class="texto v-sub">…</div><div class="autor v-label">…</div></div>
  const cita = (tl, sel, t) => {
    const el = q(sel);
    tl.fromTo(el.querySelector(".comilla"), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.45, ease: "expo.out", ...IR }, t);
    tl.fromTo(el.querySelector(".texto"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.55, ease: "expo.out", ...IR }, t + 0.15);
    tl.fromTo(el.querySelector(".autor"), { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power1.out", ...IR }, t + 0.6);
  };

  // Placa de fuente y aviso (#placa) y cierre con logo (#outro).
  const placa = (tl, t, hasta) => {
    tl.fromTo("#placa .tri-ico", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "expo.out", ...IR }, t + 0.05);
    tl.fromTo("#placa .aviso", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.45, ease: "expo.out", ...IR }, t + 0.1);
    tl.fromTo("#placa .fuente", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out", ...IR }, t + 0.25);
    if (hasta) tl.fromTo("#placa .aviso", { scale: 1 }, { scale: 1.03, duration: hasta - t - 0.6, ease: "none", ...IR }, t + 0.55); // deriva lenta: nunca quieto
  };
  const cierre = (tl, t) => {
    tl.fromTo("#outro img", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.55, ease: "expo.out", ...IR }, t + 0.05);
    tl.fromTo("#outro .url", { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power1.out", ...IR }, t + 0.2);
  };

  // Cortinas de marca: en cada corte el panel #wipe barre la pantalla (alterna vertical/horizontal) con el ▲.
  // Tapa 0,15 s antes del corte y destapa 0,24 s después: el cambio de escena queda escondido debajo.
  const cortinas = (tl, cortes) => {
    gsap.set("#wipe", { yPercent: 100, xPercent: 0 });
    cortes.slice().sort((a, b) => a - b).forEach((c, i) => {
      const ax = i % 2 ? "xPercent" : "yPercent", other = i % 2 ? "yPercent" : "xPercent";
      tl.fromTo("#wipe", { [ax]: 100, [other]: 0 }, { [ax]: 0, duration: 0.15, ease: "power2.in", ...IR }, c - 0.15)
        .to("#wipe", { [ax]: -100, duration: 0.24, ease: "power3.out" }, c + 0.02);
      tl.fromTo("#wipe .tri-ico", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.12, ease: "power3.out", ...IR }, c - 0.12);
    });
  };

  // Subtítulos: CAPS = [[inicio, fin, "texto"], …] (de assets/audio/locucion.json, tal cual).
  // Cada tramo entra hasta `adelanto` s antes de decirse y queda hasta que entra el siguiente; el último, hasta `fin`.
  const subtitulos = (tl, CAPS, fin, { adelanto = 0.25 } = {}) => {
    const box = q("#caps");
    const on = (i) => (i === 0 ? 0 : Math.max(CAPS[i][0] - adelanto, CAPS[i - 1][1]));
    CAPS.forEach(([, , text], i) => {
      const el = document.createElement("div");
      el.className = "cap";
      el.innerHTML = "<span></span>";
      el.firstChild.textContent = text;
      box.appendChild(el);
      const off = i < CAPS.length - 1 ? on(i + 1) : fin;
      if (i === 0) { el.style.opacity = 1; tl.set(el, { opacity: 0 }, off); }
      else tl.set(el, { opacity: 1 }, on(i)).set(el, { opacity: 0 }, off);
    });
  };

  return { punch, fuera, aparece, reemplazo, tachar, titular, lista, comparacion, cita, placa, cierre, cortinas, subtitulos };
})();
window.D2 = D2;
