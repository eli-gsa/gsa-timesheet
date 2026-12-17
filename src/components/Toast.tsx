"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import Modal, { ModalButton } from "@/components/Modal";

// App-wide feedback: small toasts for "Saved" / "Couldn't save", and a
// promise-based confirm dialog that replaces the browser's window.confirm().
//   const toast = useToast();   toast("Saved");  toast("Couldn't save", "error");
//   const confirm = useConfirm();
//   if (await confirm({ title: "Remove week?", message: "...", confirmLabel: "Remove", danger: true })) ...

type Kind = "success" | "error" | "info";
type ToastItem = { id: number; message: string; kind: Kind };
export type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

const Ctx = createContext<{
  toast: (message: string, kind?: Kind) => void;
  confirm: (o: ConfirmOptions) => Promise<boolean>;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const [ask, setAsk] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const nextId = useRef(1);

  const toast = useCallback((message: string, kind: Kind = "success") => {
    const id = nextId.current++;
    setItems((p) => [...p.slice(-3), { id, message, kind }]);
    setTimeout(() => setItems((p) => p.filter((t) => t.id !== id)), kind === "error" ? 6000 : 3200);
  }, []);

  const confirm = useCallback(
    (o: ConfirmOptions) => new Promise<boolean>((resolve) => setAsk({ ...o, resolve })),
    []
  );

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  function answer(v: boolean) {
    ask?.resolve(v);
    setAsk(null);
  }

  return (
    <Ctx.Provider value={value}>
      {children}

      <div
        className="pointer-events-none fixed inset-x-0 bottom-5 z-[300] flex flex-col items-center gap-2 px-4"
        role="status"
        aria-live="polite"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className={`toast-in pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] shadow-[0_8px_24px_rgba(11,11,11,0.14)] ${
              t.kind === "error"
                ? "border-[#f0c9c5] bg-[#fdf1f0] text-[#8a1f17]"
                : "border-[#e7e6df] bg-white text-[#0b0b0b]"
            }`}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${t.kind === "success" ? "text-[#2a8a4a]" : t.kind === "info" ? "text-[#2570c8]" : ""}`}>
              {t.kind === "error" ? (
                <>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v5M12 16.5h.01" />
                </>
              ) : t.kind === "info" ? (
                <>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5M12 7.5h.01" />
                </>
              ) : (
                <>
                  <circle cx="12" cy="12" r="9" />
                  <path d="m8.5 12.5 2.5 2.5 4.5-5" />
                </>
              )}
            </svg>
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {ask && (
        <Modal
          title={ask.title}
          onClose={() => answer(false)}
          maxWidth={420}
          footer={
            <>
              <ModalButton onClick={() => answer(false)}>{ask.cancelLabel ?? "Cancel"}</ModalButton>
              <ModalButton variant={ask.danger ? "danger" : "primary"} onClick={() => answer(true)}>
                {ask.confirmLabel ?? "Confirm"}
              </ModalButton>
            </>
          }
        >
          {ask.message && <p className="text-[13.5px] text-[#52514e]">{ask.message}</p>}
        </Modal>
      )}
    </Ctx.Provider>
  );
}

function useCtx() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useToast/useConfirm must be used within a ToastProvider (see (app)/layout.tsx).");
  return c;
}
export const useToast = () => useCtx().toast;
export const useConfirm = () => useCtx().confirm;
