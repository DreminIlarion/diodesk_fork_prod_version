/* ═══════════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════════ */
export type WfEntityKind = 'task' | 'ticket';

export type NodeCategory = 'open' | 'progress' | 'review' | 'done' | 'cancelled' | 'custom';

export interface WfStatusNode {
    id: string;
    label: string;
    description?: string;
    category: NodeCategory;
    color: string;
    iconKey: string;
    x: number;
    y: number;
    isTerminal?: boolean;
    isInitial?: boolean;
}

export interface WfTransition {
    id: string;
    fromId: string;
    toId: string;
    label?: string;
    conditions: WfCondition[];
    actions: WfAction[];
}

export interface WfCondition {
    id: string;
    type: 'role' | 'field_required' | 'custom_check' | 'assignee_set';
    params: Record<string, string>;
}

export type ActionType =
    | 'notify_email' | 'notify_telegram' | 'notify_push' | 'change_assignee'
    | 'create_subtask' | 'set_priority' | 'run_webhook' | 'send_template'
    | 'log_event' | 'auto_assign' | 'set_deadline';

export interface WfAction {
    id: string;
    type: ActionType;
    label: string;
    enabled: boolean;
    params: Record<string, string>;
    order: number;
}

export interface WorkflowData {
    id: string;
    name: string;
    entityKind: WfEntityKind;
    description?: string;
    nodes: WfStatusNode[];
    transitions: WfTransition[];
    isDefault: boolean;
    updatedAt: string;
}

export interface ToastData {
    title: string;
    description?: string;
}

/* ═══════════════════════════════════════════════════════════════════
   ADD MENU
   ═══════════════════════════════════════════════════════════════════ */
export interface AddMenuItem { type: string; label: string; icon: React.ComponentType<{ className?: string }>; color: string }
