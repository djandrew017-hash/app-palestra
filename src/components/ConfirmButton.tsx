import { useState } from 'react';
import { Button, type ButtonProps } from './Button';

/** Pulsante che chiede conferma con un secondo tocco (niente popup nativi). */
export function ConfirmButton({
  confirmLabel = 'Conferma',
  onConfirm,
  children,
  ...rest
}: ButtonProps & { confirmLabel?: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <Button
      {...rest}
      onBlur={() => setArmed(false)}
      onClick={() => {
        if (!armed) return setArmed(true);
        setArmed(false);
        onConfirm();
      }}
    >
      {armed ? confirmLabel : children}
    </Button>
  );
}
