import { Link, useNavigate } from 'react-router-dom';
import { FolderOpen, ChevronRight, Check, Archive, Building2, ArrowRight } from 'lucide-react';
import type { Project } from '@/entities/types';

/* ═══ PROJECT ROW ═══ */
export function ProjectRow({
  project,
  formatDate,
}: {
  project: Project;
  formatDate: (d: string) => string;
}) {
  const navigate = useNavigate();
  const isActive = project.status === 'active';

  const openProject = () => navigate(`/projects/${project.id}`);

  return (
    <div
      onClick={openProject}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProject();
        }
      }}
      className="
        grid items-start px-5 py-4 rounded-xl cursor-pointer
        hover:bg-[var(--hover-1)] active:bg-[var(--hover-2)]
        transition-colors duration-100 group
        focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40
      "
      style={{ gridTemplateColumns: 'minmax(0,2.2fr) minmax(0,2fr) 160px 220px 44px' }}
    >
      <div className="min-w-0 pr-4">
        <div className="flex items-start gap-3">
          <div
            className="
              w-11 h-11 rounded-xl flex items-center justify-center shrink-0
              bg-gradient-to-br from-[var(--status-open-bg)] to-[var(--status-agreement-bg)]
              ring-1 ring-[var(--status-open-border)]
            "
          >
            <FolderOpen className="w-5 h-5 text-[var(--status-open-text)]/80" />
          </div>

          <div className="min-w-0">
            <span
              className="
                text-[18px] font-semibold text-[var(--text-primary)] block leading-snug
                group-hover:text-[var(--text-primary)]/75 transition-colors
                line-clamp-1
              "
            >
              {project.name || 'Без названия'}
            </span>

            <span className="text-[15px] font-mono text-[var(--text-primary)]/55 mt-1 block truncate">
              {project.key || '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="min-w-0 pr-4 self-center">
        {project.description ? (
          <p className="text-[16px] text-[var(--text-primary)]/55 leading-snug line-clamp-2">
            {project.description}
          </p>
        ) : (
          <span className="text-[16px] text-[var(--text-primary)]/20">—</span>
        )}

        {project.counterparty_id && (
          <Link
            to={`/counterparties/${project.counterparty_id}`}
            onClick={(e) => e.stopPropagation()}
            className="
              mt-1.5 inline-flex items-center gap-1.5
              text-[14px] text-[var(--text-primary)]/50
              hover:text-[var(--accent)] transition-colors
            "
          >
            <Building2 size={16} className="shrink-0" />
            <span className="truncate">Перейти к контрагенту</span>
            <ArrowRight size={14} className="shrink-0" />
          </Link>
        )}
      </div>

      <div className="self-center">
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[14px] font-semibold border whitespace-nowrap
            ${isActive
              ? 'bg-emerald-500/10 text-[var(--success)] border-emerald-500/20'
              : 'bg-[var(--hover-1)] text-[var(--text-muted)] border-[var(--border-color)]'
            }`}
        >
          {isActive ? <Check size={14} /> : <Archive size={14} />}
          {isActive ? 'Активен' : 'Архив'}
        </span>
      </div>

      <div className="self-center text-right">
        <span className="text-[15px] text-[var(--text-primary)]/45 whitespace-nowrap">
          {formatDate(project.created_at)}
        </span>
      </div>

      <div className="self-center flex items-center justify-end">
        <ChevronRight
          size={20}
          className="text-[var(--text-primary)]/20 group-hover:text-[var(--accent-light)] group-hover:translate-x-0.5 transition-all shrink-0"
        />
      </div>
    </div>
  );
}
