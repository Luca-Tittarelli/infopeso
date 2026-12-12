// Indicadores donde una suba es una mala noticia: riesgo país e inflación (27 mensual, 28 interanual, 29 esperada).
// En ellos el color de la variación se invierte (rojo si sube, verde si baja); el triángulo sigue marcando la dirección.
const INVERSE = new Set(['riesgo-pais', '27', '28', '29']);

export const isInverseIndicator = (id) => INVERSE.has(String(id));

// Color de una línea de tendencia ('up' verde, 'down' rojo, 'neutral' gris) según cuánto cambió el valor.
export function trendTone(change, { invert = false } = {}) {
    if (!Number.isFinite(change) || change === 0) return 'neutral';
    const rising = change > 0;
    return rising !== invert ? 'up' : 'down';
}
