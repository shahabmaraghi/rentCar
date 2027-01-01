import { HomepageBlockView } from "@/components/cms/homepage-blocks";
import {
  HomepageBenefitsSection,
  HomepageCtaSection,
  HomepageFeaturesSection,
  HomepageHeroSection,
  HomepageHowItWorksSection,
  HomepageOpenSourceSection,
} from "@/components/cms/homepage-sections";
import { sortHomepageLayout } from "@/lib/homepage-layout";
import type { LandingPageContent } from "@/lib/cms-types";

export function HomepageLayout({ content }: { content: LandingPageContent }) {
  const items = sortHomepageLayout(content.layout).filter((item) => item.enabled);
  const blocksById = new Map(content.blocks.map((block) => [block.id, block]));

  return (
    <>
      {items.map((item) => {
        if (item.kind === "builtin") {
          if (item.id === "hero") {
            return <HomepageHeroSection key={item.id} content={content} />;
          }
          if (item.id === "howItWorks") {
            return <HomepageHowItWorksSection key={item.id} content={content} />;
          }
          if (item.id === "features") {
            return <HomepageFeaturesSection key={item.id} content={content} />;
          }
          if (item.id === "benefits") {
            return <HomepageBenefitsSection key={item.id} content={content} />;
          }
          if (item.id === "openSource") {
            return <HomepageOpenSourceSection key={item.id} content={content} />;
          }
          if (item.id === "cta") {
            return <HomepageCtaSection key={item.id} content={content} />;
          }
          return null;
        }

        const block = blocksById.get(item.id);
        if (!block || !block.enabled) return null;
        return <HomepageBlockView key={item.id} block={block} />;
      })}
    </>
  );
}
