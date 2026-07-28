import { AboutPage } from "@/components/about/AboutPage";
import { fetchPublicBranches, resolvePublicBranches } from "@/lib/api/branches-public";
import { siteText } from "@/lib/site-text";

export default async function AboutRoute() {
  const apiBranches = await fetchPublicBranches();
  const branchList = resolvePublicBranches(apiBranches);

  return (
    <AboutPage
      about={siteText.about}
      branchesCopy={siteText.branches}
      branchList={branchList}
    />
  );
}
