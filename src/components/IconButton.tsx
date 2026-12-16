import type { ButtonHTMLAttributes } from 'react';

export function IconButton({
  label,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-fg active:bg-surface-2 disabled:opacity-40 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
