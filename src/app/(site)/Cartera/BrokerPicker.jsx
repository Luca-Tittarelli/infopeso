'use client';

import { BROKERS } from '@/lib/portfolio/importCsv';

// "¿Dónde invertís?": un botón por broker. Lo usan el estado vacío de la cartera y el panel de importación.
export default function BrokerPicker({ onPick, label = 'Elegí tu broker' }) {
    return (
        <div role="group" aria-label={label} className="flex flex-wrap gap-2">
            {BROKERS.map((b) => (
                <button
                    key={b.id}
                    type="button"
                    className="pulso-btn pulso-btn-secondary"
                    style={{ minHeight: '44px' }}
                    onClick={() => onPick(b.id)}
                >
                    {b.label}
                </button>
            ))}
        </div>
    );
}
