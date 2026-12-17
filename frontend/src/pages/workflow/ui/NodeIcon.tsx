import { Circle } from 'lucide-react';
import { ICON_MAP } from '../model/config';

/* ═══════════════════════════════════════════════════════════════════
   ATOMS
   ═══════════════════════════════════════════════════════════════════ */
export function NodeIcon({ iconKey, className }: { iconKey: string; className?: string }) {
    const Ic = ICON_MAP[iconKey] ?? Circle;
    return <Ic className={className} />;
}
