import { getLandingPageContent } from "@/lib/cms";
import { HomepageLayout } from "@/components/cms/homepage-layout";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getLandingPageContent();
  return {
    title: content.seo.title,
    description: content.seo.description,
  };
}

export default async function Home() {
  const content = await getLandingPageContent();

  return (
    <div className="min-h-screen bg-background">
      <HomepageLayout content={content} />
    </div>
  );
}
