export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-medium">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex rounded-xl bg-surface-2 p-1">
        {options.map((o) => (
          <button
            key={o.value}
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`min-h-10 min-w-14 rounded-lg px-3 font-semibold ${value === o.value ? 'bg-accent text-accent-fg' : 'text-muted'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
