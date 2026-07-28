import { OurWorkGalleryManager } from "@/components/admin/OurWorkGalleryManager";
import { RequireAdminOnly } from "@/components/admin/RequireAdminOnly";
import { siteText } from "@/lib/site-text";

export default function AdminGalleryPage() {
  const a = siteText.admin;

  return (
    <RequireAdminOnly redirectingLabel={a.shell.verifying}>
      <div>
        <div className="relative border-s-4 border-gold/50 ps-5">
          <h1 className="font-heading text-2xl font-bold text-light md:text-3xl">
            {a.dashboard.sectionOurWorkTitle}
          </h1>
        </div>

        <section className="mt-10 border border-gold/20 bg-gradient-to-br from-secondary-dark/40 to-primary-dark/80 p-6 shadow-[inset_0_1px_0_rgba(198,167,106,0.12)] md:p-8">
          <OurWorkGalleryManager
            gallery={a.gallery}
            studio={a.studio}
            shell={a.shell}
          />
        </section>
      </div>
    </RequireAdminOnly>
  );
}
