"use client";
import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "./cn";
type Variant = "primary" | "secondary" | "ghost" | "danger" | "success";
type Size = "sm" | "md" | "lg";
const variants: Record<Variant, string> = {
  primary: "bg-accent-strong text-white hover:brightness-110",
  secondary: "bg-bg-hover text-text-primary hover:bg-bg-active border border-border-subtle",
  ghost: "text-text-secondary hover:text-text-primary hover:bg-bg-hover",
  danger: "bg-danger text-white hover:brightness-110",
  success: "bg-discount-bg text-white hover:brightness-110",
};
const sizes: Record<Size, string> = { sm: "h-8 px-3 text-[13px]", md: "h-9 px-4 text-sm", lg: "h-11 px-6 text-[15px]" };
export function Button({ variant = "primary", size = "md", className, loading, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean }) {
  return (
    <button {...rest} disabled={rest.disabled || loading} className={cn("inline-flex items-center justify-center gap-2 rounded font-medium transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer", variants[variant], sizes[size], className)}>
      {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> : null}
      {rest.children}
    </button>
  );
}
export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button aria-label={label} title={label} {...rest} className={cn("inline-flex h-9 w-9 items-center justify-center rounded text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors cursor-pointer disabled:opacity-40", className)}>{children}</button>;
}
export function Input({ label, hint, error, id, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string }) {
  const inputId = id ?? rest.name;
  return (
    <div className="flex flex-col gap-1">
      {label ? <label htmlFor={inputId} className="text-[13px] font-medium text-text-secondary">{label}</label> : null}
      <input id={inputId} aria-describedby={error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined} aria-invalid={!!error} {...rest} className={cn("h-9 rounded bg-bg-input px-3 text-sm text-white placeholder:text-text-muted border border-transparent focus:border-accent outline-none transition-colors", error && "border-danger", className)} />
      {error ? <p id={`${inputId}-err`} role="alert" className="text-xs text-danger">{error}</p> : hint ? <p id={`${inputId}-hint`} className="text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}
export function Textarea({ label, error, id, className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }) {
  const inputId = id ?? rest.name;
  return (
    <div className="flex flex-col gap-1">
      {label ? <label htmlFor={inputId} className="text-[13px] font-medium text-text-secondary">{label}</label> : null}
      <textarea id={inputId} aria-invalid={!!error} {...rest} className={cn("rounded bg-bg-input px-3 py-2 text-sm text-white placeholder:text-text-muted border border-transparent focus:border-accent outline-none transition-colors resize-y", error && "border-danger", className)} />
      {error ? <p role="alert" className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
export function Select({ label, id, className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const inputId = id ?? rest.name;
  return (
    <div className="flex flex-col gap-1">
      {label ? <label htmlFor={inputId} className="text-[13px] font-medium text-text-secondary">{label}</label> : null}
      <select id={inputId} {...rest} className={cn("h-9 rounded bg-bg-input px-2 text-sm text-white border border-transparent focus:border-accent outline-none cursor-pointer", className)}>{children}</select>
    </div>
  );
}
export function Badge({ children, tone = "default", className }: { children: ReactNode; tone?: "default" | "discount" | "accent" | "danger"; className?: string }) {
  const tones = {
    default: "bg-bg-hover text-text-secondary",
    discount: "bg-discount-bg text-discount",
    accent: "bg-accent-strong text-white",
    danger: "bg-danger text-white",
  } as const;
  return <span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold leading-tight", tones[tone], className)}>{children}</span>;
}
export function Tag({ children, active, onClick }: { children: ReactNode; active?: boolean; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer border", active ? "bg-accent-strong text-white border-transparent" : "bg-bg-panel text-text-secondary border-border-subtle hover:text-text-primary hover:bg-bg-hover")}>{children}</button>
  );
}
export function Avatar({ username, color, size = 32, className }: { username: string; color: number; size?: number; className?: string }) {
  const initials = username.slice(0, 2).toUpperCase();
  return (
    <span aria-hidden className={cn("inline-flex shrink-0 items-center justify-center rounded font-bold text-white select-none", className)} style={{ width: size, height: size, fontSize: Math.max(10, size * 0.38), background: `linear-gradient(135deg, hsl(${color} 65% 45%), hsl(${(color + 40) % 360} 65% 32%))` }}>{initials}</span>
  );
}
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("sf-skeleton rounded", className)} />;
}
export function Spinner({ label = "Loading" }: { label?: string }) {
  return <span role="status" aria-label={label} className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />;
}
export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border-subtle bg-bg-panel px-6 py-12 text-center">
      <p className="text-base font-semibold text-text-primary">{title}</p>
      {body ? <p className="max-w-sm text-sm text-text-secondary">{body}</p> : null}
      {action}
    </div>
  );
}
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-3 rounded-lg border border-danger/40 bg-bg-panel px-6 py-10 text-center">
      <p className="text-sm text-danger">{message}</p>
      {onRetry ? <Button variant="secondary" size="sm" onClick={onRetry}>Retry</Button> : null}
    </div>
  );
}
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close dialog" className="absolute inset-0 bg-black/70 cursor-default" onClick={onClose} />
      <div className="sf-fade relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-lg bg-bg-panel border border-border-subtle shadow-2xl">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3">
          <h2 className="text-base font-semibold text-text-primary">{title}</h2>
          <IconButton label="Close" onClick={onClose}>✕</IconButton>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div role="tablist" className="flex gap-1 border-b border-border-subtle overflow-x-auto">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={active === t.id} onClick={() => onChange(t.id)} className={cn("px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer border-b-2 -mb-px", active === t.id ? "border-accent text-text-primary" : "border-transparent text-text-secondary hover:text-text-primary")}>{t.label}</button>
      ))}
    </div>
  );
}
export function Toasts({ toasts }: { toasts: { id: number; kind: "ok" | "err"; text: string }[] }) {
  return (
    <div aria-live="polite" className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} role="status" className={cn("sf-fade rounded px-4 py-2.5 text-sm shadow-lg border", t.kind === "ok" ? "bg-bg-raised border-success/50 text-text-primary" : "bg-bg-raised border-danger/60 text-text-primary")}>{t.text}</div>
      ))}
    </div>
  );
}
export function useToasts() {
  const [toasts, setToasts] = useState<{ id: number; kind: "ok" | "err"; text: string }[]>([]);
  const push = (kind: "ok" | "err", text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  };
  return { toasts, push, ok: (t: string) => push("ok", t), err: (t: string) => push("err", t) };
}
