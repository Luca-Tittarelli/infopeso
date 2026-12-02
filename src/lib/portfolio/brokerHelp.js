// Cómo traer la tenencia de cada broker. Solo se escriben pasos confirmados con una fuente:
// los brokers sin pasos verificados muestran la guía general hasta que se confirmen con capturas reales.

export const BROKER_HELP = {
    // Fuente: centro de ayuda de Cocos, «¿Dónde puedo ver y descargar mis tenencias?» (consultado el 01/12/2026).
    // El formato del archivo (instrumento;cantidad;precio;moneda;total) está verificado con archivos reales en importCsv.js.
    Cocos: {
        steps: [
            'En la web de Cocos, en tu portfolio, hacé clic en «Descargar Portfolio» (arriba a la derecha).',
            'Elegí la fecha de hoy en el calendario.',
            'Descargá el reporte en formato CSV (no en PDF) y subilo acá.',
        ],
        helpUrl: 'https://intercom.help/cocoscapital/es/articles/10508151-donde-puedo-ver-y-descargar-mis-tenencias',
        // El mismo artículo explica cómo descargarla desde la app.
        appDownload: true,
    },
};

export function brokerSteps(broker, label) {
    if (BROKER_HELP[broker]) return BROKER_HELP[broker].steps;
    const where = broker === 'Otro' ? 'tu broker' : label;
    return [
        `Entrá a ${where} desde la computadora y buscá la sección donde ves tu tenencia (suele llamarse Tenencia, Portafolio o Mi cartera).`,
        'Si hay un botón para descargar o exportar, elegí CSV. Si solo baja Excel (.xlsx), abrilo y guardalo como CSV.',
        'Si no hay forma de descargarla, seleccioná la tabla de tu tenencia, copiala y pegala más abajo.',
    ];
}
