import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Calendar, Check, Archive, Crown, UserCheck, Building2, ArrowRight } from 'lucide-react';
import type { Project } from '@/entities/types';

/* ═══ MOBILE CARD ═══ */
export function ProjectMobileCard({
  project,
  userRole,
  formatDate,
}: {
  project: Project;
  userRole: string | null;
  formatDate: (d: string) => string;
}) {
  const navigate = useNavigate();
  const isActive = project.status === 'active';

  return (
    <div
      onClick={() => navigate(`/projects/${project.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(`/projects/${project.id}`);
        }
      }}
      className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 cursor-pointer
                 hover:bg-[var(--hover-1)] hover:border-[var(--border-hover)] transition-all"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[18px] font-semibold text-[var(--text-primary)] truncate">
            {project.name || 'Без названия'}
          </p>
          <p className="mt-1 text-[15px] font-mono text-[var(--text-primary)]/55 truncate">
            {project.key || '—'}
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-[var(--text-primary)]/25 shrink-0" />
      </div>

      {project.description && (
        <p className="mt-3 text-[16px] text-[var(--text-primary)]/55 line-clamp-2">
          {project.description}
        </p>
      )}

      {project.counterparty_id && (
        <Link
          to={`/counterparties/${project.counterparty_id}`}
          onClick={(e) => e.stopPropagation()}
          className="mt-2 inline-flex items-center gap-1.5 text-[14px]
                     text-[var(--text-primary)]/50 hover:text-[var(--accent)] transition-colors"
        >
          <Building2 size={16} />
          <span className="truncate">Перейти к контрагенту</span>
          <ArrowRight size={14} />
        </Link>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[14px] font-semibold border
            ${isActive ? 'bg-emerald-500/10 text-[var(--success)] border-emerald-500/20' : 'bg-[var(--hover-1)] text-[var(--text-muted)] border-[var(--border-color)]'}`}
        >
          {isActive ? <Check size={14} /> : <Archive size={14} />}
          {isActive ? 'Активен' : 'Архив'}
        </span>

        {userRole && (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[14px] font-semibold border
            ${userRole === 'owner'
              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              : 'bg-blue-500/10 text-[var(--info)] border-blue-500/20'
            }`}
          >
            {userRole === 'owner' ? <Crown size={14} /> : <UserCheck size={14} />}
            {userRole === 'owner' ? 'Владелец' : 'Доступен мне'}
          </span>
        )}

        <span className="ml-auto text-[14px] text-[var(--text-primary)]/40 flex items-center gap-2">
          <Calendar size={14} />
          {formatDate(project.created_at)}
        </span>
      </div>
    </div>
  );
}
