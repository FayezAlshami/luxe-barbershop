"use client";

interface LottieLoaderProps {
  size?: "sm" | "md" | "lg" | "xl" | number;
  className?: string;
  label?: string;
}

const SIZE_MAP = { sm: 40, md: 64, lg: 100, xl: 140 } as const;

export function LottieLoader({ size = "md", className = "", label }: LottieLoaderProps) {
  const px = typeof size === "number" ? size : SIZE_MAP[size];

  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div
        className="rounded-full border-2 border-gold/25 border-t-gold animate-spin"
        style={{ width: px, height: px }}
        aria-hidden
      />
      {label ? (
        <p className="text-[10px] font-semibold text-light/25 tracking-[0.2em] uppercase animate-pulse">
          {label}
        </p>
      ) : null}
    </div>
  );
}
