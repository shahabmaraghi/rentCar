import { Metadata } from "next";
import { getLandingPageContent } from "@/lib/cms";
import LandingEditor from "./landing-editor";

export const metadata: Metadata = {
  title: "Renta | Landing page CMS",
};

export const dynamic = "force-dynamic";

export default async function LandingCmsPage() {
  const content = await getLandingPageContent();

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Landing page</h1>
        <p className="text-muted-foreground">
          Edit the homepage logo, hero, features, footer, and extra homepage
          blocks such as sliders, videos, HTML, and text. Set the exact
          priority of every homepage section, including the existing blocks.
        </p>
      </div>
      <LandingEditor initialContent={content} />
    </div>
  );
}
