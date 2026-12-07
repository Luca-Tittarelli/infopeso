// Tiempos del video largo «¿De dónde saca la plata Nvidia?» · fuente única para index.html, musica.mjs y mezcla.mjs.
// Todo lo que sigue está en TIEMPO DE VOZ (segundos de assets/audio/locucion.json). La mezcla inserta un hueco de GAP
// segundos antes de cada capítulo para la placa 3D; T(v) convierte tiempo de voz en tiempo de video.
(function (root) {
  const GAP = 2.6;
  // Punto de corte de cada capítulo (mitad del silencio entre el último tramo de un capítulo y el primero del siguiente)
  const SPL = [18.02, 80.04, 125.9, 189.02, 228.54, 322.2, 374.56];
  const T = (v) => {
    let k = 0;
    for (const s of SPL) if (v >= s) k++;
    return v + GAP * k;
  };
  const PLATES = SPL.map((s, k) => s + GAP * k); // inicio de cada placa (tiempo de video)
  const TITLES = [
    ["Capítulo 1", "De los videojuegos a la inteligencia artificial", "01"],
    ["Capítulo 2", "Los números", "02"],
    ["Capítulo 3", "¿De dónde sale la plata?", "03"],
    ["Capítulo 4", "¿Quién paga?", "04"],
    ["Capítulo 5", "¿Por qué es tan difícil competirle?", "05"],
    ["Capítulo 6", "¿Qué la puede frenar?", "06"],
    ["Cierre", "En resumen", "▲"],
  ];
  const VOICE_END = 407.68;
  const PLACA = +(T(VOICE_END) + 0.5).toFixed(2); // placa de fuentes
  const LOGO = +(PLACA + 7.6).toFixed(2); // la placa de fuentes dura lo que lleva leerla
  const END = +(LOGO + 3.2).toFixed(2);

  // Tomas 3D: [inicio (voz), set]. Cada set sigue hasta la toma siguiente.
  const SHOTS = [
    [0, "A"], [10.3, "IDX"],
    [18.02, "H"], [39.1, "K"], [54.42, "H"],
    [80.04, "CAL"], [86.0, "COL"], [100.6, "BILL"], [109.1, "BARS"], [116.2, "CAL"],
    [125.9, "BLK"], [141.32, "GRID"], [145.5, "AISLE"], [155.86, "SYS"], [173.1, "GOLD"],
    [189.02, "RACKS"], [217.16, "FEW"],
    [228.54, "GOLD"], [232.3, "WALL"], [240.6, "CODE"], [264.0, "WALL"], [267.7, "SWITCH"], [273.9, "NET"], [285.7, "WALL"],
    [287.98, "STAIRS"], [296.1, "WALL"], [298.6, "FAB"], [308.34, "MARGIN"], [318.1, "WALL"],
    [322.2, "CARDS"], [328.6, "FEW"], [332.36, "CARDS"], [335.82, "COMP"], [348.44, "CARDS"], [350.38, "FEW"], [355.1, "CARDS"],
    [357.9, "CHAIR"], [368.9, "ARROW"],
    [374.56, "TRIO"], [381.6, "BILL"], [386.6, "FEW"], [389.2, "GOLD"],
  ];
  // Contadores [inicio (voz), duración] → ticks en la música
  const COUNTS = [
    [0.2, 1.3], [62.6, 1.6], [86.3, 2.4], [104.9, 0.9], [109.7, 1.4], [116.5, 2.0], [122.2, 1.0], [128.9, 1.2],
    [135.9, 2.2], [141.6, 1.9], [194.8, 2.0], [201.9, 1.0], [204.9, 2.0], [212.8, 1.0], [241.0, 2.5], [245.3, 1.2],
    [312.1, 2.0], [381.9, 0.9],
  ];
  // Impactos 3D [tiempo (voz), fuerza]
  const IMPACTS = [
    [7.45, 0.42], [39.7, 0.3], [69.9, 0.3], [105.0, 0.45], [121.5, 0.35], [137.6, 0.4], [157.2, 0.3], [166.4, 0.35],
    [213.0, 0.4], [233.0, 0.28], [233.8, 0.28], [234.6, 0.28], [235.4, 0.34], [260.2, 0.38], [277.6, 0.3], [278.4, 0.3],
    [279.2, 0.3], [314.0, 0.3], [352.6, 0.4], [358.3, 0.35], [369.5, 0.4],
  ];
  const CAPS = [
    [0, 3.88, "Nvidia gana más de US$ 700 millones por día."],
    [4.16, 6.48, "No de facturación. De ganancia."],
    [6.72, 10.12, "Y hace 30 años vendía placas de video para jugar."],
    [10.48, 17.8, "En este video te cuento de dónde sale esa plata, quién se la paga, por qué es tan difícil competirle y qué la puede frenar."],
    [18.24, 21.36, "Nvidia nace en 1993, en California."],
    [21.76, 26.84, "La fundan tres ingenieros: Jensen Huang, Chris Malachowsky y Curtis Priem."],
    [27.12, 32.88, "La idea: chips para que los juegos en 3D se vieran mejor."],
    [32.96, 38.96, "En 1999 lanza la GeForce: «la primera GPU», según Nvidia."],
    [39.28, 44.08, "¿Qué es una GPU? Un chip que hace miles de cuentas chiquitas al mismo tiempo."],
    [44.16, 49.36, "Para dibujar una imagen, eso es perfecto: cada punto de la pantalla es una cuenta."],
    [49.41, 54.4, "Pero alguien se dio cuenta de que esas cuentas en paralelo servían para mucho más que jugar."],
    [54.48, 57.04, "En 2006, Nvidia lanza CUDA."],
    [57.12, 62.32, "Es el software que permite usar sus chips para cualquier cálculo, no solo para gráficos."],
    [62.4, 64.52, "Durante años pareció una apuesta rara."],
    [64.72, 70.96, "Hasta que en 2012 una red neuronal, AlexNet, ganó un concurso de imágenes."],
    [71, 73.44, "Y la habían entrenado con placas de Nvidia."],
    [73.76, 79.68, "Ahí empieza la inteligencia artificial moderna. Y Nvidia ya tenía el chip y el software listos."],
    [80.4, 86, "Último trimestre: 27/07 al 25/10/2026."],
    [86.08, 90.32, "Facturación: US$ 115.800 millones."],
    [90.56, 93.84, "Un año antes: US$ 57.000 millones."],
    [94.16, 96.48, "El doble en 12 meses."],
    [96.96, 100.32, "Próximo trimestre: espera US$ 130.000 millones."],
    [100.88, 104.32, "Pero lo impresionante no es cuánto vende. Es cuánto le queda."],
    [104.8, 109, "De cada US$ 100 que factura, US$ 56 son ganancia neta."],
    [109.28, 116, "Promedio del S&P 500: 14,9 %."],
    [116.32, 120.64, "Ganancia neta: US$ 65.300 millones."],
    [120.72, 125.72, "÷ 91 días = más de US$ 700 millones por día."],
    [126.08, 128.52, "Nvidia divide su negocio en dos partes."],
    [128.72, 135.36, "Edge Computing: US$ 8.200 millones."],
    [135.76, 141.28, "Centros de datos: US$ 107.600 millones."],
    [141.36, 145.12, "93 de cada 100 dólares."],
    [145.84, 149.36, "Un centro de datos es un galpón enorme lleno de computadoras."],
    [149.44, 155.84, "Ahí se entrenan los modelos de inteligencia artificial, y ahí funcionan cada vez que le hacés una pregunta a un chatbot."],
    [155.87, 158.36, "Y lo que Nvidia vende no es un chip suelto."],
    [158.64, 166, "Vende sistemas completos: racks con decenas de chips conectados, el cableado que los une y el software para usarlos."],
    [166.24, 173, "Vera Rubin: «el lanzamiento más rápido de su historia», según Nvidia."],
    [173.2, 175.12, "Es la vieja historia de la fiebre del oro."],
    [175.6, 180.28, "Cuando todos salen a buscar oro, el que se hace rico seguro es el que vende las palas."],
    [180.48, 183.68, "Hoy todos compiten por tener la mejor inteligencia artificial."],
    [184.24, 188.92, "Nvidia no tiene que ganar esa carrera. Le alcanza con venderles las palas a todos."],
    [189.12, 190.56, "¿Y quién compra esas palas?"],
    [190.96, 194.44, "Nvidia separa a sus clientes de centros de datos en dos grupos."],
    [194.64, 201.28, "Hiperescaladores: US$ 60.100 millones."],
    [201.76, 204.44, "52 % de la facturación."],
    [204.64, 212.64, "Nubes de IA, industria y empresas: US$ 47.500 millones."],
    [212.68, 217.04, "+195 % en un año."],
    [217.28, 220.64, "Nvidia no publica los nombres de sus clientes en estos números."],
    [220.67, 228.44, "Pero el punto es claro: una parte enorme de la plata depende de unas pocas empresas que están gastando como nunca en centros de datos."],
    [228.64, 232.16, "Si el negocio es tan bueno, ¿por qué no aparecen otros a vender palas?"],
    [232.48, 237.28, "Aparecen. Pero Nvidia tiene cuatro ventajas que tardó décadas en construir."],
    [237.52, 240.4, "La primera, y la más importante, es CUDA."],
    [240.8, 244.96, "CUDA: 20 años."],
    [245.2, 247.92, "Más de 11 millones de programadores, según Nvidia."],
    [248.32, 252.76, "Las herramientas, las librerías y los cursos están pensados para CUDA."],
    [252.96, 258.8, "Cambiarse a otro chip no es enchufar otra placa: es reescribir y volver a probar mucho de ese trabajo."],
    [259.2, 263.84, "Eso, en economía, se llama costo de cambio. Y es altísimo."],
    [264.08, 267.52, "La segunda: no vende un chip, vende el sistema entero."],
    [267.92, 273.68, "2020: compra Mellanox por US$ 7.000 millones."],
    [274.08, 279.92, "Con eso suma los cables y los equipos que conectan miles de chips para que trabajen como si fueran uno solo."],
    [280.32, 285.6, "Chips, redes y software, todo de la misma marca y pensado para funcionar junto."],
    [285.84, 287.88, "La tercera: la velocidad."],
    [288.08, 291.48, "Huang le puso a Nvidia un ritmo de un chip nuevo por año."],
    [291.68, 295.84, "Cuando un competidor alcanza el chip de hoy, Nvidia ya está vendiendo el siguiente."],
    [296.24, 298.48, "Y la cuarta: no tiene fábricas."],
    [298.8, 302.32, "Los fabrica TSMC, en Taiwán."],
    [302.4, 308.2, "Eso le permite poner casi toda su plata en investigación, sin cargar con el costo de construir plantas."],
    [308.48, 311.52, "¿Cómo se ve todo esto en los números? En el margen bruto."],
    [311.92, 318.08, "Margen bruto: 74,8 %."],
    [318.12, 321.92, "Ese margen solo lo puede cobrar alguien que tiene pocos rivales de verdad."],
    [322.48, 324.96, "Ahora, los riesgos. Porque los hay."],
    [325.36, 332.16, "El primero: depender de pocos clientes. Si esas empresas deciden gastar menos, Nvidia lo siente enseguida."],
    [332.56, 335.72, "El segundo: la competencia, que igual existe."],
    [335.92, 342.4, "Google y Amazon diseñan sus propios chips para inteligencia artificial, y AMD vende placas que compiten de frente."],
    [342.56, 348.24, "Y sus mayores clientes son, justamente, los que más incentivo tienen para depender menos de Nvidia."],
    [348.64, 350.28, "El tercero: China."],
    [350.48, 355, "Pronóstico: sin chips de centros de datos para China."],
    [355.2, 357.76, "Y el cuarto, nuevo: el liderazgo."],
    [357.96, 362.28, "12/11/2026: Huang renuncia como CEO."],
    [362.4, 365.88, "23/11/2026: el directorio lo restituye."],
    [365.93, 368.84, "La investigación interna sigue abierta."],
    [369.04, 374.4, "La acción, por debajo de hace un año."],
    [374.72, 375.56, "Resumiendo."],
    [375.76, 381.44, "Nvidia gana plata vendiendo los chips, los sistemas y el software con los que funciona la inteligencia artificial."],
    [381.76, 386.56, "De cada US$ 100, le quedan US$ 56."],
    [386.64, 389.04, "Sus clientes son pocos y muy grandes."],
    [389.36, 392.32, "La pregunta es cuánto más va a durar la fiebre del oro."],
    [392.64, 396.16, "Y si cuando termine, todavía va a necesitar tantas palas."],
    [396.48, 401.32, "Esto no es una recomendación de inversión: es para que entiendas de dónde sale la plata."],
    [401.52, 407.68, "infopeso.com.ar/Cartera"],
  ];
  root.TIEMPOS = { GAP, SPL, T, PLATES, TITLES, VOICE_END, PLACA, LOGO, END, SHOTS, COUNTS, IMPACTS, CAPS };
})(typeof window !== "undefined" ? window : globalThis);
