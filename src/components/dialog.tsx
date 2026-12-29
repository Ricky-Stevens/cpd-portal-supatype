import { type ReactNode, useLayoutEffect, useRef } from "react";
import { cn } from "../lib/cn";

export function Dialog({
  label,
  open,
  onClose,
  className,
  children,
}: {
  label: string;
  open: boolean;
  onClose: () => void;
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const isPressedOutside = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the Escape key closes the dialog through onCancel
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        isPressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (isPressedOutside.current && event.target === event.currentTarget) onClose();
      }}
      className={cn("max-h-none max-w-none bg-surface text-ink print:hidden", className)}
    >
      {children}
    </dialog>
  );
}
