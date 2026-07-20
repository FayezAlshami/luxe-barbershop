"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Check, Copy } from "lucide-react";
import { useCallback, useState } from "react";

type Props = {
  open: boolean;
  confirmationCode: string;
  title: string;
  body: string;
  codeLabel: string;
  closeLabel: string;
  copiedLabel: string;
  onClose: () => void;
};

export function BookingSuccessModal({
  open,
  confirmationCode,
  title,
  body,
  codeLabel,
  closeLabel,
  copiedLabel,
  onClose,
}: Props) {
  const [copied, setCopied] = useState(false);

  const copyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(confirmationCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }, [confirmationCode]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/85 backdrop-blur-md"
            aria-label="Close"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-success-title"
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative max-w-md border border-gold/35 bg-gradient-to-b from-secondary-dark to-primary-dark p-8 shadow-[0_0_60px_rgba(198,167,106,0.12)]"
          >
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
              <Check className="h-7 w-7 text-gold" strokeWidth={2} />
            </div>
            <h2
              id="booking-success-title"
              className="font-heading text-center text-xl font-bold text-light"
            >
              {title}
            </h2>
            <p className="mt-4 text-center text-sm leading-relaxed text-light/60">
              {body}
            </p>
            <div className="mt-6 border border-gold/25 bg-primary-dark/80 p-4">
              <p className="text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-gold/70">
                {codeLabel}
              </p>
              <div className="mt-2 flex items-center justify-center gap-2">
                <code
                  className="select-all font-mono text-lg font-bold tracking-wider text-gold"
                  dir="ltr"
                >
                  {confirmationCode}
                </code>
                <button
                  type="button"
                  onClick={copyCode}
                  className="rounded p-2 text-light/40 transition hover:bg-white/5 hover:text-gold"
                  aria-label="Copy code"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
              {copied && (
                <p className="mt-1 text-center text-xs text-emerald-400/90">
                  {copiedLabel}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-8 w-full border border-gold/50 bg-gold/15 py-3 text-sm font-semibold text-gold transition hover:bg-gold/25"
            >
              {closeLabel}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
