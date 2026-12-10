"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  notify: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({ notify: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, type: ToastType = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        style={{
          position: "fixed",
          bottom: "1.25rem",
          right: "1.25rem",
          zIndex: 4000,
          display: "flex",
          flexDirection: "column",
          gap: "0.6rem",
          maxWidth: "360px",
        }}
      >
        {toasts.map((t) => {
          const colors =
            t.type === "success"
              ? { bg: "#065f46", border: "#34d399" }
              : t.type === "error"
                ? { bg: "#991b1b", border: "#fca5a5" }
                : { bg: "#0f294a", border: "#93c5fd" };
          return (
            <div
              key={t.id}
              role="status"
              style={{
                background: colors.bg,
                color: "#fff",
                borderLeft: `4px solid ${colors.border}`,
                padding: "0.85rem 1.1rem",
                borderRadius: "10px",
                boxShadow: "0 12px 30px rgba(0,0,0,0.25)",
                fontSize: "0.9rem",
                fontWeight: 600,
              }}
            >
              {t.message}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidth = "760px",
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 3000,
        background: "rgba(8, 27, 51, 0.72)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        overflowY: "auto",
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: "16px",
          width: "100%",
          maxWidth,
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 25px 60px rgba(0,0,0,0.35)",
        }}
      >
        <div
          style={{
            padding: "1.1rem 1.4rem",
            borderBottom: "1px solid #ece7df",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#faf8f4",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "1.12rem", color: "var(--color-blue)" }}>{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              border: "1px solid var(--border-medium)",
              background: "#fff",
              cursor: "pointer",
              fontSize: "1.1rem",
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ padding: "1.35rem", overflowY: "auto" }}>{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  isPending = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidth="440px">
      <p style={{ margin: "0 0 1.35rem", color: "var(--text-body)", fontSize: "0.96rem" }}>{message}</p>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
        <button type="button" className="btn btn-outline-dark" style={{ padding: "0.6rem 1.15rem" }} onClick={onCancel} disabled={isPending}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          style={{ padding: "0.6rem 1.25rem", color: "#fff" }}
          onClick={onConfirm}
          disabled={isPending}
        >
          {isPending ? "Processing..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
}) {
  const palette: Record<string, { bg: string; fg: string }> = {
    neutral: { bg: "#f1f5f9", fg: "#334155" },
    success: { bg: "#dcfce7", fg: "#166534" },
    warning: { bg: "#fef3c7", fg: "#92400e" },
    danger: { bg: "#fee2e2", fg: "#991b1b" },
    info: { bg: "#dbeafe", fg: "#1e40af" },
  };
  const c = palette[tone] || palette.neutral;
  return (
    <span
      style={{
        display: "inline-block",
        padding: "0.2rem 0.65rem",
        borderRadius: "999px",
        fontSize: "0.75rem",
        fontWeight: 700,
        background: c.bg,
        color: c.fg,
        textTransform: "uppercase",
        letterSpacing: "0.04em",
      }}
    >
      {label}
    </span>
  );
}

export function PaginationBar({
  page,
  total,
  limit,
  onPageChange,
}: {
  page: number;
  total: number;
  limit: number;
  onPageChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginTop: "1.25rem", flexWrap: "wrap" }}>
      <span style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
        Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total)
      </span>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button
          type="button"
          className="btn btn-outline-dark"
          style={{ padding: "0.45rem 0.9rem", fontSize: "0.8rem" }}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          ← Previous
        </button>
        <button
          type="button"
          className="btn btn-outline-dark"
          style={{ padding: "0.45rem 0.9rem", fontSize: "0.8rem" }}
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div style={{ textAlign: "center", padding: "3rem 1.5rem", background: "#fff", borderRadius: "14px", border: "1px dashed var(--border-medium)" }}>
      <h4 style={{ marginBottom: "0.45rem", color: "var(--color-blue)" }}>{title}</h4>
      <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.94rem" }}>{description}</p>
    </div>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export function SelectDropdown({
  id,
  value,
  options,
  onChange,
  disabled = false,
  compact = false,
  placeholder = "Select option",
  style,
}: {
  id?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  compact?: boolean;
  placeholder?: string;
  style?: React.CSSProperties;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const current = options.find((o) => o.value === value);

  return (
    <div ref={wrapRef} className="ui-select-wrap" style={style}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`ui-select-trigger ${compact ? "compact" : ""} ${open ? "open" : ""}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {current ? current.label : placeholder}
        </span>
        <span className="ui-select-chevron" aria-hidden="true">▼</span>
      </button>

      {open ? (
        <div className="ui-select-menu" role="listbox" aria-labelledby={id}>
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`ui-select-option ${isSelected ? "selected" : ""}`}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {isSelected ? <span aria-hidden="true">✓</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
