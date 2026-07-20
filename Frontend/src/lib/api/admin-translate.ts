import { getApiBaseUrl } from "@/lib/api/base";
import { getAdminToken } from "@/lib/admin/auth-storage";
import type { Locale } from "@/types";

export type TranslateContext = "service_name" | "service_description";

export type TranslateResult =
  | { ok: true; translations: Record<string, string> }
  | { ok: false; error: string };

export async function translateAdminText({
  sourceLocale,
  text,
  context,
  targetLocales,
}: {
  sourceLocale: Locale;
  text: string;
  context: TranslateContext;
  targetLocales?: Locale[];
}): Promise<TranslateResult> {
  const token = getAdminToken();
  if (!token) {
    return { ok: false, error: "Not authenticated" };
  }
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/translate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        source_locale: sourceLocale,
        text,
        context,
        target_locales: targetLocales,
      }),
    });
    if (!res.ok) {
      let error = "Translation failed";
      try {
        const body = (await res.json()) as { detail?: string | { msg?: string }[] };
        if (typeof body.detail === "string") {
          error = body.detail;
        } else if (Array.isArray(body.detail) && body.detail[0]?.msg) {
          error = body.detail[0].msg;
        }
      } catch {
        /* ignore parse errors */
      }
      return { ok: false, error };
    }
    const data = (await res.json()) as { translations: Record<string, string> };
    return { ok: true, translations: data.translations };
  } catch {
    return { ok: false, error: "Network error" };
  }
}
