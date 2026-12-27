"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isSafeHref, isSafeMediaUrl } from "@/lib/homepage-blocks";
import type { HomepageSliderSlide } from "@/lib/cms-types";

export function HomepageSlider({
  slides,
  autoplay,
  title,
}: {
  slides: HomepageSliderSlide[];
  autoplay: boolean;
  title: string;
}) {
  const visible = slides.filter((slide) => isSafeMediaUrl(slide.imageUrl));
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!autoplay || visible.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % visible.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [autoplay, visible.length]);

  if (visible.length === 0) return null;

  const current = visible[Math.min(index, visible.length - 1)];
  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current.imageUrl}
      alt={current.alt || current.caption || title || "Homepage slide"}
      className="h-full w-full object-cover"
    />
  );

  return (
    <div className="relative overflow-hidden rounded-2xl border bg-card shadow-lg">
      <div className="relative aspect-[16/7] bg-muted">
        {isSafeHref(current.href) ? (
          <Link href={current.href} className="block h-full w-full">
            {image}
          </Link>
        ) : (
          image
        )}
      </div>
      {current.caption ? (
        <p className="px-4 py-3 text-center text-sm text-muted-foreground">
          {current.caption}
        </p>
      ) : null}
      {visible.length > 1 ? (
        <>
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="absolute left-3 top-1/2 -translate-y-1/2"
            onClick={() =>
              setIndex((currentIndex) =>
                currentIndex === 0 ? visible.length - 1 : currentIndex - 1
              )
            }
            aria-label="Previous slide"
          >
            <ChevronLeft />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="absolute right-3 top-1/2 -translate-y-1/2"
            onClick={() =>
              setIndex((currentIndex) => (currentIndex + 1) % visible.length)
            }
            aria-label="Next slide"
          >
            <ChevronRight />
          </Button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
            {visible.map((slide, slideIndex) => (
              <button
                key={`${slide.imageUrl}-${slideIndex}`}
                type="button"
                className={`h-2.5 w-2.5 rounded-full ${
                  slideIndex === index ? "bg-white" : "bg-white/50"
                }`}
                onClick={() => setIndex(slideIndex)}
                aria-label={`Go to slide ${slideIndex + 1}`}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
