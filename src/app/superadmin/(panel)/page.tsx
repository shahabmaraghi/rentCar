import Link from "next/link";
import { Metadata } from "next";
import { getLandingPageContent, listBlogPosts, listCustomPages } from "@/lib/cms";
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
  const [content, posts, pages] = await Promise.all([
    getLandingPageContent(),
    listBlogPosts(),
    listCustomPages(),
  ]);
  const published = posts.filter((post) => post.status === "published").length;
  const drafts = posts.filter((post) => post.status === "draft").length;
  const publishedPages = pages.filter((page) => page.status === "published").length;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Content overview</h1>
        <p className="text-muted-foreground">
          Manage the public homepage, blog posts, and custom pages.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Landing page</CardTitle>
            <CardDescription>
              {content.branding.siteName} homepage content
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Public site name: {content.branding.siteName}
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
        <Card>
          <CardHeader>
            <CardTitle>Custom pages</CardTitle>
            <CardDescription>Pages with their own public URL</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-3xl font-bold">{publishedPages}</p>
            <Button asChild variant="outline">
              <Link href="/superadmin/pages">Create new page</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
