import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ZoomOut, ZoomIn, Maximize2 } from 'lucide-react';
import { type WorkflowData, type WfStatusNode } from '../model/types';
import { NODE_W, NODE_H, DRAG_THRESHOLD, CANVAS_SIZE } from '../model/config';
import { clamp, makeBezier } from '../lib/helpers';
import { WfEdgePath } from './WfEdgePath';
import { WfNodeCard } from './WfNodeCard';

/* ═══════════════════════════════════════════════════════════════════
   CANVAS
   ═══════════════════════════════════════════════════════════════════ */
export function WorkflowCanvas({
    workflow, selectedNodeId, selectedTransitionId, connectingFrom, tempConnectPos,
    onSelectNode, onSelectTransition, onNodeMove, onConnectStart, onConnectEnd, onConnectComplete, onDeselectAll,
}: {
    workflow: WorkflowData;
    selectedNodeId: string | null; selectedTransitionId: string | null;
    connectingFrom: string | null; tempConnectPos: { x: number; y: number } | null;
    onSelectNode: (id: string | null) => void; onSelectTransition: (id: string | null) => void;
    onNodeMove: (id: string, x: number, y: number) => void;
    onConnectStart: (id: string) => void; onConnectEnd: () => void;
    onConnectComplete: (from: string, to: string) => void;
    onDeselectAll: () => void;
}) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);

    const panRef = useRef(pan); panRef.current = pan;
    const zoomRef = useRef(zoom); zoomRef.current = zoom;

    // Interaction modes
    const modeRef = useRef<
        | null
        | { type: 'pan'; sx: number; sy: number; px: number; py: number }
        | { type: 'drag'; id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean }
        | { type: 'connect'; fromId: string }
    >(null);

    const nodeMap = useMemo(() => { const m = new Map<string, WfStatusNode>(); workflow.nodes.forEach((n) => m.set(n.id, n)); return m; }, [workflow.nodes]);

    // Screen coords → canvas coords
    const screenToCanvas = useCallback((sx: number, sy: number) => {
        const r = containerRef.current?.getBoundingClientRect();
        if (!r) return { x: 0, y: 0 };
        return { x: (sx - r.left - panRef.current.x) / zoomRef.current, y: (sy - r.top - panRef.current.y) / zoomRef.current };
    }, []);

    // Find which node is under the cursor (canvas coords)
    const findNodeAt = useCallback((cx: number, cy: number, excludeId?: string): string | null => {
        for (let i = workflow.nodes.length - 1; i >= 0; i--) {
            const n = workflow.nodes[i];
            if (n.id === excludeId) continue;
            if (cx >= n.x && cx <= n.x + NODE_W && cy >= n.y && cy <= n.y + NODE_H) return n.id;
        }
        return null;
    }, [workflow.nodes]);

    // Node body mousedown — start drag
    const handleNodeMouseDown = useCallback((e: React.MouseEvent, node: WfStatusNode) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        e.preventDefault();
        modeRef.current = { type: 'drag', id: node.id, sx: e.clientX, sy: e.clientY, ox: node.x, oy: node.y, moved: false };
    }, []);

    // Connect handle mousedown — start connection
    const handleConnectHandleDown = useCallback((e: React.MouseEvent, nodeId: string) => {
        e.stopPropagation();
        e.preventDefault();
        modeRef.current = { type: 'connect', fromId: nodeId };
        onConnectStart(nodeId);
    }, [onConnectStart]);

    // Canvas mousedown — pan
    const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
        if (e.button !== 0) return;
        modeRef.current = { type: 'pan', sx: e.clientX, sy: e.clientY, px: panRef.current.x, py: panRef.current.y };
        onDeselectAll();
    }, [onDeselectAll]);

    // Global mouse events
    useEffect(() => {
        const move = (e: MouseEvent) => {
            const m = modeRef.current;
            if (!m) return;

            if (m.type === 'pan') {
                setPan({ x: m.px + e.clientX - m.sx, y: m.py + e.clientY - m.sy });
            }

            if (m.type === 'drag') {
                const dx = e.clientX - m.sx;
                const dy = e.clientY - m.sy;
                if (!m.moved && Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return;
                m.moved = true;
                const z = zoomRef.current;
                onNodeMove(m.id, Math.max(0, m.ox + dx / z), Math.max(0, m.oy + dy / z));
            }

            if (m.type === 'connect') {
                // Find node under cursor for hover highlight
                const canvas = screenToCanvas(e.clientX, e.clientY);
                const target = findNodeAt(canvas.x, canvas.y, m.fromId);
                setHoverNodeId(target);
            }
        };

        const up = (e: MouseEvent) => {
            const m = modeRef.current;
            if (!m) return;

            if (m.type === 'drag') {
                if (!m.moved) {
                    // It was a click, not a drag — select the node
                    onSelectNode(m.id);
                    onSelectTransition(null);
                }
                // If it was a drag, do NOT open panel
            }

            if (m.type === 'connect') {
                const canvas = screenToCanvas(e.clientX, e.clientY);
                const targetId = findNodeAt(canvas.x, canvas.y, m.fromId);
                if (targetId) {
                    onConnectComplete(m.fromId, targetId);
                }
                onConnectEnd();
                setHoverNodeId(null);
            }

            modeRef.current = null;
        };

        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
        return () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
    }, [onNodeMove, onSelectNode, onSelectTransition, onConnectComplete, onConnectEnd, screenToCanvas, findNodeAt]);

    const handleWheel = useCallback((e: React.WheelEvent) => {
        e.preventDefault();
        const c = containerRef.current; if (!c) return;
        const rect = c.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        const old = zoomRef.current;
        const factor = e.deltaY > 0 ? 0.96 : 1.04;
        const nz = clamp(old * factor, 0.2, 3);
        const r = nz / old;
        setPan({ x: mx - (mx - panRef.current.x) * r, y: my - (my - panRef.current.y) * r });
        setZoom(nz);
    }, []);

    const connectFromNode = connectingFrom ? nodeMap.get(connectingFrom) : null;
    const connectFromPt = connectFromNode ? { x: connectFromNode.x + NODE_W, y: connectFromNode.y + NODE_H / 2 } : null;
    const tempCanvas = useMemo(() => {
        if (!tempConnectPos || !containerRef.current) return null;
        const r = containerRef.current.getBoundingClientRect();
        return { x: (tempConnectPos.x - r.left - pan.x) / zoom, y: (tempConnectPos.y - r.top - pan.y) / zoom };
    }, [tempConnectPos, pan, zoom]);

    return (
        <div ref={containerRef} className="flex-1 relative overflow-hidden bg-[var(--bg-main)]"
            onMouseDown={handleCanvasMouseDown} onWheel={handleWheel}
            style={{ cursor: modeRef.current?.type === 'connect' ? 'crosshair' : modeRef.current ? 'grabbing' : 'default' }}>

            <div className="absolute inset-0 pointer-events-none" style={{
                backgroundImage: 'radial-gradient(circle, var(--border-color) 1px, transparent 1px)',
                backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
                backgroundPosition: `${pan.x}px ${pan.y}px`,
            }} />

            <div className="absolute origin-top-left" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, width: CANVAS_SIZE, height: CANVAS_SIZE }}>
                <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ overflow: 'visible' }}>
                    <defs>
                        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="var(--border-color)" /></marker>
                        <marker id="arrowSel" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" /></marker>
                    </defs>
                    {workflow.transitions.map((t) => {
                        const f = nodeMap.get(t.fromId), to = nodeMap.get(t.toId); if (!f || !to) return null; return (
                            <WfEdgePath key={t.id} transition={t} fromNode={f} toNode={to} isSelected={selectedTransitionId === t.id}
                                onClick={() => { onSelectTransition(t.id); onSelectNode(null); }} />
                        );
                    })}
                    {connectFromPt && tempCanvas && <path d={makeBezier(connectFromPt, tempCanvas)} fill="none" stroke="var(--accent)" strokeWidth={2} strokeDasharray="6 4" opacity={0.6} />}
                </svg>

                <AnimatePresence>
                    {workflow.nodes.map((n) => (
                        <WfNodeCard key={n.id} node={n}
                            isSelected={selectedNodeId === n.id}
                            isConnecting={connectingFrom === n.id}
                            isConnectTarget={connectingFrom !== null && connectingFrom !== n.id}
                            hoverTarget={hoverNodeId === n.id && connectingFrom !== null}
                            onMouseDown={(e) => handleNodeMouseDown(e, n)}
                            onClick={() => { }} // handled in mouseup via moved check
                            onConnectHandleDown={(e) => handleConnectHandleDown(e, n.id)} />
                    ))}
                </AnimatePresence>
            </div>

            <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-1.5 shadow-[var(--shadow-md)]">
                <button onClick={() => setZoom((z) => clamp(z * 0.85, 0.2, 3))} className="p-2 rounded-lg hover:bg-[var(--hover-2)] text-[var(--text-primary)]/45 hover:text-[var(--text-primary)]"><ZoomOut className="w-4.5 h-4.5" /></button>
                <span className="px-2 text-[12px] font-medium text-[var(--text-primary)]/45 tabular-nums min-w-[40px] text-center select-none">{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom((z) => clamp(z * 1.15, 0.2, 3))} className="p-2 rounded-lg hover:bg-[var(--hover-2)] text-[var(--text-primary)]/45 hover:text-[var(--text-primary)]"><ZoomIn className="w-4.5 h-4.5" /></button>
                <div className="w-px h-5 bg-[var(--border-color)]" />
                <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="p-2 rounded-lg hover:bg-[var(--hover-2)] text-[var(--text-primary)]/45 hover:text-[var(--text-primary)]" title="Сбросить"><Maximize2 className="w-4.5 h-4.5" /></button>
            </div>


        </div>
    );
}
