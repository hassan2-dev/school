import { useEffect, useRef, useState, type ReactNode } from 'react';

export function BlessingGate({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    buttonRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <div inert={open ? true : undefined}>{children}</div>
      {open && (
        <div
          className="no-print fixed inset-0 z-[80] flex items-center justify-center bg-[#0b1c24]/55 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="blessing-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-[var(--color-line)] bg-white px-6 py-7 text-center shadow-[0_20px_50px_rgba(11,28,36,0.18)]">
            <p id="blessing-title" className="font-display text-2xl font-bold leading-relaxed text-[var(--color-teal-deep)]">
              ادعولي بالتوفيق والرزق الحلال
            </p>
            <p className="mt-3 text-base leading-8 text-[var(--color-slate)]">
              صدقة جارية للمساهمة بتحسين وتسريع العمل
            </p>
            <p className="mt-5 text-xs leading-6 text-[var(--color-slate)]/70">
              المؤسسون
              <br />
              حسن عدنان ومنتظر صباح النصرالله
            </p>
            <div className="mt-6">
              <button
                ref={buttonRef}
                type="button"
                onClick={() => setOpen(false)}
                className="min-w-28 rounded-xl bg-[var(--color-teal)] px-8 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-teal-deep)]"
              >
                أمين
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
