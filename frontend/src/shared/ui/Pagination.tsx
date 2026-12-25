import { ChevronLeft, ChevronRight, Ellipsis } from 'lucide-react';
import './pagination.css';

type Props = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
  label?: string;
};

function pageWindow(page: number, total: number) {
  if (total <= 7) return Array.from({length: total}, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, null, total];
  if (page >= total - 3) return [1, null, total - 4, total - 3, total - 2, total - 1, total];
  return [1, null, page - 1, page, page + 1, null, total];
}

export function Pagination({page, totalPages, onChange, disabled, label = 'Страницы списка'}: Props) {
  if (totalPages <= 1) return null;
  const start = Math.max(1, Math.min(page - 1, totalPages - 2));
  return (
    <nav className="desk-pager" aria-label={label}>
      <div className="desk-pager__bar">
        <button type="button" className="desk-pager__arrow" aria-label="Предыдущая страница"
          disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft size={18}/><span>Назад</span>
        </button>
        <div className="desk-pager__numbers">
          {pageWindow(page, totalPages).map((n, i) => n === null
            ? <Ellipsis key={'gap-'+i} size={16} aria-hidden="true"/>
            : <button key={n} type="button" aria-label={'Страница ' + n}
                aria-current={page === n ? 'page' : undefined}
                data-near={n >= start && n < start + 3} disabled={disabled}
                onClick={() => { if (n !== page) onChange(n); }}>
                {n}
              </button>)}
        </div>
        <span className="desk-pager__count" aria-live="polite">Страница {page} из {totalPages}</span>
        <button type="button" className="desk-pager__arrow" aria-label="Следующая страница"
          disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)}>
          <span>Вперёд</span><ChevronRight size={18}/>
        </button>
      </div>
    </nav>
  );
}
