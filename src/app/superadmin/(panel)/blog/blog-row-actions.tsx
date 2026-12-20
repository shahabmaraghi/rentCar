"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  deleteBlogPostAction,
  setBlogPostStatusAction,
} from "../actions";

export function BlogRowActions({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const router = useRouter();

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        size="sm"
        variant="outline"
        onClick={() => router.push(`/superadmin/blog/${id}`)}
      >
        Edit
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={async () => {
          try {
            const result = await setBlogPostStatusAction(
              id,
              status === "published" ? "draft" : "published"
            );
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success(
              status === "published" ? "Post unpublished" : "Post published"
            );
            router.refresh();
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Could not update status."
            );
          }
        }}
      >
        {status === "published" ? "Unpublish" : "Publish"}
      </Button>
      <Button
        size="sm"
        variant="destructive"
        onClick={async () => {
          if (!confirm("Delete this post?")) return;
          try {
            const result = await deleteBlogPostAction(id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Post deleted");
            router.refresh();
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Could not delete post."
            );
          }
        }}
      >
        Delete
      </Button>
    </div>
  );
}
