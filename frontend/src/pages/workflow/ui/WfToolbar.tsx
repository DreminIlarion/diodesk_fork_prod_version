import { Plus, Save, Layers, Ticket, Maximize2, Loader2, Minimize2 } from 'lucide-react';
import { type WorkflowData } from '../model/types';

/* ═══════════════════════════════════════════════════════════════════
   TOOLBAR
   ═══════════════════════════════════════════════════════════════════ */
export function WfToolbar({ workflow, saving, isFullscreen, onAddNode, onSave, onToggleFullscreen }: {
    workflow: WorkflowData; saving: boolean; isFullscreen: boolean;
    onAddNode: () => void; onSave: () => void; onToggleFullscreen: () => void;
}) {
    const Ic = workflow.entityKind === 'task' ? Layers : Ticket;
    return (
        <div className="h-[52px] shrink-0 bg-[var(--bg-card)] border-b border-[var(--border-color)] flex items-center justify-between px-5">
            <div className="flex items-center gap-2.5">
                <Ic className="w-4.5 h-4.5 text-[var(--text-primary)]/25" />
                <h2 className="text-[16px] font-bold text-[var(--text-primary)]">{workflow.name}</h2>
                {workflow.description && <span className="text-[14px] text-[var(--text-primary)]/25 hidden xl:block ml-1">— {workflow.description}</span>}
            </div>
            <div className="flex items-center gap-2">
                <button onClick={onToggleFullscreen}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--hover-2)] border border-[var(--border-color)] text-[var(--text-primary)]/55 text-[14px] font-medium hover:bg-[var(--hover-3)] hover:text-[var(--text-primary)] transition-colors"
                    title={isFullscreen ? 'Свернуть' : 'Во весь экран'}>
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    {isFullscreen ? 'Свернуть' : 'Весь экран'}
                </button>
                <button onClick={onAddNode}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--hover-2)] border border-[var(--border-color)] text-[var(--text-primary)]/55 text-[14px] font-medium hover:bg-[var(--hover-3)] hover:text-[var(--text-primary)] transition-colors">
                    <Plus className="w-4 h-4" /> Статус
                </button>
                <button onClick={onSave} disabled={saving}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-light)] text-white text-[14px] font-medium disabled:opacity-40 transition-colors shadow-[var(--shadow-md)]">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Сохранить
                </button>
            </div>
        </div>
    );
}
