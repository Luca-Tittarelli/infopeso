'use client';

import { useEffect, useState } from 'react';
import CarteraReal from './CarteraReal';
import CarteraClient from './CarteraClient';
import { track } from '@/lib/track';
import { BROKERS } from '@/lib/portfolio/importCsv';

const TABS = [
    { id: 'real', label: 'Mi cartera' },
    { id: 'sim', label: 'Probar ideas' },
];

// Enlaces de la presentación (CarteraLanding) y de afuera. Pueden llevar un valor después del "=":
// #importar=cocos (broker ya elegido), #agregar=GGAL (ticker ya escrito), #simulador=TSLA (empresa sumada al simulador).
// #agregar también acepta la cantidad que se escribió en la calculadora de la ficha: #agregar=TSLA&cantidad=10.
const INTENTS = ['importar', 'agregar', 'ejemplo'];
const BROKER_BY_SLUG = new Map(BROKERS.map((b) => [b.slug, b.id]));

function cleanSymbol(raw) {
    try {
        const value = decodeURIComponent(raw).trim().toUpperCase();
        return /^[A-Z0-9.-]{1,15}$/.test(value) ? value : null;
    } catch {
        return null;
    }
}

// Dos vistas: "Mi cartera" (lo que tenés, con cantidades y precios) y "Probar ideas" (simulador por porcentajes).
export default function CarteraApp() {
    const [tab, setTab] = useState('real');
    const [intent, setIntent] = useState(null);
    const [simFocus, setSimFocus] = useState(null);

    useEffect(() => {
        function onHash() {
            const params = new URLSearchParams(window.location.hash.slice(1));
            const [key, value = ''] = params.entries().next().value ?? [];
            if (key !== 'simulador' && !INTENTS.includes(key)) return;
            const quantity = Number(params.get('cantidad'));
            setTab(key === 'simulador' ? 'sim' : 'real');
            if (key === 'simulador') {
                setIntent(null);
                setSimFocus(cleanSymbol(value));
            } else {
                setIntent({
                    type: key,
                    ticker: key === 'agregar' ? cleanSymbol(value)?.replace(/\.BA$/, '') ?? null : null,
                    quantity: key === 'agregar' && Number.isFinite(quantity) && quantity > 0 ? quantity : null,
                    broker: key === 'importar' ? BROKER_BY_SLUG.get(value.toLowerCase()) ?? null : null,
                });
            }
            if (key === 'ejemplo') track('demo_view');
            // Sin el hash en la URL, el mismo enlace vuelve a funcionar en el próximo clic.
            history.replaceState(history.state, '', window.location.pathname + window.location.search);
            document.getElementById('cartera-app')?.scrollIntoView({ block: 'start' });
        }
        onHash();
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);

    // Al cambiar de pestaña a mano se descarta el enlace pendiente: volver a "Mi cartera" no reabre el panel.
    function selectTab(id) {
        setTab(id);
        setIntent(null);
        setSimFocus(null);
    }

    function onKeyDown(e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const i = TABS.findIndex((t) => t.id === tab);
        const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
        selectTab(next.id);
        document.getElementById(`tab-${next.id}`)?.focus();
    }

    return (
        <>
            <div id="cartera-app" className="pulso-container" style={{ paddingBottom: 'var(--space-4)', scrollMarginTop: '80px' }}>
                <div role="tablist" aria-label="Vistas de la cartera" onKeyDown={onKeyDown} className="flex flex-wrap gap-2">
                    {TABS.map((t) => (
                        <button
                            key={t.id}
                            id={`tab-${t.id}`}
                            type="button"
                            role="tab"
                            aria-selected={tab === t.id}
                            aria-controls="cartera-panel"
                            tabIndex={tab === t.id ? 0 : -1}
                            className={tab === t.id ? 'pill-active' : 'pill-inactive'}
                            style={{ minHeight: '44px' }}
                            onClick={() => selectTab(t.id)}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>
            <div id="cartera-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
                {tab === 'real' ? <CarteraReal intent={intent} /> : <CarteraClient focus={simFocus} />}
            </div>
        </>
    );
}
