import { Layers, Ticket } from 'lucide-react';
import { type WorkflowData } from '../model/types';

/* ═══════════════════════════════════════════════════════════════════
   SIDEBAR
   ═══════════════════════════════════════════════════════════════════ */
export function WorkflowListItem({ wf, isActive, onClick }: { wf: WorkflowData; isActive: boolean; onClick: () => void }) {
    const Ic = wf.entityKind === 'task' ? Layers : Ticket;
    return (
        <button onClick={onClick} className={['w-full text-left px-3 py-3 rounded-xl transition-all border',
            isActive ? 'bg-[var(--accent)]/10 border-[var(--accent)]/20' : 'hover:bg-[var(--hover-2)] border-transparent',
        ].join(' ')}>
            <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isActive ? 'bg-[var(--accent)]/15' : 'bg-[var(--hover-2)]'}`}>
                    <Ic className={`w-4.5 h-4.5 ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]/30'}`} />
                </div>
                <div className="flex-1 min-w-0">
                    <p className={`text-[14px] leading-5 font-medium truncate ${isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-primary)]/65'}`}>{wf.name}</p>
                    <p className="text-[12px] leading-4 text-[var(--text-primary)]/30 mt-0.5">{wf.nodes.length} статусов</p>
                </div>
            </div>
        </button>
    );
}
