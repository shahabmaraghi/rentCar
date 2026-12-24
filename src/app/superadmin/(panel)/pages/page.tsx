import Link from "next/link";
import { Metadata } from "next";
import { listCustomPages } from "@/lib/cms";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageRowActions } from "./page-row-actions";

export const metadata: Metadata = {
  title: "Renta | Pages CMS",
};

export const dynamic = "force-dynamic";

export default async function SuperadminPagesPage() {
  const pages = (await listCustomPages()).sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Pages</h1>
          <p className="text-muted-foreground">
            Create pages with a custom URL and HTML or plain text content.
          </p>
        </div>
        <Button asChild>
          <Link href="/superadmin/pages/new">Create new page</Link>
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
            {pages.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-muted-foreground" colSpan={4}>
                  No pages yet. Create a page with its own public URL.
                </td>
              </tr>
            ) : (
              pages.map((page) => (
                <tr key={page.id} className="border-t">
                  <td className="px-4 py-3">
                    <div className="font-medium">{page.title}</div>
                    <div className="text-xs text-muted-foreground">
                      /{page.path}
                      {page.contentFormat === "text" ? " · Plain text" : " · HTML"}
                      {page.showInFooter ? " · Footer" : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={page.status === "published" ? "default" : "secondary"}
                    >
                      {page.status}
                    </Badge>
                  </td>
                  <td
                    className="px-4 py-3 text-muted-foreground"
                    suppressHydrationWarning
                  >
                    {page.updatedAt.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <PageRowActions
                      id={page.id}
                      path={page.path}
                      status={page.status}
                    />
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
