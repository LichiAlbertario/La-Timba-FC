"use client";

import { useFormStatus } from "react-dom";
import { primaryButtonClass } from "@/lib/admin-ui";

/** Boton de envio que se bloquea mientras guarda, para no cargar dos veces lo mismo. */
export function SubmitButton({
  children,
  className = `${primaryButtonClass} self-start`,
  ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-label={ariaLabel} className={`${className} disabled:opacity-50`}>
      {children}
    </button>
  );
}
