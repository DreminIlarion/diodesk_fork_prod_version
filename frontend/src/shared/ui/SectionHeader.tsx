import type { ReactNode } from 'react';
import './section.css';

interface SectionHeaderProps {
  title: string;
  subtitle: ReactNode;
  count?: number;
  children?: ReactNode;
  badge?: ReactNode;
}

export function SectionHeader({ title, subtitle, count, children, badge }: SectionHeaderProps) {
  return (
    <header className="section-heading">
      <div className="section-heading-copy">
        <div className="section-heading-title">
          <h1>{title}</h1>
          {count != null && <span className="section-count">{count}</span>}
          {badge}
        </div>
        <div className="section-subtitle">{subtitle}</div>
      </div>
      {children && <div className="section-actions">{children}</div>}
    </header>
  );
}
