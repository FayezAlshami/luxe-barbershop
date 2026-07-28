import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CinematicIntro } from "@/components/layout/CinematicIntro";
import { FloatingBookButton } from "@/components/layout/FloatingBookButton";
import { siteText } from "@/lib/site-text";
import { fetchPublicSiteSettings } from "@/lib/api/site-settings";
import { fetchPublicBranches, resolvePublicBranches } from "@/lib/api/branches-public";

interface SiteLayoutProps {
  children: React.ReactNode;
}

export default async function SiteLayout({ children }: SiteLayoutProps) {
  const [siteSettings, apiBranches] = await Promise.all([
    fetchPublicSiteSettings(),
    fetchPublicBranches(),
  ]);
  const branchList = resolvePublicBranches(apiBranches);

  return (
    <div className="flex min-h-screen flex-col">
      <CinematicIntro siteSettings={siteSettings} />
      <Header nav={siteText.nav} siteSettings={siteSettings} />
      <main className="flex-1">{children}</main>
      <Footer
        nav={siteText.nav}
        footer={siteText.footer}
        branches={siteText.branches}
        contact={siteText.contact}
        siteSettings={siteSettings}
        branchList={branchList}
      />
      <FloatingBookButton bookLabel={siteText.nav.bookNow} />
    </div>
  );
}
