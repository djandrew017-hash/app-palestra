import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react';

/**
 * Campo numerico per l'uso in palestra: tastierino numerico, virgola o punto,
 * il segnaposto mostra il valore suggerito. Il valore esterno si aggiorna solo
 * quando il campo non è in modifica.
 */
export function NumberField({
  value,
  onValue,
  parse,
  format,
  className = '',
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: number | undefined;
  onValue: (v: number | undefined) => void;
  parse: (s: string) => number | undefined;
  format: (v: number | undefined) => string;
}) {
  const [text, setText] = useState(format(value));
  const editing = useRef(false);
  useEffect(() => {
    if (!editing.current) setText(format(value));
  }, [value, format]);
  return (
    <input
      {...rest}
      value={text}
      onFocus={(e) => {
        editing.current = true;
        e.target.select();
      }}
      onBlur={() => {
        editing.current = false;
        setText(format(value));
      }}
      onChange={(e) => {
        setText(e.target.value);
        const v = parse(e.target.value);
        if (v !== undefined || e.target.value.trim() === '') onValue(v);
      }}
      className={`tabular h-12 w-full min-w-0 rounded-xl border border-transparent bg-surface-2 px-1 text-center text-lg font-semibold text-fg placeholder:font-normal placeholder:text-muted/60 focus:border-accent focus:outline-none ${className}`}
    />
  );
}
