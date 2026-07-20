"use client";

import { LottieLoader } from "@/components/admin/LottieLoader";

/**
 * Reusable admin page skeleton — shown instantly on navigation (Next.js loading.tsx)
 * while the server component is streaming its content.
 */

type Variant = "dashboard" | "table" | "cards" | "settings" | "gallery";

interface AdminPageSkeletonProps {
  variant?: Variant;
}

function Pulse({
  className,
  style,
}: {
  className: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`animate-pulse rounded-md bg-white/[0.05] ${className}`}
      style={style}
    />
  );
}

function TableSkeleton() {
  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <Pulse className="h-10 w-10 rounded-xl" />
        <div className="space-y-2">
          <Pulse className="h-5 w-36" />
          <Pulse className="h-3 w-52" />
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex gap-3 mb-6">
        <Pulse className="h-9 w-40 rounded-lg" />
        <Pulse className="h-9 w-32 rounded-lg" />
        <Pulse className="h-9 w-24 rounded-lg ml-auto" />
      </div>

      {/* Table header */}
      <div className="border border-white/[0.06] rounded-xl overflow-hidden">
        <div className="bg-white/[0.03] border-b border-white/[0.06] px-5 py-3 flex gap-6">
          {[120, 80, 80, 64, 72].map((w, i) => (
            <Pulse key={i} className={`h-3 w-[${w}px]`} />
          ))}
        </div>

        {/* Rows */}
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="px-5 py-4 flex gap-6 items-center border-b border-white/[0.04] last:border-0"
            style={{ opacity: 1 - i * 0.08 }}
          >
            <Pulse className="h-4 w-28 rounded" />
            <Pulse className="h-4 w-20 rounded" />
            <Pulse className="h-4 w-16 rounded" />
            <Pulse className="h-5 w-16 rounded-full" />
            <Pulse className="h-4 w-16 rounded ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

function CardsSkeleton() {
  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <Pulse className="h-10 w-10 rounded-xl" />
        <div className="space-y-2">
          <Pulse className="h-5 w-40" />
          <Pulse className="h-3 w-56" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="border border-white/[0.06] rounded-xl p-5 space-y-4"
            style={{ opacity: 1 - i * 0.06 }}
          >
            <div className="flex items-start justify-between">
              <Pulse className="h-10 w-10 rounded-lg" />
              <Pulse className="h-4 w-4 rounded" />
            </div>
            <div className="space-y-2">
              <Pulse className="h-4 w-28" />
              <Pulse className="h-3 w-40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function GallerySkeleton() {
  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <Pulse className="h-10 w-10 rounded-xl" />
        <div className="space-y-2">
          <Pulse className="h-5 w-32" />
          <Pulse className="h-3 w-48" />
        </div>
      </div>
      <div className="flex gap-3 mb-6">
        <Pulse className="h-9 w-28 rounded-lg" />
        <Pulse className="h-9 w-28 rounded-lg" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {Array.from({ length: 12 }).map((_, i) => (
          <Pulse
            key={i}
            className="aspect-square rounded-xl"
            style={{ opacity: 1 - i * 0.05 } as React.CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-8">
        <Pulse className="h-10 w-10 rounded-xl" />
        <div className="space-y-2">
          <Pulse className="h-5 w-36" />
          <Pulse className="h-3 w-52" />
        </div>
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="border border-white/[0.06] rounded-xl p-6 space-y-4"
        >
          <Pulse className="h-4 w-32" />
          <Pulse className="h-px w-full bg-white/[0.04]" />
          <div className="space-y-3">
            <Pulse className="h-9 w-full rounded-lg" />
            <Pulse className="h-9 w-3/4 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div>
      <div className="flex items-center gap-4 mb-10">
        <Pulse className="h-11 w-11 rounded-xl" />
        <div className="space-y-2">
          <Pulse className="h-7 w-40" />
          <Pulse className="h-3 w-64" />
        </div>
      </div>
      <Pulse className="h-px w-full mb-8" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="border border-white/[0.06] rounded-xl p-5 space-y-4"
            style={{ opacity: 1 - i * 0.06 }}
          >
            <div className="flex items-start justify-between">
              <Pulse className="h-10 w-10 rounded-lg" />
              <Pulse className="h-4 w-4 rounded" />
            </div>
            <div className="space-y-2">
              <Pulse className="h-4 w-28" />
              <Pulse className="h-3 w-40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const VARIANT_MAP: Record<Variant, React.FC> = {
  dashboard: DashboardSkeleton,
  table: TableSkeleton,
  cards: CardsSkeleton,
  gallery: GallerySkeleton,
  settings: SettingsSkeleton,
};

export function AdminPageSkeleton({ variant = "table" }: AdminPageSkeletonProps) {
  const Skeleton = VARIANT_MAP[variant];
  return (
    <div className="w-full space-y-8">
      {/* Lottie loader at top while page streams in */}
      <div className="flex justify-center pt-4 pb-2">
        <LottieLoader size="md" label="Loading…" />
      </div>

      {/* Pulse skeleton beneath */}
      <div className="opacity-50">
        <Skeleton />
      </div>
    </div>
  );
}
