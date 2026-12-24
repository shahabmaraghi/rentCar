import Link from "next/link";
import { Metadata } from "next";
import { listBlogPosts } from "@/lib/cms";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BlogRowActions } from "./blog-row-actions";

export const metadata: Metadata = {
  title: "Renta | Blog CMS",
};

export const dynamic = "force-dynamic";

export default async function SuperadminBlogPage() {
  const posts = (await listBlogPosts()).sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Blog posts</h1>
          <p className="text-muted-foreground">
            Create, edit, publish, and remove articles.
          </p>
        </div>
        <Button asChild>
          <Link href="/superadmin/blog/new">New post</Link>
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-muted-foreground" colSpan={4}>
                  No posts yet. Create the first article.
                </td>
              </tr>
            ) : (
              posts.map((post) => (
                <tr key={post.id} className="border-t">
                  <td className="px-4 py-3">
                    <div className="font-medium">{post.title}</div>
                    <div className="text-xs text-muted-foreground">
                      /blog/{post.slug}
                      {post.featured ? " · Featured" : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={post.status === "published" ? "default" : "secondary"}>
                      {post.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground" suppressHydrationWarning>
                    {post.updatedAt.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <BlogRowActions id={post.id} status={post.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
