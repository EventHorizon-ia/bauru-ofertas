import type { ReactNode } from 'react';

type BadgeVariant = 'green' | 'orange' | 'slate' | 'red';

const STYLES: Record<BadgeVariant, string> = {
  green: 'bg-brand-100 text-brand-800',
  orange: 'bg-promo-100 text-promo-600',
  slate: 'bg-slate-100 text-slate-700',
  red: 'bg-red-100 text-red-700',
};

export function Badge({
  children,
  variant = 'slate',
  className = '',
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
