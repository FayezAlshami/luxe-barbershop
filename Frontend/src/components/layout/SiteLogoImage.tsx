/* eslint-disable @next/next/no-img-element */
"use client";

import type { ImgHTMLAttributes } from "react";
import { siteLogoSrc } from "@/lib/api/site-settings";
import { useSiteLogo } from "@/lib/site-logo-client";
import type { SiteSettings } from "@/lib/api/site-settings";

type SiteLogoImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  initialSettings?: SiteSettings | null;
};

export function SiteLogoImage({
  initialSettings,
  alt = "",
  className,
  ...props
}: SiteLogoImageProps) {
  const src = useSiteLogo(initialSettings);

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      decoding="async"
      {...props}
      onError={(event) => {
        event.currentTarget.src = siteLogoSrc(null);
        props.onError?.(event);
      }}
    />
  );
}
