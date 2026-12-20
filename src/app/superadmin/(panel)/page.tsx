import Link from "next/link";
import { Metadata } from "next";
import { prisma } from "@/server/db";
import { getLandingPageContent } from "@/lib/cms";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Renta | Superadmin",
};

export const dynamic = "force-dynamic";

export default async function SuperadminHomePage() {
  const [landing, published, drafts] = await Promise.all([
    prisma.cmsLandingPage.findUnique({ where: { id: "home" } }),
    prisma.blogPost.count({ where: { status: "published" } }),
    prisma.blogPost.count({ where: { status: "draft" } }),
  ]);
  const content = await getLandingPageContent();

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Content overview</h1>
        <p className="text-muted-foreground">
          Manage the public homepage and publish blog posts.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Landing page</CardTitle>
            <CardDescription>
              {content.branding.siteName} homepage content
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Last saved{" "}
              {landing?.updatedAt
                ? landing.updatedAt.toLocaleString()
                : "using the default copy"}
            </p>
            <Button asChild>
              <Link href="/superadmin/landing">Edit landing page</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Published posts</CardTitle>
            <CardDescription>Visible on the public blog</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{published}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Drafts</CardTitle>
            <CardDescription>Not visible to visitors</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-3xl font-bold">{drafts}</p>
            <Button asChild variant="outline">
              <Link href="/superadmin/blog">Manage blog</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
