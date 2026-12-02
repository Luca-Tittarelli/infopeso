// Eventos de uso anónimos para medir el embudo (ver /api/events y las vistas metricas_* de supabase/schema.sql).
// Se identifica el navegador con un número al azar guardado en localStorage; no se envían IP, montos, tickers ni datos personales.
// Todo está envuelto en try/catch: medir nunca debe romper la página.

const ANON_KEY = 'infopeso_aid';
const LINKED_PREFIX = 'infopeso_linked_';
// Navegadores del equipo: con ?interno=1 dejan de enviar eventos (y con ?interno=0 vuelven a hacerlo).
const INTERNAL_KEY = 'infopeso_interno';
// Por dónde llegó esta pestaña al sitio (google, x, reddit, directo…). Se decide al entrar y vale para toda la visita.
const CHANNEL_KEY = 'infopeso_canal';
const sentOnce = new Set();
let memoryId = null;
// Rutas recorridas en este documento con navegación del cliente (las anota UsageTracker en el layout).
const visitedPaths = [];

function randomId() {
    try {
        return crypto.randomUUID().replace(/-/g, '');
    } catch {
        return Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('').slice(0, 32).padEnd(16, '0');
    }
}

function anonId() {
    try {
        let id = localStorage.getItem(ANON_KEY);
        if (!id || !/^[A-Za-z0-9_-]{8,40}$/.test(id)) {
            id = randomId();
            localStorage.setItem(ANON_KEY, id);
        }
        return id;
    } catch {
        memoryId = memoryId ?? randomId();
        return memoryId;
    }
}

function isInternal() {
    try {
        return localStorage.getItem(INTERNAL_KEY) === '1';
    } catch {
        return false;
    }
}

export function track(name, props = {}) {
    if (isInternal()) return;
    try {
        const body = JSON.stringify({ name, anonId: anonId(), path: window.location.pathname, props });
        const blob = new Blob([body], { type: 'application/json' });
        if (!(navigator.sendBeacon && navigator.sendBeacon('/api/events', blob))) {
            fetch('/api/events', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
        }
    } catch {
        // sin red, bloqueado o sin soporte: se ignora
    }
}

// Una sola vez por carga de página (por ejemplo cartera_view, que el cambio de pestañas vuelve a montar).
export function trackOnce(name, props) {
    if (sentOnce.has(name)) return;
    sentOnce.add(name);
    track(name, props);
}

// Primera vez que este navegador ve a ese usuario con sesión: une el embudo anónimo con el registro.
export function trackAccountLinked(userId) {
    try {
        const key = `${LINKED_PREFIX}${userId}`;
        if (localStorage.getItem(key)) return;
        localStorage.setItem(key, '1');
        track('account_linked');
    } catch {
        // sin localStorage no se puede saber si ya se midió: mejor no medir que duplicar
    }
}

// ─── Contexto de la visita (lo usa cartera_view) ──────────────────────────────

// ?interno=1 marca este navegador como del equipo; ?interno=0 lo desmarca.
export function applyInternalFlag() {
    try {
        const flag = new URLSearchParams(window.location.search).get('interno');
        if (flag === '1') localStorage.setItem(INTERNAL_KEY, '1');
        else if (flag === '0') localStorage.removeItem(INTERNAL_KEY);
    } catch {
        // sin localStorage: se sigue midiendo
    }
}

// El orden importa: gemini.google.com tiene que ganarle a google.
const CHANNELS = [
    [/(^|\.)gemini\.google\./, 'gemini'],
    [/(^|\.)google\./, 'google'],
    [/(^|\.)bing\.com$/, 'bing'],
    [/(^|\.)duckduckgo\.com$/, 'duckduckgo'],
    [/(^|\.)(t\.co|twitter\.com|x\.com)$/, 'x'],
    [/(^|\.)reddit\.com$/, 'reddit'],
    [/(^|\.)instagram\.com$/, 'instagram'],
    [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'facebook'],
    [/(^|\.)tiktok\.com$/, 'tiktok'],
    [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
    [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'linkedin'],
    [/(^|\.)(t\.me|telegram\.org)$/, 'telegram'],
    [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp'],
    [/(^|\.)(chatgpt\.com|openai\.com)$/, 'chatgpt'],
    [/(^|\.)perplexity\.ai$/, 'perplexity'],
    [/(^|\.)claude\.ai$/, 'claude'],
];

const cleanLabel = (s) => String(s).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20);

function channelFromHost(hostname) {
    const host = hostname.toLowerCase();
    return CHANNELS.find(([re]) => re.test(host))?.[1] ?? 'otro';
}

// Al entrar al sitio (carga completa): utm_source o ?ref= mandan; si no, el sitio de donde vino.
// Una navegación interna con recarga no pisa el canal que ya tenía la pestaña.
export function rememberChannel() {
    try {
        const params = new URLSearchParams(window.location.search);
        const explicit = params.get('utm_source') || (params.get('ref') === 'resumen' ? 'email' : null);
        const referrer = document.referrer ? new URL(document.referrer) : null;
        const external = referrer && referrer.host !== window.location.host;
        const channel = explicit ? cleanLabel(explicit) : external ? channelFromHost(referrer.hostname) : null;
        if (channel) sessionStorage.setItem(CHANNEL_KEY, channel);
        else if (!sessionStorage.getItem(CHANNEL_KEY)) sessionStorage.setItem(CHANNEL_KEY, referrer ? 'interno' : 'directo');
    } catch {
        // sin sessionStorage o referrer inválido: el canal queda sin dato
    }
}

function channel() {
    try {
        return sessionStorage.getItem(CHANNEL_KEY) || 'sin-dato';
    } catch {
        return 'sin-dato';
    }
}

export function notePath(pathname) {
    if (!pathname || visitedPaths[visitedPaths.length - 1] === pathname) return;
    visitedPaths.push(pathname);
    if (visitedPaths.length > 10) visitedPaths.shift();
}

// La página anterior dentro del sitio, si se llegó con navegación del cliente. null si esta es la página de entrada.
function previousPath() {
    const current = window.location.pathname;
    const last = visitedPaths.length - 1;
    // UsageTracker puede no haber anotado todavía la ruta actual.
    const index = visitedPaths[last] === current ? last - 1 : last;
    return index >= 0 ? visitedPaths[index] : null;
}

const SECTIONS = [
    [/^\/$/, 'home'],
    [/^\/Empresas\/.+/i, 'ficha'],
    [/^\/Empresas\/?$/i, 'empresas'],
    [/^\/guias/i, 'guia'],
    [/^\/Cambios/i, 'cambios'],
    [/^\/RentaFija/i, 'renta-fija'],
    [/^\/Mercado/i, 'mercado'],
    [/^\/Economia/i, 'economia'],
    [/^\/(registro|ingresar|cuenta|recuperar-clave|actualizar-clave|baja)/i, 'cuenta'],
];

function sectionOf(pathname) {
    return SECTIONS.find(([re]) => re.test(pathname))?.[1] ?? 'otra';
}

// Celular o tablet: sin mouse ni hover. Ahí casi ningún broker deja bajar un archivo.
export function isTouchDevice() {
    try {
        return window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    } catch {
        return false;
    }
}

// De dónde viene la visita: canal de llegada al sitio, sección desde la que entró a esta página y tipo de dispositivo.
export function visitContext() {
    try {
        const previous = previousPath();
        return { canal: channel(), from: previous ? sectionOf(previous) : 'entrada', mobile: isTouchDevice() };
    } catch {
        return {};
    }
}
