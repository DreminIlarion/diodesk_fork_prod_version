import { AlertTriangle } from 'lucide-react';

/* ═══════════════════════════════════════════════════════════════════
   DELETE CONFIRM
   ═══════════════════════════════════════════════════════════════════ */
export function DeleteConfirm({ label, description, onCancel, onConfirm }: {
    label: string; description: string; onCancel: () => void; onConfirm: () => void;
}) {
    return (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 space-y-2.5">
            <div className="flex items-center gap-2 text-red-400"><AlertTriangle className="w-4.5 h-4.5" /><p className="text-[14px] leading-5 font-medium">{label}</p></div>
            <p className="text-[12px] leading-4 text-[var(--text-primary)]/40">{description}</p>
            <div className="flex gap-2">
                <button onClick={onCancel} className="flex-1 px-3.5 py-2 rounded-lg bg-[var(--hover-2)] text-[var(--text-primary)]/60 text-[14px]">Отмена</button>
                <button onClick={onConfirm} className="flex-1 px-3.5 py-2 rounded-lg bg-red-500/20 text-red-400 text-[14px] font-medium hover:bg-red-500/30">Удалить</button>
            </div>
        </div>
    );
}
