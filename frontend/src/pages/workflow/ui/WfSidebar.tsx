import { Plus, Layers, Ticket } from 'lucide-react';
import { type WorkflowData } from '../model/types';
import { WorkflowListItem } from './WorkflowListItem';

export function WfSidebar({ workflows, activeId, onSelect, onCreate }: {
    workflows: WorkflowData[]; activeId: string; onSelect: (id: string) => void; onCreate: () => void;
}) {
    const tasks = workflows.filter((w) => w.entityKind === 'task');
    const tickets = workflows.filter((w) => w.entityKind === 'ticket');
    const group = (label: string, icon: React.ReactNode, items: WorkflowData[]) => (
        <div>
            <div className="flex items-center gap-2 px-1 mb-2">
                {icon}
                <span className="text-[11px] uppercase tracking-widest text-[var(--text-primary)]/25 font-semibold">{label}</span>
            </div>
            <div className="space-y-0.5">{items.map((wf) => <WorkflowListItem key={wf.id} wf={wf} isActive={activeId === wf.id} onClick={() => onSelect(wf.id)} />)}</div>
        </div>
    );
    return (
        <div className="w-[260px] shrink-0 h-full bg-[var(--bg-card)] border-r border-[var(--border-color)] flex flex-col">
            <div className="px-4 py-3.5 border-b border-[var(--border-color)] shrink-0">
                <div className="flex items-center justify-between">
                    <h2 className="text-[16px] font-bold text-[var(--text-primary)]">Процессы</h2>
                    <button onClick={onCreate} className="p-1.5 rounded-lg hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 hover:text-[var(--accent)]"><Plus className="w-4.5 h-4.5" /></button>
                </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-4 scrollbar-thin scrollbar-thumb-[var(--hover-3)]">
                {group('Задачи', <Layers className="w-4 h-4 text-[var(--text-primary)]/25" />, tasks)}
                {group('Заявки', <Ticket className="w-4 h-4 text-[var(--text-primary)]/25" />, tickets)}
            </div>
        </div>
    );
}
