"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { AlertTriangle, Inbox, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { cn, errorMessage, initials } from "@/lib/utils";

/* ───────────── Buttons ───────────── */

type ButtonProps = React.ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "quiet";
  size?: "sm" | "md" | "icon";
  loading?: boolean;
};

export function Button({ variant = "primary", size = "md", loading, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-10 px-4 text-sm",
        size === "icon" && "h-9 w-9 text-sm",
        variant === "primary" && "bg-brand-700 text-white hover:bg-brand-800",
        variant === "secondary" && "border border-field bg-white text-ink hover:bg-stone-50",
        variant === "ghost" && "text-ink-soft hover:bg-brand-50 hover:text-brand-800",
        variant === "quiet" && "text-brand-700 hover:bg-brand-50",
        variant === "danger" && "bg-red-700 text-white hover:bg-red-800",
        className,
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/* ───────────── Form controls ───────────── */

const control =
  "block w-full rounded-md border border-field bg-white px-3 text-sm text-ink placeholder:text-stone-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-stone-50 disabled:text-stone-500 aria-[invalid=true]:border-red-600 aria-[invalid=true]:ring-red-600/15";

/** Links a Field's label, hint, and error to the control inside it. */
const FieldContext = createContext<{ id: string; describedBy?: string } | null>(null);
function useFieldProps(props: { id?: string; "aria-describedby"?: string }) {
  const f = useContext(FieldContext);
  return { id: props.id ?? f?.id, "aria-describedby": props["aria-describedby"] ?? f?.describedBy };
}

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input {...props} {...useFieldProps(props)} className={cn(control, "h-10", className)} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea {...props} {...useFieldProps(props)} className={cn(control, "min-h-[84px] py-2", className)} />;
}

export type Option = { value: string; label: string };

export function Select({
  options,
  placeholder,
  className,
  ...props
}: React.ComponentProps<"select"> & { options: Option[]; placeholder?: string }) {
  return (
    <select {...props} {...useFieldProps(props)} className={cn(control, "select-arrow h-10 pr-9", className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Checkbox({ label, className, ...props }: React.ComponentProps<"input"> & { label: React.ReactNode }) {
  return (
    <label className={cn("inline-flex cursor-pointer items-start gap-2 text-sm text-ink", className)}>
      <input type="checkbox" {...props} className="mt-0.5 h-4 w-4 rounded border-line accent-brand-700" />
      <span>{label}</span>
    </label>
  );
}

export function Field({
  label,
  error,
  hint,
  required,
  className,
  children,
  htmlFor,
}: {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  const autoId = useId();
  const id = htmlFor ?? autoId;
  const noteId = `${id}-note`;
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-[13px] font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-red-700" aria-hidden>*</span>}
      </label>
      <FieldContext.Provider value={{ id, describedBy: error || hint ? noteId : undefined }}>{children}</FieldContext.Provider>
      {error ? (
        <p id={noteId} role="alert" className="text-[12.5px] text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={noteId} className="text-[12.5px] text-ink-soft">{hint}</p>
      ) : null}
    </div>
  );
}

/* ───────────── Surfaces ───────────── */

export function Panel({
  title,
  description,
  actions,
  className,
  bodyClassName,
  children,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-lg border border-line bg-white", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            {title && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-[13px] text-ink-soft">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && <div className="mb-2 text-[13px]">{back}</div>}
        <h1 className="font-serif text-[28px] font-semibold leading-tight tracking-[-0.01em] text-ink">{title}</h1>
        {description && <p className="mt-1 max-w-[70ch] text-sm text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const tones = {
  green: "bg-brand-50 text-brand-800 ring-brand-200",
  gray: "bg-stone-100 text-stone-700 ring-stone-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-800 ring-red-200",
  blue: "bg-sky-50 text-sky-800 ring-sky-200",
  ochre: "bg-ochre-50 text-ochre-700 ring-ochre-100",
};
export type Tone = keyof typeof tones;

export function Badge({ tone = "gray", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", tones[tone], className)}>
      {children}
    </span>
  );
}

export function StatStrip({ items, className }: { items: { label: string; value: React.ReactNode; note?: React.ReactNode; href?: string }[]; className?: string }) {
  return (
    <dl className={cn("grid gap-px overflow-hidden rounded-lg border border-line bg-line", items.length >= 4 ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6" : "sm:grid-cols-3", className)}>
      {items.map((s) => (
        <div key={s.label} className={cn("relative bg-white px-5 py-4", s.href && "hover:bg-brand-50")}>
          <dt className="text-[13px] text-ink-soft">
            {s.href ? (
              <Link href={s.href} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand-700">
                {s.label}
              </Link>
            ) : (
              s.label
            )}
          </dt>
          <dd className="mt-1 font-serif text-[30px] font-semibold leading-none tabular-nums text-ink">{s.value}</dd>
          {s.note && <dd className="mt-1.5 text-xs text-ink-soft">{s.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }: { icon?: React.ElementType; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-brand-50 p-3 text-brand-700">
        <Icon className="h-5 w-5" aria-hidden />
      </div>
      <p className="font-medium text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-stone-200/70", className)} />;
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-5" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  );
}

export function Avatar({ name, src, size = 36, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-800", className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="tablist" className={cn("no-print -mb-px flex gap-1 overflow-x-auto border-b border-line", className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            "whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-brand-600",
            value === t.value ? "border-brand-700 font-semibold text-brand-800" : "border-transparent text-ink-soft hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 rounded-full bg-stone-100 px-1.5 text-xs text-ink-soft">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange, size = "md", label }: { options: { value: T; label: string; tone?: string }[]; value: T; onChange: (v: T) => void; size?: "sm" | "md"; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="no-print inline-flex rounded-md border border-field bg-white p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-[5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-600",
            size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm",
            value === o.value ? (o.tone ?? "bg-brand-700 text-white") : "text-ink-soft hover:bg-stone-50",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ───────────── Modal ───────────── */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => {
      const el = panelRef.current?.querySelector<HTMLElement>("input:not([type=hidden]),select,textarea,button[data-autofocus]");
      (el ?? panelRef.current)?.focus();
    }, 20);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-brand-950/40 p-0 backdrop-blur-[1px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "modal-in flex max-h-[92vh] w-full flex-col rounded-t-xl bg-white shadow-xl outline-none sm:rounded-xl",
          size === "sm" && "sm:max-w-md",
          size === "md" && "sm:max-w-lg",
          size === "lg" && "sm:max-w-2xl",
          size === "xl" && "sm:max-w-4xl",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-ink">
              {title}
            </h2>
            {description && <div className="mt-0.5 text-[13px] text-ink-soft">{description}</div>}
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-ink-soft hover:bg-stone-100 hover:text-ink" aria-label="Close dialog">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-stone-50/60 px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/* ───────────── Confirmation ───────────── */

type ConfirmOptions = { title: string; message: React.ReactNode; confirmLabel: string; tone?: "danger" | "primary" };
const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={!!state}
        onClose={() => close(false)}
        title={state?.title ?? ""}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button data-autofocus variant={state?.tone === "primary" ? "primary" : "danger"} onClick={() => close(true)}>
              {state?.confirmLabel}
            </Button>
          </>
        }
      >
        <div className="flex gap-3">
          {state?.tone !== "primary" && <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden />}
          <div className="text-sm leading-relaxed text-ink">{state?.message}</div>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);

/** Runs a server action, then shows a success or error toast. Resolves to true on success. */
export async function run(fn: () => Promise<unknown>, success?: string) {
  try {
    await fn();
    if (success) toast.success(success);
    return true;
  } catch (e) {
    toast.error(errorMessage(e));
    return false;
  }
}

/* ───────────── Read-only detail list ───────────── */

export function DetailList({ items, cols = 2 }: { items: { label: string; value: React.ReactNode; wide?: boolean }[]; cols?: 1 | 2 | 3 }) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-4", cols === 2 && "sm:grid-cols-2", cols === 3 && "sm:grid-cols-2 lg:grid-cols-3")}>
      {items.map((i) => (
        <div key={i.label} className={cn("min-w-0", i.wide && "sm:col-span-2")}>
          <dt className="text-[12.5px] text-ink-soft">{i.label}</dt>
          <dd className="mt-0.5 break-words text-sm text-ink">{i.value || <span className="text-stone-400">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}
