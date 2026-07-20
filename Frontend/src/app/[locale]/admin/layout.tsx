import type { Locale } from "@/types";

/**
 * Force LTR for all `/[locale]/admin/*` routes so Arabic admin matches
 * professional dashboard conventions without affecting public marketing RTL.
 */
export default async function AdminLocaleBranchLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const valid = locale as Locale;

  return (
    <div
      dir="ltr"
      lang={valid}
      className="admin-branch-ltr min-h-0 [text-align:start]"
    >
      {children}
    </div>
  );
}
