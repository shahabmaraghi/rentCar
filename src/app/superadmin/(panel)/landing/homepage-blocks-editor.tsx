"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CmsImageField } from "@/components/cms/image-field";
import CmsCkEditor from "@/components/cms/ck-editor-loader";
import {
  createHomepageBlock,
  emptySlide,
  homepageBlockLabels,
} from "@/lib/homepage-blocks";
import {
  assignHomepageLayoutPriorities,
  builtinHomepageSectionLabels,
  moveHomepageLayoutItemToPriority,
  sortHomepageLayout,
  syncHomepageLayout,
} from "@/lib/homepage-layout";
import {
  HOMEPAGE_BLOCK_TYPES,
  type BuiltinHomepageSection,
  type HomepageBlock,
  type HomepageLayoutItem,
} from "@/lib/cms-types";

function Field({
  label,
  value,
  onChange,
  textarea,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  textarea?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {textarea ? (
        <Textarea
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <Input
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </div>
  );
}

function htmlPreview(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function priorityLabel(priority: number) {
  if (priority === 1) return "1st";
  if (priority === 2) return "2nd";
  if (priority === 3) return "3rd";
  return `${priority}th`;
}

export function HomepageBlocksEditor({
  blocks,
  layout,
  onChange,
}: {
  blocks: HomepageBlock[];
  layout: HomepageLayoutItem[];
  onChange: (next: {
    blocks: HomepageBlock[];
    layout: HomepageLayoutItem[];
  }) => void;
}) {
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const orderedLayout = sortHomepageLayout(syncHomepageLayout(layout, blocks));

  const toggleExpanded = (id: string) => {
    setExpandedIds((current) =>
      current.includes(id)
        ? current.filter((itemId) => itemId !== id)
        : [...current, id]
    );
  };

  const commit = (nextBlocks: HomepageBlock[], nextLayout: HomepageLayoutItem[]) => {
    const synced = assignHomepageLayoutPriorities(
      syncHomepageLayout(nextLayout, nextBlocks)
    );
    onChange({
      blocks: nextBlocks.map((block) => ({
        ...block,
        enabled:
          synced.find((item) => item.id === block.id)?.enabled ?? block.enabled,
        priority:
          synced.find((item) => item.id === block.id)?.priority ?? block.priority,
      })),
      layout: synced,
    });
  };

  const updateBlock = (id: string, patch: Partial<HomepageBlock>) => {
    commit(
      blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)),
      orderedLayout
    );
  };

  const updateLayoutItem = (id: string, patch: Partial<HomepageLayoutItem>) => {
    commit(
      blocks,
      orderedLayout.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= orderedLayout.length) return;
    const next = [...orderedLayout];
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item);
    commit(blocks, next);
  };

  const addBlock = (type: HomepageBlock["type"]) => {
    const block = createHomepageBlock(type);
    commit(
      [...blocks, block],
      [
        ...orderedLayout,
        {
          id: block.id,
          kind: "block",
          enabled: true,
          priority: orderedLayout.length + 1,
        },
      ]
    );
    setExpandedIds((current) =>
      current.includes(block.id) ? current : [...current, block.id]
    );
  };

  const deleteBlock = (block: HomepageBlock) => {
    const label = block.title.trim() || homepageBlockLabels[block.type];
    if (!confirm(`Delete the ${label} block?`)) return;
    commit(
      blocks.filter((item) => item.id !== block.id),
      orderedLayout.filter((item) => item.id !== block.id)
    );
    setExpandedIds((current) => current.filter((id) => id !== block.id));
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Homepage order</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Set the exact priority of every homepage section, including the
            existing Hero, How it works, Features, Benefits, Open source, and
            Call to action blocks. 1st is shown first. Click a block to expand
            it. Add a slider, text, image, button, video, or HTML block, then
            place it anywhere in that order.
          </p>
          <div className="flex flex-wrap gap-2">
            {HOMEPAGE_BLOCK_TYPES.map((type) => (
              <Button
                key={type}
                type="button"
                variant="outline"
                onClick={() => addBlock(type)}
              >
                <Plus />
                {homepageBlockLabels[type]}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {orderedLayout.map((item, index) => {
        const block =
          item.kind === "block"
            ? blocks.find((entry) => entry.id === item.id)
            : undefined;
        const isExpanded = expandedIds.includes(item.id);
        const title =
          item.kind === "builtin"
            ? builtinHomepageSectionLabels[item.id as BuiltinHomepageSection]
            : block
              ? homepageBlockLabels[block.type]
              : "Homepage block";
        const subtitle =
          item.kind === "builtin"
            ? "Existing homepage section"
            : block?.title.trim() || (block?.type === "html" ? "Untitled HTML block" : "Untitled block");

        return (
          <Card key={item.id} className={isExpanded ? "gap-4" : "gap-0"}>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                aria-expanded={isExpanded}
                aria-controls={`homepage-block-${item.id}`}
                onClick={() => toggleExpanded(item.id)}
              >
                {isExpanded ? (
                  <ChevronDown className="size-4 shrink-0" />
                ) : (
                  <ChevronRight className="size-4 shrink-0" />
                )}
                <span className="min-w-0">
                  <CardTitle>
                    {title} · {priorityLabel(index + 1)}
                  </CardTitle>
                  <span className="mt-1 block truncate text-sm font-normal text-muted-foreground">
                    {subtitle}
                    {item.enabled ? "" : " · Hidden"}
                  </span>
                </span>
              </button>
              <div
                className="flex flex-wrap items-center gap-2"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-center gap-2 pr-2">
                  <Switch
                    checked={item.enabled}
                    onCheckedChange={(checked) =>
                      updateLayoutItem(item.id, { enabled: checked })
                    }
                  />
                  <span className="text-sm">Visible</span>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  disabled={index === 0}
                  onClick={() => moveItem(index, -1)}
                  aria-label="Move block up"
                >
                  <ArrowUp />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  disabled={index === orderedLayout.length - 1}
                  onClick={() => moveItem(index, 1)}
                  aria-label="Move block down"
                >
                  <ArrowDown />
                </Button>
                {block ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteBlock(block)}
                  >
                    <Trash2 />
                    Delete
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            {isExpanded ? (
              <CardContent id={`homepage-block-${item.id}`} className="grid gap-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Priority</Label>
                    <Select
                      value={String(index + 1)}
                      onValueChange={(value) =>
                        commit(
                          blocks,
                          moveHomepageLayoutItemToPriority(
                            orderedLayout,
                            item.id,
                            Number(value)
                          )
                        )
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Choose priority" />
                      </SelectTrigger>
                      <SelectContent>
                        {orderedLayout.map((_, priorityIndex) => (
                          <SelectItem
                            key={`${item.id}-priority-${priorityIndex + 1}`}
                            value={String(priorityIndex + 1)}
                          >
                            {priorityLabel(priorityIndex + 1)} on the homepage
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      1st is shown first on the homepage.
                    </p>
                  </div>
                  {block ? (
                    <Field
                      label="Section title"
                      value={block.title}
                      onChange={(value) => updateBlock(block.id, { title: value })}
                    />
                  ) : (
                    <div className="space-y-2">
                      <Label>Section</Label>
                      <p className="rounded-md border px-3 py-2 text-sm">
                        Existing homepage section. Edit its content in the matching
                        tab above.
                      </p>
                    </div>
                  )}
                </div>

                {block?.type === "html" ? (
                  <div className="space-y-2">
                    <Label>HTML preview</Label>
                    <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                      {htmlPreview(block.content) || "No HTML content yet."}
                    </p>
                  </div>
                ) : null}

                {block ? (
                  <BlockFields
                    block={block}
                    onChange={(patch) => updateBlock(block.id, patch)}
                  />
                ) : null}
              </CardContent>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}

function BlockFields({
  block,
  onChange,
}: {
  block: HomepageBlock;
  onChange: (patch: Partial<HomepageBlock>) => void;
}) {
  if (block.type === "slider") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Switch
            checked={block.autoplay}
            onCheckedChange={(checked) => onChange({ autoplay: checked })}
          />
          <span className="text-sm">Autoplay slides</span>
        </div>
        {block.slides.map((slide, index) => (
          <div key={`${block.id}-slide-${index}`} className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <p className="font-medium">Slide {index + 1}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={block.slides.length === 1}
                onClick={() =>
                  onChange({
                    slides: block.slides.filter((_, slideIndex) => slideIndex !== index),
                  })
                }
              >
                Remove slide
              </Button>
            </div>
            <CmsImageField
              label="Slide image"
              value={slide.imageUrl}
              onChange={(value) =>
                onChange({
                  slides: block.slides.map((item, slideIndex) =>
                    slideIndex === index ? { ...item, imageUrl: value } : item
                  ),
                })
              }
            />
            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="Alt text"
                value={slide.alt}
                onChange={(value) =>
                  onChange({
                    slides: block.slides.map((item, slideIndex) =>
                      slideIndex === index ? { ...item, alt: value } : item
                    ),
                  })
                }
              />
              <Field
                label="Link"
                value={slide.href}
                placeholder="/demo"
                onChange={(value) =>
                  onChange({
                    slides: block.slides.map((item, slideIndex) =>
                      slideIndex === index ? { ...item, href: value } : item
                    ),
                  })
                }
              />
            </div>
            <Field
              label="Caption"
              value={slide.caption}
              onChange={(value) =>
                onChange({
                  slides: block.slides.map((item, slideIndex) =>
                    slideIndex === index ? { ...item, caption: value } : item
                  ),
                })
              }
            />
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange({ slides: [...block.slides, emptySlide()] })}
        >
          <Plus />
          Add slide
        </Button>
      </div>
    );
  }

  if (block.type === "text") {
    return (
      <div className="space-y-2">
        <Label>Text</Label>
        <CmsCkEditor
          value={block.content}
          onChange={(value) => onChange({ content: value })}
        />
      </div>
    );
  }

  if (block.type === "image") {
    return (
      <div className="grid gap-4">
        <CmsImageField
          label="Image"
          value={block.imageUrl}
          onChange={(value) => onChange({ imageUrl: value })}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="Alt text"
            value={block.imageAlt}
            onChange={(value) => onChange({ imageAlt: value })}
          />
          <Field
            label="Link"
            value={block.imageHref}
            placeholder="/demo"
            onChange={(value) => onChange({ imageHref: value })}
          />
        </div>
        <Field
          label="Caption"
          value={block.caption}
          onChange={(value) => onChange({ caption: value })}
        />
      </div>
    );
  }

  if (block.type === "cta") {
    return (
      <div className="grid gap-4">
        <Field
          label="Subtitle"
          value={block.subtitle}
          textarea
          onChange={(value) => onChange({ subtitle: value })}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="Button label"
            value={block.buttonLabel}
            onChange={(value) => onChange({ buttonLabel: value })}
          />
          <Field
            label="Button link"
            value={block.buttonHref}
            placeholder="/demo"
            onChange={(value) => onChange({ buttonHref: value })}
          />
        </div>
      </div>
    );
  }

  if (block.type === "video") {
    return (
      <div className="grid gap-4">
        <Field
          label="Video URL"
          value={block.videoUrl}
          placeholder="https://www.youtube.com/watch?v=... or /uploads/intro.mp4"
          onChange={(value) => onChange({ videoUrl: value })}
        />
        <p className="text-xs text-muted-foreground">
          Paste a YouTube or Vimeo link, or a direct MP4 URL. This works for a
          special car introduction or an advertisement.
        </p>
        <CmsImageField
          label="Poster image"
          value={block.posterUrl}
          onChange={(value) => onChange({ posterUrl: value })}
          hint="Shown before a direct video file starts playing."
        />
      </div>
    );
  }

  return (
    <Field
      label="HTML"
      value={block.content}
      textarea
      placeholder="<p>Write your homepage HTML here.</p>"
      onChange={(value) => onChange({ content: value })}
    />
  );
}
