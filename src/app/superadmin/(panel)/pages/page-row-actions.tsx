"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  deleteCustomPageAction,
  setCustomPageStatusAction,
} from "../actions";

export function PageRowActions({
  id,
  path,
  status,
}: {
  id: string;
  path: string;
  status: string;
}) {
  const router = useRouter();

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        size="sm"
        variant="outline"
        onClick={() => router.push(`/superadmin/pages/${id}`)}
      >
        Edit
      </Button>
      {status === "published" ? (
        <Button size="sm" variant="outline" asChild>
          <a href={`/${path}`} target="_blank" rel="noreferrer">
            View
          </a>
        </Button>
      ) : null}
      <Button
        size="sm"
        variant="outline"
        onClick={async () => {
          try {
            const result = await setCustomPageStatusAction(
              id,
              status === "published" ? "draft" : "published"
            );
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success(
              status === "published" ? "Page unpublished" : "Page published"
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
          if (!confirm("Delete this page?")) return;
          try {
            const result = await deleteCustomPageAction(id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Page deleted");
            router.refresh();
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Could not delete page."
            );
          }
        }}
      >
        Delete
      </Button>
    </div>
  );
}
