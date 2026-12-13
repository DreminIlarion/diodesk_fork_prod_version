import { type WfTransition, type WfStatusNode } from '../model/types';
import { getEdgePath } from '../lib/helpers';

/* ═══════════════════════════════════════════════════════════════════
   EDGE
   ═══════════════════════════════════════════════════════════════════ */
export function WfEdgePath({ transition, fromNode, toNode, isSelected, onClick }: {
    transition: WfTransition; fromNode: WfStatusNode; toNode: WfStatusNode;
    isSelected: boolean; onClick: () => void;
}) {
    const { path, midX, midY } = getEdgePath(fromNode, toNode);
    return (
        <g>
            <path d={path} fill="none" stroke="transparent" strokeWidth={20}
                className="cursor-pointer" style={{ pointerEvents: 'stroke' }}
                onClick={(e) => { e.stopPropagation(); onClick(); }} />
            <path d={path} fill="none"
                stroke={isSelected ? 'var(--accent)' : 'var(--border-color)'}
                strokeWidth={isSelected ? 2.5 : 1.5}
                className="transition-colors duration-150"
                markerEnd={isSelected ? 'url(#arrowSel)' : 'url(#arrow)'} />
            {isSelected && (
                <path d={path} fill="none" stroke="var(--accent)"
                    strokeWidth={2} strokeDasharray="6 4" opacity={0.4} className="animate-flow" />
            )}
            {transition.label && (
                <g className="cursor-pointer" style={{ pointerEvents: 'bounding-box' }}
                    onClick={(e) => { e.stopPropagation(); onClick(); }}>
                    <rect x={midX - 54} y={midY - 13} width={108} height={26} rx={8}
                        fill={isSelected ? 'var(--accent)' : 'var(--bg-card)'}
                        stroke={isSelected ? 'var(--accent)' : 'var(--border-color)'} strokeWidth={1} />
                    <text x={midX} y={midY + 4.5} textAnchor="middle" className="text-[12px] font-medium select-none"
                        fill={isSelected ? 'white' : 'var(--text-primary)'} opacity={isSelected ? 1 : 0.6}>
                        {transition.label}
                    </text>
                </g>
            )}
            {transition.actions.length > 0 && (
                <g>
                    <circle cx={midX + 60} cy={midY} r={9}
                        fill={isSelected ? 'var(--accent)' : 'var(--hover-3)'}
                        stroke={isSelected ? 'var(--accent)' : 'var(--border-color)'} strokeWidth={1} />
                    <text x={midX + 60} y={midY + 4} textAnchor="middle"
                        className="text-[10px] font-bold select-none" fill="white">{transition.actions.length}</text>
                </g>
            )}
        </g>
    );
}
