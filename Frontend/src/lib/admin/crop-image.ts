import type { Area } from "react-easy-crop";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener("load", () => resolve(img));
    img.addEventListener("error", (e) => reject(e));
    img.setAttribute("crossOrigin", "anonymous");
    img.src = src;
  });
}

/** Renders the cropped region to a JPEG blob, scaling so the longest side is at most `maxLongEdge`. */
export async function renderCroppedImage(
  imageSrc: string,
  pixelCrop: Area,
  maxLongEdge: number,
  quality: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const image = await loadImage(imageSrc);
  const { width: cw, height: ch, x, y } = pixelCrop;
  const scale = Math.min(1, maxLongEdge / Math.max(cw, ch));
  const outW = Math.max(1, Math.round(cw * scale));
  const outH = Math.max(1, Math.round(ch * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");

  ctx.drawImage(image, x, y, cw, ch, 0, 0, outW, outH);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("toBlob failed"))),
      "image/jpeg",
      quality,
    );
  });
  return { blob, width: outW, height: outH };
}

export function blobToJpegFile(blob: Blob, filename: string): File {
  return new File([blob], filename.replace(/\.[^.]+$/, "") + ".jpg", {
    type: "image/jpeg",
  });
}

export function altFromFilename(name: string): string {
  const base = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  return base || "Gallery image";
}
