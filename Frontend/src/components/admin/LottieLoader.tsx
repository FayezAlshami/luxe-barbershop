"use client";

import dynamic from "next/dynamic";

const Lottie = dynamic(() => import("lottie-react"), { ssr: false });

/* ── Lottie JSON data (3 concentric gold arcs + pulsing center dot) ── */
const ADMIN_LOADER_DATA = {
  v: "5.9.0",
  fr: 60,
  ip: 0,
  op: 120,
  w: 200,
  h: 200,
  nm: "LUXE Admin Loader",
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0, ind: 1, ty: 4, nm: "Outer Arc", sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 1, k: [
          { i: { x: [0.4], y: [1] }, o: { x: [0.6], y: [0] }, t: 0, s: [0] },
          { t: 120, s: [360] }
        ]},
        p: { a: 0, k: [100, 100, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] }
      },
      ao: 0,
      shapes: [
        { ty: "el", nm: "Outer Ellipse", hd: false,
          p: { a: 0, k: [0, 0] }, s: { a: 0, k: [150, 150] } },
        { ty: "st", nm: "Gold Stroke", hd: false, lc: 2, lj: 2, bm: 0,
          c: { a: 0, k: [0.776, 0.655, 0.416, 1] },
          o: { a: 0, k: 100 }, w: { a: 0, k: 7 },
          d: [
            { n: "d", nm: "dash", v: { a: 0, k: 355 } },
            { n: "g", nm: "gap",  v: { a: 0, k: 118 } }
          ] }
      ],
      ip: 0, op: 120, st: 0, bm: 0
    },
    {
      ddd: 0, ind: 2, ty: 4, nm: "Middle Arc", sr: 1,
      ks: {
        o: { a: 0, k: 40 },
        r: { a: 1, k: [
          { i: { x: [0.4], y: [1] }, o: { x: [0.6], y: [0] }, t: 0, s: [0] },
          { t: 120, s: [-240] }
        ]},
        p: { a: 0, k: [100, 100, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] }
      },
      ao: 0,
      shapes: [
        { ty: "el", nm: "Middle Ellipse", hd: false,
          p: { a: 0, k: [0, 0] }, s: { a: 0, k: [104, 104] } },
        { ty: "st", nm: "Gold Stroke Light", hd: false, lc: 2, lj: 2, bm: 0,
          c: { a: 0, k: [0.831, 0.722, 0.529, 1] },
          o: { a: 0, k: 100 }, w: { a: 0, k: 5 },
          d: [
            { n: "d", nm: "dash", v: { a: 0, k: 109 } },
            { n: "g", nm: "gap",  v: { a: 0, k: 218 } }
          ] }
      ],
      ip: 0, op: 120, st: 0, bm: 0
    },
    {
      ddd: 0, ind: 3, ty: 4, nm: "Inner Arc", sr: 1,
      ks: {
        o: { a: 0, k: 25 },
        r: { a: 1, k: [
          { i: { x: [0.4], y: [1] }, o: { x: [0.6], y: [0] }, t: 0, s: [60] },
          { t: 120, s: [420] }
        ]},
        p: { a: 0, k: [100, 100, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] }
      },
      ao: 0,
      shapes: [
        { ty: "el", nm: "Inner Ellipse", hd: false,
          p: { a: 0, k: [0, 0] }, s: { a: 0, k: [58, 58] } },
        { ty: "st", nm: "Gold Stroke Inner", hd: false, lc: 2, lj: 2, bm: 0,
          c: { a: 0, k: [0.776, 0.655, 0.416, 1] },
          o: { a: 0, k: 100 }, w: { a: 0, k: 4 },
          d: [
            { n: "d", nm: "dash", v: { a: 0, k: 60 } },
            { n: "g", nm: "gap",  v: { a: 0, k: 122 } }
          ] }
      ],
      ip: 0, op: 120, st: 0, bm: 0
    },
    {
      ddd: 0, ind: 4, ty: 4, nm: "Center Dot", sr: 1,
      ks: {
        o: { a: 1, k: [
          { i: { x: [0.5], y: [1] }, o: { x: [0.5], y: [0] }, t: 0,  s: [45] },
          { i: { x: [0.5], y: [1] }, o: { x: [0.5], y: [0] }, t: 60, s: [100] },
          { t: 120, s: [45] }
        ]},
        r: { a: 0, k: 0 },
        p: { a: 0, k: [100, 100, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 1, k: [
          { i: { x: [0.5, 0.5], y: [1, 1] }, o: { x: [0.5, 0.5], y: [0, 0] }, t: 0,  s: [65, 65, 100] },
          { i: { x: [0.5, 0.5], y: [1, 1] }, o: { x: [0.5, 0.5], y: [0, 0] }, t: 60, s: [110, 110, 100] },
          { t: 120, s: [65, 65, 100] }
        ]}
      },
      ao: 0,
      shapes: [
        { ty: "el", nm: "Dot", hd: false,
          p: { a: 0, k: [0, 0] }, s: { a: 0, k: [12, 12] } },
        { ty: "fl", nm: "Gold Fill", hd: false, r: 1, bm: 0,
          c: { a: 0, k: [0.776, 0.655, 0.416, 1] },
          o: { a: 0, k: 100 } }
      ],
      ip: 0, op: 120, st: 0, bm: 0
    }
  ]
};

/* ── Size presets ─────────────────────────────────────────── */
type Size = "sm" | "md" | "lg" | "xl";
const SIZE_MAP: Record<Size, number> = { sm: 40, md: 64, lg: 100, xl: 140 };

interface LottieLoaderProps {
  size?: Size | number;
  className?: string;
  label?: string;
}

export function LottieLoader({ size = "md", className = "", label }: LottieLoaderProps) {
  const px = typeof size === "number" ? size : SIZE_MAP[size];

  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <Lottie
        animationData={ADMIN_LOADER_DATA}
        loop
        autoplay
        style={{ width: px, height: px }}
        rendererSettings={{ preserveAspectRatio: "xMidYMid meet" }}
      />
      {label && (
        <p className="text-[10px] font-semibold text-light/25 tracking-[0.2em] uppercase animate-pulse">
          {label}
        </p>
      )}
    </div>
  );
}
