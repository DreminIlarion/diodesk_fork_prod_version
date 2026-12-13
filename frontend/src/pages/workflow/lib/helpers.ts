import { type WfStatusNode } from '../model/types';
import { NODE_W, NODE_H } from '../model/config';

/* ═══════════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════════ */
export const uid = () => Math.random().toString(36).slice(2, 10);

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function getNodeCenter(n: WfStatusNode) {
    return { cx: n.x + NODE_W / 2, cy: n.y + NODE_H / 2 };
}

export function getEdgePath(from: WfStatusNode, to: WfStatusNode) {
    const fc = getNodeCenter(from);
    const tc = getNodeCenter(to);
    const dx = tc.cx - fc.cx;
    const dy = tc.cy - fc.cy;

    let sx: number, sy: number, ex: number, ey: number;
    if (Math.abs(dx) >= Math.abs(dy)) {
        if (dx > 0) { sx = from.x + NODE_W; sy = fc.cy; ex = to.x; ey = tc.cy; }
        else { sx = from.x; sy = fc.cy; ex = to.x + NODE_W; ey = tc.cy; }
    } else {
        if (dy > 0) { sx = fc.cx; sy = from.y + NODE_H; ex = tc.cx; ey = to.y; }
        else { sx = fc.cx; sy = from.y; ex = tc.cx; ey = to.y + NODE_H; }
    }

    const midX = (sx + ex) / 2;
    const midY = (sy + ey) / 2;

    let c1x: number, c1y: number, c2x: number, c2y: number;
    if (Math.abs(dx) >= Math.abs(dy)) {
        c1x = sx + (ex - sx) * 0.4; c1y = sy;
        c2x = sx + (ex - sx) * 0.6; c2y = ey;
    } else {
        c1x = sx; c1y = sy + (ey - sy) * 0.4;
        c2x = ex; c2y = sy + (ey - sy) * 0.6;
    }

    return { path: `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${ex} ${ey}`, midX, midY };
}

export function makeBezier(from: { x: number; y: number }, to: { x: number; y: number }) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    let c1x: number, c1y: number, c2x: number, c2y: number;
    if (Math.abs(dx) >= Math.abs(dy)) {
        c1x = from.x + dx * 0.4; c1y = from.y;
        c2x = from.x + dx * 0.6; c2y = to.y;
    } else {
        c1x = from.x; c1y = from.y + dy * 0.4;
        c2x = to.x; c2y = from.y + dy * 0.6;
    }
    return `M ${from.x} ${from.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${to.x} ${to.y}`;
}
