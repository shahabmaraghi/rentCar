import { notFound } from "next/navigation";
import { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/server/db";
import { parseTags } from "@/lib/cms";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });

  if (!post || post.status !== "published") {
    return { title: "Post not found" };
  }

  return {
    title: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt,
    keywords: post.metaKeywords || undefined,
    alternates: post.canonicalUrl ? { canonical: post.canonicalUrl } : undefined,
    openGraph: {
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt,
      images: post.ogImageUrl || post.coverImageUrl || undefined,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });

  if (!post || post.status !== "published") notFound();

  return (
    <article className="container mx-auto max-w-3xl px-4 py-16">
      <Link href="/blog" className="text-sm text-muted-foreground hover:underline">
        Back to blog
      </Link>
      <div className="mt-4 flex flex-wrap gap-2">
        {post.featured ? <Badge>Featured</Badge> : null}
        {post.category ? <Badge variant="secondary">{post.category}</Badge> : null}
      </div>
      <h1 className="mt-4 text-4xl font-bold">{post.title}</h1>
      <div className="mt-3 flex flex-wrap gap-3 text-sm text-muted-foreground">
        {post.authorName ? <span>{post.authorName}</span> : null}
        {post.publishedAt ? (
          <span>{post.publishedAt.toLocaleDateString()}</span>
        ) : null}
        {parseTags(post.tags).map((tag) => (
          <span key={tag}>#{tag}</span>
        ))}
      </div>
      {post.coverImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.coverImageUrl}
          alt={post.coverImageAlt || post.title}
          className="mt-8 w-full rounded-xl object-cover"
        />
      ) : null}
      {post.excerpt ? (
        <p className="mt-6 text-lg text-muted-foreground">{post.excerpt}</p>
      ) : null}
      <div
        className="blog-content mt-8"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.content) }}
      />
    </article>
  );
}
