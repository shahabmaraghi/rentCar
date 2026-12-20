import Link from "next/link";
import { Metadata } from "next";
import { getLandingPageContent, listBlogPosts, parseTags } from "@/lib/cms";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getLandingPageContent();
  return {
    title: `${content.header.blogLabel} | ${content.branding.siteName}`,
    description: `News and updates from ${content.branding.siteName}.`,
  };
}

export default async function BlogIndexPage() {
  const posts = (await listBlogPosts())
    .filter((post) => post.status === "published")
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0);
    });

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="mb-10 max-w-2xl">
        <h1 className="text-4xl font-bold">Blog</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Updates, guides, and stories from the rental desk.
        </p>
      </div>

      {posts.length === 0 ? (
        <p className="text-muted-foreground">No posts published yet.</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {posts.map((post) => (
            <Card key={post.id} className="overflow-hidden">
              {post.coverImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={post.coverImageUrl}
                  alt={post.coverImageAlt || post.title}
                  className="h-48 w-full object-cover"
                />
              ) : null}
              <CardHeader>
                <div className="mb-2 flex flex-wrap gap-2">
                  {post.featured ? <Badge>Featured</Badge> : null}
                  {post.category ? (
                    <Badge variant="secondary">{post.category}</Badge>
                  ) : null}
                </div>
                <CardTitle>
                  <Link href={`/blog/${post.slug}`} className="hover:underline">
                    {post.title}
                  </Link>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-muted-foreground">
                  {post.excerpt || "Read the full article."}
                </p>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {post.authorName ? <span>{post.authorName}</span> : null}
                  {post.publishedAt ? (
                    <span>{post.publishedAt.toLocaleDateString()}</span>
                  ) : null}
                  {parseTags(post.tags).map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
