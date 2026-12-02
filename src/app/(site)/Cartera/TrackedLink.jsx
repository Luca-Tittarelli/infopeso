'use client';

import Link from 'next/link';
import { track } from '@/lib/track';

// Enlace que registra un evento del embudo al tocarlo. Sirve para medir enlaces dentro de componentes de servidor.
export default function TrackedLink({ event, eventProps, children, ...props }) {
    return (
        <Link {...props} onClick={() => track(event, eventProps)}>
            {children}
        </Link>
    );
}
