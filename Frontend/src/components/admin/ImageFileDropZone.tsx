"use client";

import {
  forwardRef,
  useCallback,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

export type ImageFileDropZoneHandle = {
  /** Opens the OS file picker (same as clicking the zone). */
  open: () => void;
};

export type ImageFileDropZoneProps = {
  accept: string;
  disabled?: boolean;
  /** Called with the first dropped or chosen image file. */
  onPickFile: (file: File) => void;
  /** Shown over the zone while a file is dragged (e.g. localized “Drop image”). */
  dropLabel: string;
  className?: string;
  /** Classes on the interactive surface (click + drag target). */
  innerClassName?: string;
  children: ReactNode;
};

export const ImageFileDropZone = forwardRef<
  ImageFileDropZoneHandle,
  ImageFileDropZoneProps
>(function ImageFileDropZone(
  {
    accept,
    disabled = false,
    onPickFile,
    dropLabel,
    className = "",
    innerClassName = "",
    children,
  },
  ref,
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const dragDepth = useRef(0);
  const [dragActive, setDragActive] = useState(false);

  const open = useCallback(() => {
    if (!disabled) inputRef.current?.click();
  }, [disabled]);

  useImperativeHandle(ref, () => ({ open }), [open]);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) onPickFile(f);
      e.target.value = "";
    },
    [onPickFile],
  );

  const tryPickFromDataTransfer = useCallback(
    (dt: DataTransfer | null) => {
      const f = dt?.files?.[0];
      if (!f || disabled) return;
      if (!f.type.startsWith("image/")) return;
      onPickFile(f);
    },
    [disabled, onPickFile],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  };

  return (
    <div className={className}>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        disabled={disabled}
        className="sr-only"
        onChange={handleInputChange}
      />
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-controls={inputId}
        className={`relative outline-none transition-[box-shadow,background-color,border-color] duration-200 ${innerClassName} ${
          dragActive && !disabled
            ? "ring-2 ring-gold/60 ring-offset-2 ring-offset-[#0a0a0a]"
            : ""
        } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
        onClick={() => open()}
        onKeyDown={onKeyDown}
        onDragEnter={(e) => {
          if (disabled) return;
          e.preventDefault();
          e.stopPropagation();
          dragDepth.current += 1;
          setDragActive(true);
        }}
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(e) => {
          if (disabled) return;
          e.preventDefault();
          e.stopPropagation();
          dragDepth.current -= 1;
          if (dragDepth.current <= 0) {
            dragDepth.current = 0;
            setDragActive(false);
          }
        }}
        onDrop={(e) => {
          if (disabled) return;
          e.preventDefault();
          e.stopPropagation();
          dragDepth.current = 0;
          setDragActive(false);
          tryPickFromDataTransfer(e.dataTransfer);
        }}
      >
        {dragActive && !disabled ? (
          <div
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-[inherit] bg-black/50 backdrop-blur-[1px]"
            aria-hidden
          >
            <span className="rounded border border-gold/45 bg-gold/15 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-gold shadow-[0_0_24px_rgba(198,167,106,0.2)]">
              {dropLabel}
            </span>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
});
