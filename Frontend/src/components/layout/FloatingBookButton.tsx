"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Scissors } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import type { Dictionary, Locale } from "@/types";
import { isRTL } from "@/lib/i18n/config";

interface FloatingBookButtonProps {
  dict: Dictionary;
  locale: Locale;
}

export function FloatingBookButton({ dict, locale }: FloatingBookButtonProps) {
  const [visible, setVisible] = useState(false);
  const rtl = isRTL(locale);
  const pathname = usePathname();
  const router = useRouter();
  const homePath = `/${locale}`;

  const isOnHome = useCallback(() => {
    return pathname === homePath || pathname === `${homePath}/`;
  }, [pathname, homePath]);

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > window.innerHeight * 0.8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function handleClick() {
    if (isOnHome()) {
      document.getElementById("booking")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      return;
    }
    router.push(`${homePath}#booking`);
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleClick}
          aria-label={dict.nav.bookNow}
          title={dict.nav.bookNow}
          initial={{ opacity: 0, y: 80, scale: 0.5 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.5 }}
          transition={{ type: "spring", stiffness: 200, damping: 18 }}
          whileHover={{
            scale: 1.12,
            boxShadow: "0 0 30px rgba(198,167,106,0.5)",
          }}
          whileTap={{ scale: 0.9 }}
          className="fixed bottom-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-primary-dark shadow-lg md:h-16 md:w-16 cursor-pointer"
          style={{
            [rtl ? "left" : "right"]: 24,
          }}
        >
          {/* Pulsing ring */}
          <motion.span
            className="absolute inset-0 rounded-full border-2 border-gold pointer-events-none"
            animate={{
              scale: [1, 1.5],
              opacity: [0.6, 0],
            }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
          {/* Second ring offset */}
          <motion.span
            className="absolute inset-0 rounded-full border border-gold/50 pointer-events-none"
            animate={{
              scale: [1, 1.8],
              opacity: [0.3, 0],
            }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              ease: "easeOut",
              delay: 0.6,
            }}
          />
          {/* Icon */}
          <Scissors
            className="h-6 w-6 md:h-7 md:w-7 rotate-[-45deg]"
            strokeWidth={2}
          />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
