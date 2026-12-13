import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { type WorkflowData, type ToastData, type WfStatusNode, type WfTransition } from '../model/types';
import { MOCK_WORKFLOWS } from '../model/config';
import { uid } from '../lib/helpers';
import { WfSidebar } from './WfSidebar';
import { WfToolbar } from './WfToolbar';
import { WorkflowCanvas } from './WorkflowCanvas';
import { NodeDetailPanel } from './NodeDetailPanel';
import { TransitionDetailPanel } from './TransitionDetailPanel';
import { CreateWorkflowModal } from './CreateWorkflowModal';
import { ToastNotification } from './ToastNotification';

/* ═══════════════════════════════════════════════════════════════════
   INNER CONTENT
   ═══════════════════════════════════════════════════════════════════ */
export function WorkflowInner({ isFullscreen, onToggleFullscreen }: {
    isFullscreen: boolean; onToggleFullscreen: () => void;
}) {
    const [workflows, setWorkflows] = useState<WorkflowData[]>(MOCK_WORKFLOWS);
    const [activeWfId, setActiveWfId] = useState(MOCK_WORKFLOWS[0].id);
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
    const [selectedTransId, setSelectedTransId] = useState<string | null>(null);
    const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
    const [tempConnectPos, setTempConnectPos] = useState<{ x: number; y: number } | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState<ToastData | null>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const activeWf = useMemo(() => workflows.find((w) => w.id === activeWfId) ?? workflows[0], [workflows, activeWfId]);

    const showToast = useCallback((title: string, description?: string) => {
        if (toastTimer.current) clearTimeout(toastTimer.current);
        setToast({ title, description });
        toastTimer.current = setTimeout(() => setToast(null), 2500);
    }, []);

    const updateActiveWf = useCallback((fn: (wf: WorkflowData) => WorkflowData) => {
        setWorkflows((prev) => prev.map((w) => w.id === activeWfId ? fn(w) : w));
    }, [activeWfId]);

    const handleDeselectAll = useCallback(() => { setSelectedNodeId(null); setSelectedTransId(null); }, []);

    const handleNodeMove = useCallback((id: string, x: number, y: number) => {
        updateActiveWf((wf) => ({ ...wf, nodes: wf.nodes.map((n) => n.id === id ? { ...n, x, y } : n) }));
    }, [updateActiveWf]);

    const handleAddNode = useCallback(() => {
        const n: WfStatusNode = { id: uid(), label: 'Новый статус', category: 'custom', color: '#f97316', iconKey: 'circle', x: 200 + Math.random() * 300, y: 150 + Math.random() * 200 };
        updateActiveWf((wf) => ({ ...wf, nodes: [...wf.nodes, n] }));
        setSelectedNodeId(n.id); setSelectedTransId(null);
    }, [updateActiveWf]);

    const handleUpdateNode = useCallback((n: WfStatusNode) => {
        updateActiveWf((wf) => ({ ...wf, nodes: wf.nodes.map((nd) => nd.id === n.id ? n : nd) }));
        showToast('Статус обновлён');
    }, [updateActiveWf, showToast]);

    const handleDeleteNode = useCallback((id: string) => {
        updateActiveWf((wf) => ({ ...wf, nodes: wf.nodes.filter((n) => n.id !== id), transitions: wf.transitions.filter((t) => t.fromId !== id && t.toId !== id) }));
        setSelectedNodeId(null); showToast('Статус удалён');
    }, [updateActiveWf, showToast]);

    const handleUpdateTransition = useCallback((t: WfTransition) => {
        updateActiveWf((wf) => ({ ...wf, transitions: wf.transitions.map((tr) => tr.id === t.id ? t : tr) }));
        showToast('Переход обновлён');
    }, [updateActiveWf, showToast]);

    const handleDeleteTransition = useCallback((id: string) => {
        updateActiveWf((wf) => ({ ...wf, transitions: wf.transitions.filter((t) => t.id !== id) }));
        setSelectedTransId(null); showToast('Переход удалён');
    }, [updateActiveWf, showToast]);

    const handleConnectStart = useCallback((id: string) => setConnectingFrom(id), []);
    const handleConnectEnd = useCallback(() => { setConnectingFrom(null); setTempConnectPos(null); }, []);

    const handleConnectComplete = useCallback((fromId: string, toId: string) => {
        if (fromId === toId) return;
        if (activeWf.transitions.some((t) => t.fromId === fromId && t.toId === toId)) { showToast('Уже существует'); return; }
        const t: WfTransition = { id: uid(), fromId, toId, label: '', conditions: [], actions: [] };
        updateActiveWf((wf) => ({ ...wf, transitions: [...wf.transitions, t] }));
        setSelectedTransId(t.id); setSelectedNodeId(null); showToast('Переход создан');
    }, [activeWf.transitions, updateActiveWf, showToast]);

    useEffect(() => {
        if (!connectingFrom) return;
        const h = (e: MouseEvent) => setTempConnectPos({ x: e.clientX, y: e.clientY });
        document.addEventListener('mousemove', h);
        return () => document.removeEventListener('mousemove', h);
    }, [connectingFrom]);

    const handleSave = useCallback(() => {
        setSaving(true);
        setTimeout(() => { setSaving(false); showToast('Сохранено', 'Изменения применены'); }, 700);
    }, [showToast]);

    const handleCreate = useCallback((p: Partial<WorkflowData>) => {
        const wf: WorkflowData = { id: uid(), name: p.name ?? 'Новый', entityKind: p.entityKind ?? 'task', description: p.description, nodes: p.nodes ?? [], transitions: p.transitions ?? [], isDefault: false, updatedAt: new Date().toISOString() };
        setWorkflows((prev) => [...prev, wf]); setActiveWfId(wf.id); setShowCreateModal(false); showToast('Создано');
    }, [showToast]);

    const selectedNode = selectedNodeId ? activeWf.nodes.find((n) => n.id === selectedNodeId) ?? null : null;
    const selectedTrans = selectedTransId ? activeWf.transitions.find((t) => t.id === selectedTransId) ?? null : null;
    const transFrom = selectedTrans ? activeWf.nodes.find((n) => n.id === selectedTrans.fromId) ?? null : null;
    const transTo = selectedTrans ? activeWf.nodes.find((n) => n.id === selectedTrans.toId) ?? null : null;

    useEffect(() => {
        const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !showCreateModal) handleDeselectAll(); };
        document.addEventListener('keydown', h);
        return () => document.removeEventListener('keydown', h);
    }, [showCreateModal, handleDeselectAll]);

    return (
        <>
            <div className="flex h-full w-full">
                <WfSidebar workflows={workflows} activeId={activeWfId}
                    onSelect={(id) => { setActiveWfId(id); handleDeselectAll(); }}
                    onCreate={() => setShowCreateModal(true)} />

                <div className="flex-1 flex flex-col min-w-0 min-h-0">
                    <WfToolbar workflow={activeWf} saving={saving} isFullscreen={isFullscreen}
                        onAddNode={handleAddNode} onSave={handleSave} onToggleFullscreen={onToggleFullscreen} />

                    <div className="flex-1 flex min-h-0">
                        <WorkflowCanvas
                            workflow={activeWf}
                            selectedNodeId={selectedNodeId} selectedTransitionId={selectedTransId}
                            connectingFrom={connectingFrom} tempConnectPos={tempConnectPos}
                            onSelectNode={setSelectedNodeId} onSelectTransition={setSelectedTransId}
                            onNodeMove={handleNodeMove}
                            onConnectStart={handleConnectStart} onConnectEnd={handleConnectEnd}
                            onConnectComplete={handleConnectComplete}
                            onDeselectAll={handleDeselectAll} />

                        <AnimatePresence mode="wait">
                            {selectedNode && (
                                <NodeDetailPanel key={`n-${selectedNode.id}`} node={selectedNode}
                                    onClose={() => setSelectedNodeId(null)}
                                    onUpdate={handleUpdateNode}
                                    onDelete={() => handleDeleteNode(selectedNode.id)} />
                            )}
                            {selectedTrans && transFrom && transTo && (
                                <TransitionDetailPanel key={`t-${selectedTrans.id}`}
                                    transition={selectedTrans} fromNode={transFrom} toNode={transTo}
                                    onClose={() => setSelectedTransId(null)}
                                    onUpdate={handleUpdateTransition}
                                    onDelete={() => handleDeleteTransition(selectedTrans.id)} />
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            {showCreateModal && <CreateWorkflowModal onClose={() => setShowCreateModal(false)} onCreate={handleCreate} />}

            <AnimatePresence>
                {toast && <ToastNotification key="t" data={toast} />}
            </AnimatePresence>
        </>
    );
}
