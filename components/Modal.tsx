"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
export default function Modal({
  children,
  onClose,
  label,
  wide = false,
  className = "",
}: {
  children: React.ReactNode;
  onClose: () => void;
  label: string;
  wide?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  const backdropPressed = useRef(false);
  const mounted = useRef(true);
  const close = useRef(onClose);
  close.current = onClose;
  function dismiss() {
    if (closing.current) return;
    closing.current = true;
    const dialog = ref.current;
    if (dialog && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const animation = dialog.animate(
        [
          { opacity: 1, transform: "translateY(0) scale(1)" },
          { opacity: 0, transform: "translateY(12px) scale(.985)" },
        ],
        { duration: 160, easing: "ease-in", fill: "forwards" },
      );
      animation.finished
        .catch(() => {})
        .then(() => {
          if (mounted.current) close.current();
        });
    } else close.current();
  }
  useEffect(() => {
    mounted.current = true;
    closing.current = false;
    const dialog = ref.current!;
    const previous = document.activeElement as HTMLElement;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const cancel = (e: Event) => {
      e.preventDefault();
      dismiss();
    };
    dialog.addEventListener("cancel", cancel);
    return () => {
      mounted.current = false;
      dialog.removeEventListener("cancel", cancel);
      dialog.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "wide" : ""} ${className}`}
      aria-label={label}
      onPointerDown={(e) => {
        backdropPressed.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && backdropPressed.current) dismiss();
        backdropPressed.current = false;
      }}
    >
      <div className="modal-inner">
        <button
          className="close-button icon-button"
          onClick={dismiss}
          aria-label="Close"
        >
          <X size={22} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
