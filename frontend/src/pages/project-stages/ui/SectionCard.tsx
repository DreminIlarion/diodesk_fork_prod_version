export function SectionCard({ title, description, icon: Icon, action, children, className = '' }: {
  title: string; description?: string; icon?: React.ElementType;
  action?: React.ReactNode; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={`st-panel ${className}`}>
      <header>
        <div className="min-w-0">
          <h2>{Icon && <Icon size={20}/>}{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
