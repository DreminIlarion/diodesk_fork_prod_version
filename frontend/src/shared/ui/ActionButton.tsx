import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type ActionProps = {
  children: ReactNode;
  variant?: 'default' | 'edit' | 'save';
};

function ActionContent({ children }: Pick<ActionProps, 'children'>) {
  return (
    <>
      <span className="btn-action__trace" aria-hidden="true">
        <svg focusable="false">
          <rect width="100%" height="100%" rx="12" pathLength="100" />
        </svg>
      </span>
      <span className="btn-action__content">
        {children}
      </span>
    </>
  );
}

export function ActionButton({
  children, variant = 'default', className = '', ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & ActionProps) {
  return (
    <button {...props} data-action={variant} className={`btn-action ${className}`}>
      <ActionContent>{children}</ActionContent>
    </button>
  );
}

export function ActionLink({
  children, variant = 'default', className = '', ...props
}: LinkProps & ActionProps) {
  return (
    <Link {...props} data-action={variant} className={`btn-action ${className}`}>
      <ActionContent>{children}</ActionContent>
    </Link>
  );
}
