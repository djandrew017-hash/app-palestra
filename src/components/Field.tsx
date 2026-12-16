import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';

const base =
  'w-full rounded-xl border border-line bg-bg px-3 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none';

export function TextField({
  label,
  className = '',
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-muted">{label}</span>
      <input className={`${base} min-h-12`} {...rest} />
    </label>
  );
}

export function TextArea({
  label,
  className = '',
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-muted">{label}</span>
      <textarea rows={3} className={`${base} py-2`} {...rest} />
    </label>
  );
}

export function SearchField(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input type="search" enterKeyHint="search" className={`${base} min-h-12`} {...props} />;
}

export function Chip({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap ${active ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-muted active:bg-line'}`}
    >
      {children}
    </button>
  );
}

/** Riga di chip scorrevole orizzontalmente */
export function ChipRow({ children }: { children: ReactNode }) {
  return <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">{children}</div>;
}

export function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-3">
      <span>
        <span className="font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={`relative h-8 w-14 shrink-0 rounded-full transition peer-focus-visible:outline-2 peer-focus-visible:outline-accent ${checked ? 'bg-accent' : 'bg-surface-2'}`}
      >
        <span
          className={`absolute top-1 h-6 w-6 rounded-full bg-fg transition ${checked ? 'left-7 bg-accent-fg' : 'left-1'}`}
        />
      </span>
    </label>
  );
}
