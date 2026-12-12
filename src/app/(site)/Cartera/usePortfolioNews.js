'use client';

import { useEffect, useState } from 'react';

// Noticias de los últimos 7 días de las empresas de la cartera (ver /api/portfolio-news). Se piden una sola vez y las
// usan el módulo de noticias y las filas de «Tus activos». La API acepta hasta 8 empresas: las de más peso.
export const MAX_NEWS_COMPANIES = 8;

// Hora (en ms) en que este navegador vio las noticias por última vez. Solo una marca de tiempo: sin tickers ni datos personales.
const SEEN_KEY = 'infopeso_noticias_vistas';

function readSeen() {
    try {
        const value = Number(localStorage.getItem(SEEN_KEY));
        return Number.isFinite(value) && value > 0 ? value : null;
    } catch {
        return null;
    }
}

function writeSeen(time) {
    try {
        localStorage.setItem(SEEN_KEY, String(time));
    } catch {
        // sin almacenamiento: no se marcan noticias nuevas en la próxima visita
    }
}

// `remember: false` (cartera de ejemplo) no actualiza la marca de la última visita. `enabled: false` espera (por ejemplo,
// a que lleguen los precios, que deciden qué empresas pesan más).
// `newSince` es la hora de la visita anterior, leída una vez por carga de página: en la primera visita es null y
// ninguna noticia se marca como nueva.
export function usePortfolioNews(catalogSymbols, { remember = true, enabled = true } = {}) {
    // Las de más peso, ordenadas alfabéticamente: si cambia el orden por precio pero no las empresas, no se vuelve a pedir.
    const key = enabled ? [...catalogSymbols.slice(0, MAX_NEWS_COMPANIES)].sort().join(',') : '';
    const [state, setState] = useState({ key: null, items: [], status: 'loading' });
    const [tick, setTick] = useState(0);
    const [newSince] = useState(() => (typeof window === 'undefined' ? null : readSeen()));

    useEffect(() => {
        if (!key) return;
        let alive = true;
        fetch(`/api/portfolio-news?symbols=${encodeURIComponent(key)}`)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error('noticias'))))
            .then((d) => {
                if (!alive) return;
                setState({ key, items: d.items ?? [], status: d.failed ? 'error' : 'ok' });
                if (remember && !d.failed) writeSeen(Date.now());
            })
            .catch(() => { if (alive) setState({ key, items: [], status: 'error' }); });
        return () => { alive = false; };
    }, [key, tick, remember]);

    const loading = Boolean(key) && (state.key !== key || state.status === 'loading');
    return {
        items: state.key === key ? state.items : [],
        status: state.status,
        loading,
        newSince,
        retry: () => setTick((t) => t + 1),
    };
}

// La noticia salió después de la visita anterior.
export const isNewSince = (item, newSince) => newSince !== null && Date.parse(item.date) > newSince;
