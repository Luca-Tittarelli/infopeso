'use client';

import { useState } from 'react';
import Link from 'next/link';
import { formatNumber } from '@/utils/formatters';

const whole = (n) => formatNumber(n, { minimumFractionDigits: 0, maximumFractionDigits: 0 });

// Quien busca la cotización muchas veces ya tiene la acción. Con la cantidad ve cuánto vale su tenencia hoy, y el botón
// la deja escrita en la carga manual de la Cartera (ticker y cantidad): le queda un clic para guardarla.
// La cantidad se lee igual que en la Cartera (AddForm): la coma es el separador decimal.
export default function HoldingCalculator({ ticker, cedear, priceArs, priceUsd }) {
    const [raw, setRaw] = useState('');
    const quantity = Number(raw.trim().replace(',', '.'));
    const valid = raw.trim() !== '' && Number.isFinite(quantity) && quantity > 0;
    const unit = cedear ? 'CEDEARs' : 'acciones';
    const href = valid
        ? `/Cartera#agregar=${encodeURIComponent(ticker)}&cantidad=${quantity}`
        : `/Cartera#agregar=${encodeURIComponent(ticker)}`;

    return (
        <section className="pulso-card flex flex-col sm:flex-row sm:items-end justify-between gap-5" aria-label={`Cuánto valen tus ${unit} de ${ticker}`}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', flex: 1, minWidth: 0 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', maxWidth: '420px' }}>
                    <span className="h2" style={{ color: 'var(--ink)', margin: 0 }}>
                        ¿{cedear ? 'Cuántos' : 'Cuántas'} {unit} de {ticker} tenés?
                    </span>
                    <input
                        className="pulso-input"
                        value={raw}
                        onChange={(e) => setRaw(e.target.value)}
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="Por ejemplo, 10"
                    />
                </label>
                <p className="body" aria-live="polite" style={{ color: 'var(--ink-muted)', margin: 0, minHeight: '1.6em' }}>
                    {valid ? (
                        <>
                            Valen hoy{' '}
                            <strong className="data" style={{ color: 'var(--ink)' }}>$ {whole(quantity * priceArs)}</strong>
                            {priceUsd ? (
                                <>
                                    {' '}· <strong className="data" style={{ color: 'var(--ink)' }}>US$ {whole(quantity * priceUsd)}</strong> al dólar cable
                                </>
                            ) : null}
                        </>
                    ) : (
                        'Escribí la cantidad y te mostramos cuánto vale tu tenencia hoy.'
                    )}
                </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', maxWidth: '34ch' }}>
                <Link href={href} className="pulso-btn pulso-btn--primary">
                    {valid ? `Guardar mis ${ticker} en la cartera` : `Agregar ${ticker} a mi cartera`}
                </Link>
                <span className="body-sm" style={{ color: 'var(--ink-subtle)' }}>
                    Sumá el resto de tus activos y mirá el total en pesos y dólares. Gratis, sin conectar tu broker.
                </span>
            </div>
        </section>
    );
}
