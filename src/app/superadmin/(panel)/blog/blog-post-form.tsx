"use client";

import { useMemo, useRef, useState } from "react";
import type { Editor } from "ckeditor5";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import CmsCkEditor from "@/components/cms/ck-editor-loader";
import { CmsImageField } from "@/components/cms/image-field";
import type { BlogPostInput } from "@/lib/cms-types";
import { readEditorHtml } from "@/lib/cms-editor";
import { createBlogPostAction, updateBlogPostAction } from "../actions";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const emptyPost: BlogPostInput = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  coverImageUrl: "",
  coverImageAlt: "",
  status: "draft",
  featured: false,
  category: "",
  tags: "",
  authorName: "",
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
  ogImageUrl: "",
  canonicalUrl: "",
  publishedAt: "",
};

export default function BlogPostForm({
  postId,
  initialValues,
}: {
  postId?: string;
  initialValues?: BlogPostInput;
}) {
  const router = useRouter();
  const [values, setValues] = useState<BlogPostInput>(initialValues ?? emptyPost);
  const [slugTouched, setSlugTouched] = useState(Boolean(initialValues?.slug));
  const [saving, setSaving] = useState(false);
  const editorRef = useRef<Editor | null>(null);

  const setField = <K extends keyof BlogPostInput>(
    key: K,
    value: BlogPostInput[K]
  ) => setValues((current) => ({ ...current, [key]: value }));

  const previewSlug = useMemo(
    () => values.slug || slugify(values.title) || "post",
    [values.slug, values.title]
  );

  const save = async () => {
    setSaving(true);
    try {
      const content = await readEditorHtml(editorRef.current);
      setField("content", content);
      const payload = {
        ...values,
        content,
        slug: values.slug || slugify(values.title),
      };

      if (postId) {
        const result = await updateBlogPostAction(postId, payload);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Post updated");
      } else {
        const result = await createBlogPostAction(payload);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Post created");
        router.replace("/superadmin/blog");
      }

      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save post.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Post details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label>Title</Label>
            <Input
              value={values.title}
              onChange={(event) => {
                const title = event.target.value;
                setValues((current) => ({
                  ...current,
                  title,
                  slug: slugTouched ? current.slug : slugify(title),
                }));
              }}
            />
          </div>
          <div className="space-y-2">
            <Label>Slug</Label>
            <Input
              value={values.slug}
              onChange={(event) => {
                setSlugTouched(true);
                setField("slug", event.target.value);
              }}
            />
            <p className="text-xs text-muted-foreground">/blog/{previewSlug}</p>
          </div>
          <div className="space-y-2">
            <Label>Author</Label>
            <Input
              value={values.authorName}
              onChange={(event) => setField("authorName", event.target.value)}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Excerpt</Label>
            <Textarea
              value={values.excerpt}
              onChange={(event) => setField("excerpt", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Input
              value={values.category}
              onChange={(event) => setField("category", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Tags</Label>
            <Input
              value={values.tags}
              onChange={(event) => setField("tags", event.target.value)}
              placeholder="rentals, qr, product"
            />
          </div>
          <div className="md:col-span-2">
            <CmsImageField
              label="Cover image"
              value={values.coverImageUrl}
              onChange={(value) => setField("coverImageUrl", value)}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Cover image alt text</Label>
            <Input
              value={values.coverImageAlt}
              onChange={(event) => setField("coverImageAlt", event.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Content</CardTitle>
        </CardHeader>
        <CardContent>
          <CmsCkEditor
            value={values.content}
            onChange={(content) => setField("content", content)}
            onReady={(editor) => {
              editorRef.current = editor;
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Publishing and SEO</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Status</Label>
            <Select
              value={values.status}
              onValueChange={(value) =>
                setField("status", value === "published" ? "published" : "draft")
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Publish date</Label>
            <Input
              type="datetime-local"
              value={values.publishedAt}
              onChange={(event) => setField("publishedAt", event.target.value)}
            />
          </div>
          <div className="flex items-center gap-3 md:col-span-2">
            <Switch
              checked={values.featured}
              onCheckedChange={(checked) => setField("featured", checked)}
            />
            <Label>Featured post</Label>
          </div>
          <div className="space-y-2">
            <Label>Meta title</Label>
            <Input
              value={values.metaTitle}
              onChange={(event) => setField("metaTitle", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Canonical URL</Label>
            <Input
              value={values.canonicalUrl}
              onChange={(event) => setField("canonicalUrl", event.target.value)}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Meta description</Label>
            <Textarea
              value={values.metaDescription}
              onChange={(event) => setField("metaDescription", event.target.value)}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Meta keywords</Label>
            <Input
              value={values.metaKeywords}
              onChange={(event) => setField("metaKeywords", event.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <CmsImageField
              label="Open Graph image"
              value={values.ogImageUrl}
              onChange={(value) => setField("ogImageUrl", value)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.push("/superadmin/blog")}>
          Back to posts
        </Button>
        <Button onClick={() => void save()} disabled={saving}>
          {saving ? <LoaderCircle className="animate-spin" /> : null}
          {postId ? "Save post" : "Create post"}
        </Button>
      </div>
    </div>
  );
}
