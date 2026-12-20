import { Metadata } from "next";
import BlogPostForm from "../blog-post-form";

export const metadata: Metadata = {
  title: "Renta | New blog post",
};

export default function NewBlogPostPage() {
  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">New blog post</h1>
        <p className="text-muted-foreground">
          Write with the full editor, then save as a draft or publish.
        </p>
      </div>
      <BlogPostForm />
    </div>
  );
}
