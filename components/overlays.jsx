'use client';

import { useEffect, useState } from 'react';
import { btnDanger, btnPrimary, btnSecondary } from '@/components/ui';

function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
}

export function Modal({ open, title, icon, onClose, children, footer, wide = false }) {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[1055] flex items-center justify-center overflow-y-auto bg-navy-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={`w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-2xl`}>
        <div className="flex items-center justify-between bg-navy-900 px-5 py-3.5 text-white">
          <h2 className="text-base font-semibold">{icon && <i className={`bi ${icon} mr-2 text-cyan-300`} />}{title}</h2>
          <button type="button" aria-label="Close" className="text-white/80 hover:text-white" onClick={onClose}>
            <i className="bi bi-x-lg" />
          </button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line bg-subtle px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) {
  return (
    <Modal
      open={open}
      title={title}
      icon={danger ? 'bi-exclamation-triangle-fill' : 'bi-question-circle-fill'}
      onClose={onCancel}
      footer={(
        <>
          <button type="button" className={btnSecondary} onClick={onCancel}>Cancel</button>
          <button type="button" className={danger ? btnDanger : btnPrimary} onClick={onConfirm}>{confirmLabel}</button>
        </>
      )}
    >
      <p className="text-sm text-ink">{message}</p>
    </Modal>
  );
}

export function Drawer({ open, title, onClose, children }) {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1050]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-navy-950/50" onClick={onClose} aria-hidden="true" />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-surface text-ink shadow-2xl">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <h2 className="truncate text-base font-semibold">{title}</h2>
          <button type="button" aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink" onClick={onClose}>
            <i className="bi bi-x-lg" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}

// ---------- Toasts: call notify('message') from anywhere ----------

export function notify(message, tone = 'success') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('portal:toast', { detail: { message, tone } }));
}

export function ToastStack() {
  const [toasts, setToasts] = useState([]);
  useEffect(() => {
    const onToast = (e) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, ...e.detail }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
    };
    window.addEventListener('portal:toast', onToast);
    return () => window.removeEventListener('portal:toast', onToast);
  }, []);

  return (
    <div className="fixed bottom-0 right-0 z-[1090] flex flex-col gap-2 p-4" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`flex min-w-70 max-w-sm items-center rounded-lg shadow-lg ${t.tone === 'error' ? 'bg-danger-ink text-white dark:text-navy-900' : 'bg-accent text-on-accent'}`}
        >
          <div className="flex-1 px-3 py-2.5 text-sm font-semibold">
            <i className={`bi ${t.tone === 'error' ? 'bi-exclamation-circle-fill' : 'bi-check-circle-fill'} mr-2`} />{t.message}
          </div>
          <button type="button" aria-label="Close" className="px-3 opacity-80 hover:opacity-100" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
            <i className="bi bi-x-lg" />
          </button>
        </div>
      ))}
    </div>
  );
}
