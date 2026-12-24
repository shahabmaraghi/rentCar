"use client";

import dynamic from "next/dynamic";
import type { Editor } from "ckeditor5";

const CmsCkEditor = dynamic(() => import("./ck-editor"), {
  ssr: false,
  loading: () => (
    <div className="min-h-[360px] rounded-md border bg-muted/40 p-4 text-sm text-muted-foreground">
      Loading editor...
    </div>
  ),
});

export default function CmsCkEditorLoader(props: {
  value: string;
  onChange: (value: string) => void;
  onReady?: (editor: Editor) => void;
}) {
  return <CmsCkEditor {...props} />;
}
