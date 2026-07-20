import { OurWorkGalleryManager } from "@/components/admin/OurWorkGalleryManager";
import { RequireAdminOnly } from "@/components/admin/RequireAdminOnly";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import type { Locale } from "@/types";

export default async function AdminGalleryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const valid = locale as Locale;
  const dict = await getDictionary(valid);
  const rtl = ADMIN_LAYOUT_RTL;
  const a = dict.admin;

  return (
    <RequireAdminOnly redirectingLabel={a.shell.verifying}>
      <div>
        <div
          className={`relative border-s-4 border-gold/50 ps-5 ${rtl ? "text-end" : ""}`}
        >
          <h1
            className={`font-heading text-2xl font-bold text-light md:text-3xl ${rtl ? "tracking-normal" : ""}`}
          >
            {a.dashboard.sectionOurWorkTitle}
          </h1>
        </div>

        <section
          className={`mt-10 border border-gold/20 bg-gradient-to-br from-secondary-dark/40 to-primary-dark/80 p-6 shadow-[inset_0_1px_0_rgba(198,167,106,0.12)] md:p-8 ${rtl ? "text-end" : ""}`}
        >
          <OurWorkGalleryManager
            gallery={a.gallery}
            studio={a.studio}
            shell={a.shell}
            rtl={rtl}
          />
        </section>
      </div>
    </RequireAdminOnly>
  );
}
