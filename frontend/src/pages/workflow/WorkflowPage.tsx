import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { WorkflowInner } from './ui/WorkflowInner';

/* ═══════════════════════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════════════════════ */
export default function WorkflowPage() {
    const [isFullscreen, setIsFullscreen] = useState(true);

    useEffect(() => {
        if (isFullscreen) {
            document.body.style.overflow = 'hidden';

            const header = document.querySelector('header');
            const sidebar = document.querySelector('aside');
            if (header) header.style.display = 'none';
            if (sidebar) sidebar.style.display = 'none';

            return () => {
                document.body.style.overflow = '';
                const header = document.querySelector('header');
                const sidebar = document.querySelector('aside');
                if (header) header.style.display = '';
                if (sidebar) sidebar.style.display = '';
            };
        }
    }, [isFullscreen]);

    const content = (
        <WorkflowInner
            isFullscreen={isFullscreen}
            onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
        />
    );

    if (isFullscreen) {
        return createPortal(
            <div
                className="fixed inset-0 flex flex-col"
                style={{ zIndex: 9999, backgroundColor: 'var(--bg-main)', isolation: 'isolate' }}
            >
                {content}
            </div>,
            document.body
        );
    }

    return (
        <div className="h-full flex flex-col bg-[var(--bg-main)]">
            {content}
        </div>
    );
}
