import Link from "next/link";
import { Button } from "@/components/ui/button";
import { HomepageSlider } from "@/components/cms/homepage-slider";
import {
  isSafeHref,
  isSafeMediaUrl,
  resolveVideoSource,
  sortHomepageBlocks,
} from "@/lib/homepage-blocks";
import { sanitizeBlogContent, sanitizePageContent } from "@/lib/sanitize-html";
import type { HomepageBlock } from "@/lib/cms-types";

function BlockHeading({ title }: { title: string }) {
  if (!title.trim()) return null;
  return (
    <h2 className="mb-6 text-center text-3xl font-bold md:text-4xl">{title}</h2>
  );
}

export function HomepageBlockView({ block }: { block: HomepageBlock }) {
  if (block.type === "slider") {
    return (
      <section className="bg-background px-4 py-16">
        <div className="container mx-auto">
          <BlockHeading title={block.title} />
          <HomepageSlider
            slides={block.slides}
            autoplay={block.autoplay}
            title={block.title}
          />
        </div>
      </section>
    );
  }

  if (block.type === "text") {
    const html = sanitizeBlogContent(block.content);
    if (!html.trim() && !block.title.trim()) return null;
    return (
      <section className="bg-card px-4 py-16">
        <div className="container mx-auto max-w-3xl">
          <BlockHeading title={block.title} />
          {html.trim() ? (
            <div
              className="blog-content"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : null}
        </div>
      </section>
    );
  }

  if (block.type === "image") {
    if (!isSafeMediaUrl(block.imageUrl)) return null;
    const image = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={block.imageUrl}
        alt={block.imageAlt || block.title || "Homepage image"}
        className="mx-auto max-h-[640px] w-full rounded-2xl object-cover"
      />
    );

    return (
      <section className="bg-background px-4 py-16">
        <div className="container mx-auto max-w-5xl">
          <BlockHeading title={block.title} />
          {isSafeHref(block.imageHref) ? (
            <Link href={block.imageHref}>{image}</Link>
          ) : (
            image
          )}
          {block.caption ? (
            <p className="mt-3 text-center text-sm text-muted-foreground">
              {block.caption}
            </p>
          ) : null}
        </div>
      </section>
    );
  }

  if (block.type === "cta") {
    if (!block.title.trim() && !block.buttonLabel.trim()) return null;
    return (
      <section className="bg-primary px-4 py-16 text-primary-foreground">
        <div className="container mx-auto max-w-3xl text-center">
          {block.title ? (
            <h2 className="mb-4 text-3xl font-bold md:text-4xl">{block.title}</h2>
          ) : null}
          {block.subtitle ? (
            <p className="mb-8 text-xl">{block.subtitle}</p>
          ) : null}
          {block.buttonLabel && isSafeHref(block.buttonHref) ? (
            <Button asChild size="lg" variant="secondary">
              <Link href={block.buttonHref}>{block.buttonLabel}</Link>
            </Button>
          ) : null}
        </div>
      </section>
    );
  }

  if (block.type === "video") {
    const source = resolveVideoSource(block.videoUrl);
    if (!source) return null;

    return (
      <section className="bg-card px-4 py-16">
        <div className="container mx-auto max-w-4xl">
          <BlockHeading title={block.title} />
          <div className="overflow-hidden rounded-2xl border bg-black shadow-lg">
            {source.kind === "iframe" ? (
              <iframe
                src={source.src}
                title={block.title || "Homepage video"}
                className="aspect-video w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            ) : (
              <video
                className="aspect-video w-full"
                controls
                preload="metadata"
                playsInline
                poster={isSafeMediaUrl(block.posterUrl) ? block.posterUrl : undefined}
              >
                <source src={source.src} />
                Your browser does not support the video tag.
              </video>
            )}
          </div>
        </div>
      </section>
    );
  }

  const html = sanitizePageContent(block.content);
  if (!html.trim() && !block.title.trim()) return null;

  return (
    <section className="bg-background px-4 py-16">
      <div className="container mx-auto">
        <BlockHeading title={block.title} />
        {html.trim() ? (
          <div
            className="page-content"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : null}
      </div>
    </section>
  );
}

export function HomepageBlocks({ blocks }: { blocks: HomepageBlock[] }) {
  const visible = sortHomepageBlocks(blocks).filter((block) => block.enabled);
  if (visible.length === 0) return null;

  return (
    <>
      {visible.map((block) => (
        <HomepageBlockView key={block.id} block={block} />
      ))}
    </>
  );
}
