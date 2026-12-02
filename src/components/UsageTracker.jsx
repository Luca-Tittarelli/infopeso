'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { applyInternalFlag, notePath, rememberChannel } from '@/lib/track';

// Contexto para la medición del embudo (ver src/lib/track.js): canal de llegada, rutas recorridas y la marca ?interno=1.
// No envía nada por sí mismo.
export default function UsageTracker() {
    const pathname = usePathname();

    useEffect(() => {
        applyInternalFlag();
        rememberChannel();
    }, []);

    useEffect(() => {
        notePath(pathname);
    }, [pathname]);

    return null;
}
