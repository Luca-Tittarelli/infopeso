'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/pulso/Button';
import { Delta } from '@/components/pulso/Delta';
import { formatNumber } from '@/utils/formatters';
import { CATALOG_BY_TICKER as CATALOG_BY_SYMBOL } from '@/utils/carteraData';
import { usePositions } from '@/hooks/usePositions';
import { summarize, buildAlerts, KIND_LABELS } from '@/lib/portfolio/valuation';
import { brokersOf } from '@/lib/portfolio/positionsStore';
import { BROKERS } from '@/lib/portfolio/importCsv';
import { TICKER_OPTIONS, tickerName } from '@/lib/portfolio/tickerOptions';
import CarteraAccountBar from './CarteraAccountBar';
import ImportPanel from './ImportPanel';
import BrokerPicker from './BrokerPicker';
import Evolution from './Evolution';
import CompanyAnalysis from './CompanyAnalysis';
import PortfolioNews from './PortfolioNews';
import { usePortfolioNews } from './usePortfolioNews';
import { track, trackOnce, visitContext, isTouchDevice } from '@/lib/track';
import { rememberPortfolio } from '@/lib/portfolio/landingHint';

// ─── Utilidades ───────────────────────────────────────────────────────────────

const ars = (n) => `$ ${formatNumber(n, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const usd = (n) => `US$ ${formatNumber(n, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const qty = (n) => formatNumber(n, { minimumFractionDigits: 0, maximumFractionDigits: 4 });
const pct = (n, d = 1) => `${formatNumber(n, { minimumFractionDigits: d, maximumFractionDigits: d })} %`;

// Un tono por tipo de activo. Cada segmento también lleva su texto: el color nunca es el único dato.
// Son colores de identidad (series-1, series-2): el verde y el rojo quedan solo para subas y bajas.
const KIND_COLOR = {
    stock: 'var(--series-1)',
    cedear: 'var(--series-2)',
    bond: 'var(--ink)',
    note: 'var(--ink-muted)',
    corp: 'var(--ink-subtle)',
    fund: 'var(--surface-200)',
    other: 'var(--surface-200)',
    cash: 'var(--line)',
};

const DEMO = [
    { broker: 'Ejemplo', symbol: 'GGAL', kind: 'stock', currency: 'ARS', quantity: 200, avgCost: null, fileValue: null },
    { broker: 'Ejemplo', symbol: 'YPFD', kind: 'stock', currency: 'ARS', quantity: 60, avgCost: null, fileValue: null },
    { broker: 'Ejemplo', symbol: 'AAPL', kind: 'cedear', currency: 'ARS', quantity: 30, avgCost: null, fileValue: null },
    { broker: 'Ejemplo', symbol: 'AL30', kind: 'bond', currency: 'ARS', quantity: 2000, avgCost: null, fileValue: null },
    { broker: 'Ejemplo', symbol: 'ARS', kind: 'cash', currency: 'ARS', quantity: 150000, avgCost: null, fileValue: 150000 },
    { broker: 'Ejemplo', symbol: 'USD', kind: 'cash', currency: 'USD', quantity: 300, avgCost: null, fileValue: 300 },
];

// Bloque del tablero que entra escalonado (ver .pulso-enter en globals.css).
const enter = (i) => ({ className: 'pulso-enter', style: { '--enter-i': i } });

const linkBtn = { color: 'var(--signal-text)', textDecoration: 'underline', textUnderlineOffset: '3px', background: 'none', border: 0, cursor: 'pointer', padding: 0, font: 'inherit' };

// Cotizaciones de BYMA y dólar MEP para los tickers de la cartera. Se renuevan cada minuto.
function useMarket(symbols, enabled) {
    const key = symbols.join(',');
    const [state, setState] = useState({ data: null, failed: false });
    const [tick, setTick] = useState(0);

    useEffect(() => {
        if (!enabled) return;
        let alive = true;
        const load = async () => {
            try {
                const res = await fetch(`/api/prices?symbols=${encodeURIComponent(key)}`);
                if (!res.ok) throw new Error('precios');
                const data = await res.json();
                if (alive) setState({ data, failed: Boolean(key) && !data.sourceOk });
            } catch {
                if (alive) setState((s) => ({ ...s, failed: true }));
            }
        };
        load();
        const id = setInterval(load, 60000);
        return () => { alive = false; clearInterval(id); };
    }, [key, enabled, tick]);

    return { ...state, retry: () => setTick((t) => t + 1) };
}

// Fundamentals de las empresas del catálogo (P/E, ROE, analistas, fechas). La API acepta 30 símbolos por pedido:
// carteras más grandes se piden en tandas.
const FUNDAMENTALS_BATCH = 30;

function useFundamentals(catalogSymbols) {
    const key = catalogSymbols.join(',');
    const [state, setState] = useState({ key: null, map: {} });
    useEffect(() => {
        if (!key) return;
        let alive = true;
        const symbols = key.split(',');
        const batches = [];
        for (let i = 0; i < symbols.length; i += FUNDAMENTALS_BATCH) batches.push(symbols.slice(i, i + FUNDAMENTALS_BATCH));
        Promise.all(batches.map((b) => fetch(`/api/portfolio-fundamentals?symbols=${encodeURIComponent(b.join(','))}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)))
            .then((results) => {
                if (alive) setState({ key, map: Object.assign({}, ...results.map((d) => d?.fundamentals ?? {})) });
            });
        return () => { alive = false; };
    }, [key]);
    // Mientras llega una tanda nueva se sigue mostrando lo que ya había; solo se espera si falta alguna empresa.
    const loading = Boolean(key) && state.key !== key && catalogSymbols.some((s) => !(s in state.map));
    return { map: state.map, loading };
}

// ─── Piezas de la pantalla ────────────────────────────────────────────────────

function Totals({ summary, updatedAt, demo }) {
    const time = updatedAt ? new Date(updatedAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }) : null;
    return (
        <article className="pulso-card-lg" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <p className="label" style={{ color: 'var(--ink-muted)', margin: 0 }}>{demo ? 'Cartera de ejemplo' : 'Tu cartera vale'}</p>
            <p className="display" style={{ margin: 0, fontVariantNumeric: 'tabular-nums' }}>{ars(summary.totalARS)}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {summary.totalUSD !== null && (
                    <span className="data" style={{ color: 'var(--ink-muted)' }}>
                        {usd(summary.totalUSD)} <span style={{ color: 'var(--ink-subtle)' }}>al dólar MEP ({ars(summary.mep)})</span>
                    </span>
                )}
                {summary.dayChangePct !== null && (
                    <span className="inline-flex items-center gap-2">
                        <Delta value={summary.dayChangePct} pill />
                        <span className="data" style={{ color: 'var(--ink-muted)' }}>
                            {summary.dayChangeARS >= 0 ? '+' : '−'}{ars(Math.abs(summary.dayChangeARS))} hoy
                        </span>
                    </span>
                )}
            </div>
            <p className="body-sm" style={{ color: 'var(--ink-subtle)', margin: 0 }}>
                {time ? `Actualizado ${time} · ` : ''}Precios de BYMA, pueden tener demora.
                {summary.pricedShare < 100 && ` El ${pct(100 - summary.pricedShare, 0)} de tu cartera se valúa con montos de tus archivos.`}
            </p>
        </article>
    );
}

function Distribution({ summary }) {
    if (summary.kinds.length === 0) return null;
    const label = summary.kinds.map((k) => `${k.label} ${pct(k.weight, 0)}`).join(', ');
    return (
        <article className="pulso-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h3 className="label" style={{ color: 'var(--ink-muted)', margin: 0 }}>En qué está tu plata</h3>
            <div role="img" aria-label={`Distribución de la cartera: ${label}`} style={{ display: 'flex', height: '14px', borderRadius: 'var(--radius-pill)', overflow: 'hidden', border: '1px solid var(--line)' }}>
                {summary.kinds.map((k) => (
                    <span key={k.kind} style={{ width: `${k.weight}%`, background: KIND_COLOR[k.kind], minWidth: k.weight > 0 ? '2px' : 0 }} />
                ))}
            </div>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2) var(--space-6)' }}>
                {summary.kinds.map((k) => (
                    <li key={k.kind} className="body-sm" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--ink-muted)' }}>
                        <span aria-hidden="true" style={{ width: '10px', height: '10px', borderRadius: '2px', background: KIND_COLOR[k.kind], border: '1px solid var(--line)' }} />
                        {k.label} <span className="data" style={{ color: 'var(--ink)' }}>{pct(k.weight, 0)}</span>
                    </li>
                ))}
            </ul>
            <p className="body-sm" style={{ color: 'var(--ink-muted)', margin: 0 }}>
                En pesos <span className="data" style={{ color: 'var(--ink)' }}>{pct(100 - summary.usdShare, 0)}</span> · En dólares <span className="data" style={{ color: 'var(--ink)' }}>{pct(summary.usdShare, 0)}</span>
            </p>
        </article>
    );
}

function Alerts({ alerts }) {
    if (alerts.length === 0) return null;
    return (
        <article className="pulso-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h3 className="label" style={{ color: 'var(--ink-muted)', margin: 0 }}>Para tener en cuenta</h3>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                {alerts.map((a) => (
                    <li key={a.id} style={{ borderLeft: '2px solid var(--signal)', paddingLeft: 'var(--space-3)' }}>
                        <p className="body" style={{ margin: 0, fontWeight: 700, color: 'var(--ink)' }}>{a.title}</p>
                        <p className="body-sm" style={{ margin: 0, color: 'var(--ink-muted)' }}>{a.text}</p>
                    </li>
                ))}
            </ul>
        </article>
    );
}

function HoldingRow({ h, readOnly, onRemove, newsCount = 0, onNews }) {
    const company = CATALOG_BY_SYMBOL.get(h.symbol);
    const name = company?.name ?? (h.kind === 'cash' ? (h.symbol === 'USD' ? 'Dólares en efectivo' : 'Pesos en efectivo') : KIND_LABELS[h.kind]);
    return (
        <details style={{ borderBottom: '1px solid var(--line)' }}>
            <summary style={{ cursor: 'pointer', padding: 'var(--space-3) var(--space-4)', listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', minHeight: '56px' }}>
                <div className="flex items-baseline justify-between gap-3">
                    <div style={{ minWidth: 0 }}>
                        <span className="body" style={{ fontWeight: 700, color: 'var(--ink)' }}>{h.symbol}</span>{' '}
                        <span className="body-sm" style={{ color: 'var(--ink-muted)' }}>{name}</span>
                    </div>
                    <span className="data" style={{ color: 'var(--ink)', whiteSpace: 'nowrap' }}>{ars(h.valueARS)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3" style={{ flex: 1, minWidth: 0 }}>
                        <span aria-hidden="true" style={{ flex: 1, maxWidth: '220px', height: '6px', background: 'var(--surface-200)', borderRadius: 'var(--radius-pill)', overflow: 'hidden' }}>
                            <span style={{ display: 'block', width: `${Math.min(100, h.weight)}%`, height: '100%', background: KIND_COLOR[h.kind] === 'var(--line)' ? 'var(--ink-subtle)' : KIND_COLOR[h.kind] }} />
                        </span>
                        <span className="data" style={{ color: 'var(--ink-muted)' }}>{pct(h.weight)}</span>
                        {h.currency === 'USD' && h.kind !== 'cash' && <span className="source-badge">US$</span>}
                        {!h.priced && <span className="source-badge">Sin precio en vivo</span>}
                        {newsCount > 0 && <span className="source-badge">{newsCount} {newsCount === 1 ? 'noticia' : 'noticias'}</span>}
                    </div>
                    {h.kind !== 'cash' && Number.isFinite(h.pct) ? <Delta value={h.pct} compact /> : <span aria-hidden="true" />}
                </div>
            </summary>
            <div style={{ padding: '0 var(--space-4) var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 'var(--space-3)' }}>
                    <div><dt className="label" style={{ color: 'var(--ink-subtle)' }}>Cantidad total</dt><dd className="data" style={{ margin: 0 }}>{qty(h.quantity)}</dd></div>
                    {h.price !== null && <div><dt className="label" style={{ color: 'var(--ink-subtle)' }}>Precio</dt><dd className="data" style={{ margin: 0 }}>{h.currency === 'USD' ? 'US$' : '$'} {formatNumber(h.price)}{['bond', 'note', 'corp'].includes(h.kind) ? ' c/100 VN' : ''}</dd></div>}
                    {h.pnlPct !== null && <div><dt className="label" style={{ color: 'var(--ink-subtle)' }}>Resultado vs. compra</dt><dd style={{ margin: 0 }}><Delta value={h.pnlPct} /></dd></div>}
                </dl>
                <div className="overflow-x-auto">
                    <table className="w-full text-left" style={{ borderCollapse: 'collapse', minWidth: '320px' }}>
                        <thead>
                            <tr style={{ color: 'var(--ink-subtle)' }}>
                                <th scope="col" className="label" style={{ padding: 'var(--space-1) 0' }}>Broker</th>
                                <th scope="col" className="label text-right">Cantidad</th>
                                <th scope="col" className="label text-right">Valor</th>
                                <th scope="col" className="label text-right"><span className="sr-only">Acciones</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {h.brokers.map((b) => (
                                <tr key={b.broker} style={{ borderTop: '1px solid var(--line)' }}>
                                    <td className="body-sm" style={{ padding: 'var(--space-2) 0' }}>{b.broker}</td>
                                    <td className="data text-right">{qty(b.quantity)}</td>
                                    <td className="data text-right">{ars(b.valueARS)}</td>
                                    <td className="text-right">
                                        {!readOnly && (
                                            <button type="button" className="body-sm" style={linkBtn} onClick={() => onRemove(b.broker, h.symbol)}>
                                                Quitar<span className="sr-only"> {h.symbol} de {b.broker}</span>
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {((company && !company.extended) || newsCount > 0) && (
                    <div className="flex flex-wrap" style={{ gap: 'var(--space-2) var(--space-6)' }}>
                        {newsCount > 0 && (
                            <button type="button" className="body-sm" style={linkBtn} onClick={() => onNews(h.symbol)}>
                                {newsCount === 1 ? `Ver la noticia de ${h.symbol}` : `Ver las ${newsCount} noticias de ${h.symbol}`}
                            </button>
                        )}
                        {company && !company.extended && (
                            <Link href={`/Empresas/${encodeURIComponent(company.symbol)}`} className="body-sm" style={linkBtn}>
                                Ver ficha de {company.name}
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </details>
    );
}

// Carga manual: queda abierta para sumar un activo atrás de otro. Si viene de una ficha, el ticker ya está escrito
// (y la cantidad, si la escribió en la calculadora de la ficha).
function AddForm({ onAdd, onClose, initialTicker = '', initialAmount = '', initialBroker = 'Manual' }) {
    const [ticker, setTicker] = useState(initialTicker);
    const [amount, setAmount] = useState(initialAmount);
    const [broker, setBroker] = useState(initialBroker);
    const [cost, setCost] = useState('');
    const [value, setValue] = useState('');
    const [needsValue, setNeedsValue] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [added, setAdded] = useState([]); // lo agregado con el formulario abierto
    const tickerRef = useRef(null);
    const amountRef = useRef(null);
    const listId = useId();
    const name = tickerName(ticker);

    // Al abrir, el foco va a la cantidad si el ticker ya vino escrito, o al ticker si no.
    useEffect(() => {
        (initialTicker ? amountRef : tickerRef).current?.focus({ preventScroll: true });
    }, [initialTicker]);

    async function submit(e) {
        e.preventDefault();
        setError('');
        const symbol = ticker.trim().toUpperCase().replace(/\.BA$/, '');
        const quantity = Number(String(amount).replace(',', '.'));
        if (!/^[A-Z0-9]{2,12}$/.test(symbol)) return setError('Escribí un ticker válido, por ejemplo GGAL, AAPL o AL30.');
        if (!Number.isFinite(quantity) || quantity <= 0) return setError('La cantidad tiene que ser mayor a cero.');
        const avgCost = cost === '' ? null : Number(String(cost).replace(',', '.'));
        if (avgCost !== null && (!Number.isFinite(avgCost) || avgCost < 0)) return setError('El precio de compra no es válido.');

        setBusy(true);
        let ok = false;
        if (symbol === 'ARS' || symbol === 'USD') {
            ok = await onAdd({ broker, symbol, kind: 'cash', currency: symbol, quantity, avgCost: null, fileValue: quantity });
        } else {
            let quote = null;
            try {
                const res = await fetch(`/api/prices?symbols=${symbol}`);
                quote = (await res.json()).quotes?.[symbol] ?? null;
            } catch { /* se informa abajo */ }
            if (quote) {
                ok = await onAdd({ broker, symbol, kind: quote.kind, currency: quote.currency, quantity, avgCost, fileValue: null });
            } else {
                const manual = value === '' ? null : Number(String(value).replace(',', '.'));
                if (!needsValue || manual === null || !Number.isFinite(manual) || manual <= 0) {
                    setNeedsValue(true);
                    setBusy(false);
                    return setError(`No encontramos ${symbol} en BYMA. Si es un fondo u otro activo, cargá cuánto vale en pesos y lo sumamos con ese monto.`);
                }
                ok = await onAdd({ broker, symbol, kind: 'other', currency: 'ARS', quantity, avgCost: null, fileValue: manual });
            }
        }
        setBusy(false);
        if (ok) {
            track('manual_add');
            setAdded((list) => [...list, { symbol, quantity }]);
            setTicker(''); setAmount(''); setCost(''); setValue(''); setNeedsValue(false);
            tickerRef.current?.focus({ preventScroll: true });
        } else setError('No pudimos guardar el activo. Probá de nuevo.');
    }

    const last = added[added.length - 1];

    return (
        <form onSubmit={submit} className="pulso-card-lg" aria-label="Agregar tus activos" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="h2" style={{ margin: 0 }}>Agregar tus activos</h2>
                    <p className="body-sm" style={{ color: 'var(--ink-muted)', margin: 'var(--space-1) 0 0 0' }}>
                        Ticker y cantidad, uno atrás de otro. Para pesos o dólares en efectivo, escribí ARS o USD.
                    </p>
                </div>
                <Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" style={{ gap: 'var(--space-3)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                        <span className="label" style={{ color: 'var(--ink-muted)' }}>Ticker</span>
                        <input ref={tickerRef} className="pulso-input" value={ticker} onChange={(e) => setTicker(e.target.value)} list={listId} placeholder="GGAL, AAPL, AL30…" autoCapitalize="characters" autoComplete="off" spellCheck={false} required />
                    </label>
                    <datalist id={listId}>
                        {TICKER_OPTIONS.map((o) => <option key={o.ticker} value={o.ticker}>{o.name}</option>)}
                    </datalist>
                    <span className="body-sm" aria-live="polite" style={{ color: 'var(--ink-muted)', minHeight: '1.5em' }}>{name ?? ''}</span>
                </div>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                    <span className="label" style={{ color: 'var(--ink-muted)' }}>Cantidad</span>
                    <input ref={amountRef} className="pulso-input" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" autoComplete="off" required />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                    <span className="label" style={{ color: 'var(--ink-muted)' }}>Broker</span>
                    <select className="pulso-input" style={{ fontFamily: 'var(--font-display)' }} value={broker} onChange={(e) => setBroker(e.target.value)}>
                        <option value="Manual">Manual</option>
                        {BROKERS.filter((b) => b.id !== 'Otro').map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
                    </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                    <span className="label" style={{ color: 'var(--ink-muted)' }}>Precio de compra (opcional)</span>
                    <input className="pulso-input" value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" autoComplete="off" />
                </label>
            </div>
            {needsValue && (
                <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', maxWidth: '320px' }}>
                    <span className="label" style={{ color: 'var(--ink-muted)' }}>Valor total en pesos</span>
                    <input className="pulso-input" value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" autoComplete="off" />
                </label>
            )}
            {error && <p role="alert" className="body-sm" style={{ margin: 0, padding: 'var(--space-3) var(--space-4)', background: 'var(--surface-200)', borderLeft: '2px solid var(--signal)', borderRadius: 'var(--radius-sm)', color: 'var(--ink)' }}>{error}</p>}
            {last && (
                <div role="status" className="body-sm" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', color: 'var(--ink-muted)' }}>
                    <span>Agregaste <strong style={{ color: 'var(--ink)' }}>{last.symbol}</strong>. Seguí con el próximo o tocá Listo.</span>
                    <ul className="flex flex-wrap gap-2" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                        {added.map((a, i) => (
                            <li key={`${a.symbol}-${i}`} className="source-badge"><span className="data">{a.symbol} · {qty(a.quantity)}</span></li>
                        ))}
                    </ul>
                </div>
            )}
            <div className="flex flex-wrap gap-3">
                <Button type="submit" loading={busy} loadingText="Buscando…">Agregar a mi cartera</Button>
                {last && <Button variant="secondary" onClick={onClose}>Listo</Button>}
            </div>
        </form>
    );
}

// Sin cartera: en la computadora se empieza por el broker (para importar el archivo); en el celular, donde casi ningún
// broker deja bajarlo, se empieza por la carga a mano. Solo se dibuja en el navegador (en el servidor la cartera no cargó).
function EmptyState({ onBroker, onAdd, onDemo }) {
    const [mobile] = useState(isTouchDevice);
    const picker = (title) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <p className="label" style={{ margin: 0, color: 'var(--ink-muted)' }}>{title}</p>
            <BrokerPicker onPick={onBroker} label={title} />
        </div>
    );
    return (
        <section className="pulso-card-lg" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <h2 className="h2" style={{ margin: 0 }}>Armá tu cartera en un minuto</h2>
                <p className="body" style={{ color: 'var(--ink-muted)', margin: 0, maxWidth: '60ch' }}>
                    Te mostramos cuánto vale en pesos y dólares, en qué está tu plata y qué mirar. Si usás varios brokers, se suman.
                </p>
            </div>
            {mobile ? (
                <>
                    <Button onClick={onAdd}>Agregar mis activos</Button>
                    {picker('¿Preferís importar el archivo de tu broker?')}
                    <Button variant="ghost" onClick={onDemo}>Ver una cartera de ejemplo</Button>
                </>
            ) : (
                <>
                    {picker('¿Dónde invertís?')}
                    <div className="flex flex-wrap gap-3">
                        <Button variant="secondary" onClick={onAdd}>Cargar a mano</Button>
                        <Button variant="ghost" onClick={onDemo}>Ver una cartera de ejemplo</Button>
                    </div>
                </>
            )}
        </section>
    );
}

// Broker con el que se guarda lo cargado a mano: el elegido antes, o "Manual" si no hay uno o es "Otro".
const addBrokerOf = (broker) => (broker && broker !== 'Otro' && BROKERS.some((b) => b.id === broker) ? broker : 'Manual');

// ─── Pantalla principal ───────────────────────────────────────────────────────

export default function CarteraReal({ intent = null }) {
    const store = usePositions();
    const [panel, setPanel] = useState(null); // 'import' | 'add' | null
    const [demo, setDemo] = useState(false);
    const [importBroker, setImportBroker] = useState(null); // broker ya elegido al abrir la importación
    const [addPreset, setAddPreset] = useState(null); // { ticker?, broker? } al abrir la carga manual

    const openImport = (broker = null) => { setImportBroker(broker); setPanel('import'); };
    const openAdd = (preset = null) => { setAddPreset(preset); setPanel('add'); };

    // Enlaces de la presentación y de las fichas (#importar, #importar=cocos, #agregar, #agregar=GGAL, #ejemplo,
    // ver CarteraApp): abren el panel o el ejemplo.
    const [handledIntent, setHandledIntent] = useState(null);
    if (intent && intent !== handledIntent) {
        setHandledIntent(intent);
        setDemo(intent.type === 'ejemplo');
        setImportBroker(intent.broker ?? null);
        setAddPreset(intent.ticker ? { ticker: intent.ticker, quantity: intent.quantity } : null);
        setPanel(intent.type === 'importar' ? 'import' : intent.type === 'agregar' ? 'add' : null);
    }

    // Con cartera cargada, la próxima visita abre directo en el tablero (sin la presentación de arriba).
    useEffect(() => {
        if (store.positions !== null) rememberPortfolio(store.positions.length > 0);
    }, [store.positions]);

    const positions = demo ? DEMO : store.positions;
    const loaded = positions !== null;
    const symbols = useMemo(() => [...new Set((positions ?? []).filter((p) => p.kind !== 'cash').map((p) => p.symbol))], [positions]);
    const market = useMarket(symbols, loaded && positions.length > 0);
    const summary = useMemo(() => summarize(positions ?? [], market.data?.quotes ?? {}, market.data?.mep ?? null), [positions, market.data]);

    const catalogHoldings = useMemo(
        () => summary.holdings
            .filter((h) => (h.kind === 'stock' || h.kind === 'cedear') && CATALOG_BY_SYMBOL.has(h.symbol))
            .map((h) => ({ ...h, catalogSymbol: CATALOG_BY_SYMBOL.get(h.symbol).symbol })),
        [summary]
    );
    const catalogSymbols = useMemo(() => [...new Set(catalogHoldings.map((h) => h.catalogSymbol))], [catalogHoldings]);
    const { map: fundamentals, loading: fundamentalsLoading } = useFundamentals(catalogSymbols);
    const earnings = useMemo(() => {
        const out = {};
        for (const h of catalogHoldings) {
            const d = fundamentals[h.catalogSymbol]?.nextEarningsDate;
            if (d) out[h.symbol] = new Date(d).getTime();
        }
        return out;
    }, [catalogHoldings, fundamentals]);
    const alerts = useMemo(() => buildAlerts(summary, earnings), [summary, earnings]);
    const coverage = summary.totalARS > 0 ? (catalogHoldings.reduce((s, h) => s + h.valueARS, 0) / summary.totalARS) * 100 : 0;
    // summary.holdings ya viene ordenado por valor: las primeras son las que más pesan. Cada empresa lleva su variación
    // del día, que el módulo de noticias muestra al lado de cada titular.
    const newsCompanies = useMemo(() => {
        const seen = new Set();
        return catalogHoldings
            .filter((h) => !seen.has(h.catalogSymbol) && seen.add(h.catalogSymbol))
            .map((h) => ({ symbol: h.symbol, catalogSymbol: h.catalogSymbol, pct: h.pct }));
    }, [catalogHoldings]);
    const newsSymbols = useMemo(() => newsCompanies.map((c) => c.catalogSymbol), [newsCompanies]);
    // Se piden cuando ya hay precios (o fallaron): antes, el orden por peso todavía no es el real.
    const news = usePortfolioNews(newsSymbols, { remember: !demo, enabled: Boolean(market.data) || market.failed });
    const [newsFilter, setNewsFilter] = useState('ALL');
    // Cuántas noticias tiene cada activo (por su ticker en la cartera), para la fila de «Tus activos».
    const newsCountBySymbol = useMemo(() => {
        const byCatalog = new Map();
        for (const n of news.items) for (const s of n.symbols) byCatalog.set(s, (byCatalog.get(s) ?? 0) + 1);
        return new Map(newsCompanies.map((c) => [c.symbol, byCatalog.get(c.catalogSymbol) ?? 0]));
    }, [news.items, newsCompanies]);
    // Desde una fila de «Tus activos»: filtra las noticias por esa empresa y sube hasta el módulo.
    const showNews = (symbol) => {
        const company = newsCompanies.find((c) => c.symbol === symbol);
        if (!company) return;
        setNewsFilter(company.catalogSymbol);
        requestAnimationFrame(() => document.getElementById('noticias')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    };

    // Medición del embudo: una vez por carga de página, cuando ya se sabe si hay sesión y si la cartera tiene activos
    // (se mira la cartera guardada, no la de ejemplo). Suma de dónde viene la visita (ver visitContext).
    const storeLoaded = store.positions !== null;
    const hasPositions = storeLoaded && store.positions.length > 0;
    useEffect(() => {
        if (!storeLoaded) return;
        trackOnce('cartera_view', { logged: Boolean(store.user), has_positions: hasPositions, ...visitContext() });
        if (new URLSearchParams(window.location.search).get('ref') === 'resumen') trackOnce('email_visit');
    }, [storeLoaded, hasPositions, store.user]);

    // Punto de "ahora" para el gráfico de evolución: solo si los precios de hoy ya cargaron bien.
    const live = !demo && market.data && !market.failed && summary.totalARS > 0 && summary.pricedShare >= 99
        ? { ars: summary.totalARS, usd: summary.totalUSD }
        : null;

    const empty = loaded && positions.length === 0;
    // El tablero espera a los primeros precios: así entra con los números finales y no salta después.
    // Con un panel abierto (por ejemplo, al cargar el primer activo) el panel queda montado y solo espera el tablero.
    const waitingPrices = !empty && !market.data && !market.failed;
    if (!loaded || (waitingPrices && !panel)) return <main style={{ minHeight: '60vh' }} aria-busy="true" />;

    const brokers = brokersOf(positions);
    const stopDemo = () => setDemo(false);

    return (
        <main style={{ paddingBottom: 'var(--space-16)' }}>
            <section style={{ padding: 'var(--space-6) 0' }}>
                <div className="pulso-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
                    {!demo && store.enabled && (
                        <CarteraAccountBar user={store.user} syncState={store.sync} imported={store.imported} onRetry={store.retry} />
                    )}

                    {demo && (
                        <div role="status" className="body-sm flex flex-wrap items-center gap-3" style={{ margin: 0, padding: 'var(--space-3) var(--space-4)', background: 'var(--surface-200)', borderLeft: '2px solid var(--signal)', borderRadius: 'var(--radius-sm)' }}>
                            <span>Estás viendo una cartera de ejemplo, no son tus datos.</span>
                            <Button size="sm" onClick={() => { stopDemo(); openImport(); }}>Armar la mía</Button>
                            <button type="button" style={linkBtn} onClick={stopDemo}>Salir del ejemplo</button>
                        </div>
                    )}

                    {market.failed && !empty && (
                        <p role="status" className="body-sm" style={{ margin: 0, padding: 'var(--space-3) var(--space-4)', background: 'var(--surface-200)', borderLeft: '2px solid var(--signal)', borderRadius: 'var(--radius-sm)' }}>
                            No pudimos traer los precios de BYMA ahora. Mostramos los montos de tus archivos.{' '}
                            <button type="button" style={linkBtn} onClick={market.retry}>Reintentar</button>
                        </p>
                    )}

                    {!empty && !demo && !waitingPrices && (
                        <div {...enter(0)}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="body-sm" style={{ margin: 0, color: 'var(--ink-muted)' }}>
                                {brokers.length} {brokers.length === 1 ? 'broker' : 'brokers'}: {brokers.join(', ')}
                                {store.user && store.sync !== 'error' && (
                                    <span style={{ color: 'var(--ink-subtle)' }}>
                                        {' · '}{store.sync === 'saving' ? 'Guardando…' : 'Guardada en tu cuenta'}
                                    </span>
                                )}
                            </p>
                            <div className="flex flex-wrap gap-3">
                                <Button size="sm" onClick={() => openImport()}>Importar desde mi broker</Button>
                                <Button size="sm" variant="secondary" onClick={() => openAdd()}>Agregar activos</Button>
                            </div>
                        </div>
                        </div>
                    )}

                    {panel === 'import' && (
                        <ImportPanel
                            key={importBroker ?? 'elegir'}
                            initialBroker={importBroker}
                            existing={positions}
                            onImport={store.importBroker}
                            onClose={() => setPanel(null)}
                            onManual={(broker) => openAdd({ broker })}
                        />
                    )}
                    {panel === 'add' && (
                        <AddForm
                            key={`${addPreset?.ticker ?? 'manual'}-${addPreset?.quantity ?? ''}`}
                            initialTicker={addPreset?.ticker ?? ''}
                            initialAmount={addPreset?.quantity ? String(addPreset.quantity) : ''}
                            initialBroker={addBrokerOf(addPreset?.broker)}
                            onAdd={store.add}
                            onClose={() => setPanel(null)}
                        />
                    )}

                    {empty && !panel && <EmptyState onBroker={openImport} onAdd={() => openAdd()} onDemo={() => { track('demo_view'); setDemo(true); }} />}

                    {!empty && !waitingPrices && (
                        <>
                            <div {...enter(1)}><Totals summary={summary} updatedAt={market.data?.updatedAt} demo={demo} /></div>

                            {/* Las noticias van justo debajo del total: es lo que más cambia de un día a otro. */}
                            {newsCompanies.length > 0 && (
                                <div {...enter(2)}><PortfolioNews companies={newsCompanies} news={news} filter={newsFilter} onFilter={setNewsFilter} /></div>
                            )}

                            <div {...enter(3)}><Evolution user={store.user} enabled={store.enabled} live={live} demo={demo} /></div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 pulso-enter" style={{ gap: 'var(--space-4)', alignItems: 'start', '--enter-i': 4 }}>
                                <Distribution summary={summary} />
                                <Alerts alerts={alerts} />
                            </div>

                            <section aria-label="Tus activos" {...enter(5)}>
                                <div className="section-head"><h2 className="h2" style={{ margin: 0 }}>Tus activos</h2><span className="body-sm" style={{ color: 'var(--ink-subtle)' }}>{summary.holdings.length}</span></div>
                                <div style={{ background: 'var(--surface-100)', border: '1px solid var(--line)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                                    {summary.holdings.map((h) => (
                                        <HoldingRow key={h.symbol} h={h} readOnly={demo} onRemove={store.remove} newsCount={newsCountBySymbol.get(h.symbol) ?? 0} onNews={showNews} />
                                    ))}
                                </div>
                            </section>

                            {catalogHoldings.length > 0 && (
                                <div {...enter(6)}><CompanyAnalysis
                                    holdings={catalogHoldings}
                                    fundamentals={fundamentals}
                                    loading={fundamentalsLoading}
                                    coverage={coverage}
                                    mep={summary.mep}
                                /></div>
                            )}

                            {!demo && (
                                <details>
                                    <summary className="body-sm" style={{ cursor: 'pointer', color: 'var(--ink-muted)', minHeight: '44px', display: 'flex', alignItems: 'center' }}>Administrar mis datos</summary>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', paddingTop: 'var(--space-2)' }}>
                                        {brokers.map((b) => (
                                            <p key={b} className="body-sm" style={{ margin: 0, color: 'var(--ink-muted)' }}>
                                                {b}: {positions.filter((p) => p.broker === b).length} posiciones.{' '}
                                                <button type="button" style={linkBtn} onClick={() => { if (window.confirm(`¿Quitar todas las posiciones de ${b}?`)) store.importBroker(b, []); }}>Quitar este broker</button>
                                            </p>
                                        ))}
                                        <div>
                                            <Button variant="secondary" size="sm" onClick={() => { if (window.confirm('¿Vaciar toda tu cartera? No se puede deshacer.')) store.clear(); }}>Vaciar toda la cartera</Button>
                                        </div>
                                    </div>
                                </details>
                            )}
                        </>
                    )}

                    <p className="body-sm" style={{ margin: 0, color: 'var(--ink-subtle)' }}>
                        Información con fines informativos. No es una recomendación de inversión.
                    </p>
                </div>
            </section>
        </main>
    );
}
