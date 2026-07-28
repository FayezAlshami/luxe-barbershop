import { ContactSection } from "@/components/contact/MapEmbed";
import { fetchPublicBranches, resolvePublicBranches } from "@/lib/api/branches-public";
import { siteText } from "@/lib/site-text";

export default async function ContactPage() {
  const apiBranches = await fetchPublicBranches();
  const branchList = resolvePublicBranches(apiBranches);

  return (
    <div className="min-h-screen bg-primary-dark">
      <section className="pt-32 pb-20 border-b border-white/10 bg-secondary-dark/30">
        <div className="container-luxury text-center">
          <h1 className="font-heading text-5xl md:text-6xl font-bold text-light mb-4">
            {siteText.contact.title}
          </h1>
          <p className="text-light/60 mt-6 max-w-2xl mx-auto text-lg">
            {siteText.contact.subtitle}
          </p>
        </div>
      </section>

      <ContactSection
        contact={siteText.contact}
        branches={siteText.branches}
        initialBranchList={branchList}
      />
    </div>
  );
}
