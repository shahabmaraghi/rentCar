"use client";

import { CKEditor } from "@ckeditor/ckeditor5-react";
import {
  Alignment,
  Autoformat,
  AutoImage,
  AutoLink,
  BlockQuote,
  Bold,
  Bookmark,
  ClassicEditor,
  Code,
  CodeBlock,
  Emoji,
  Essentials,
  FindAndReplace,
  Font,
  Fullscreen,
  GeneralHtmlSupport,
  Heading,
  Highlight,
  HorizontalLine,
  HtmlEmbed,
  Image,
  ImageCaption,
  ImageInsert,
  ImageResize,
  ImageStyle,
  ImageToolbar,
  ImageUpload,
  Indent,
  IndentBlock,
  Italic,
  Link,
  LinkImage,
  List,
  ListProperties,
  MediaEmbed,
  PageBreak,
  Paragraph,
  PasteFromOffice,
  PictureEditing,
  RemoveFormat,
  SelectAll,
  ShowBlocks,
  SourceEditing,
  SpecialCharacters,
  SpecialCharactersEssentials,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  TableCaption,
  TableCellProperties,
  TableColumnResize,
  TableProperties,
  TableToolbar,
  TextTransformation,
  TodoList,
  Underline,
  WordCount,
  type Editor,
  type FileLoader,
} from "ckeditor5";
import "ckeditor5/ckeditor5.css";
import { useRef } from "react";

class CmsUploadAdapter {
  constructor(private loader: FileLoader) {}

  upload() {
    return this.loader.file.then(async (file) => {
      if (!file) throw new Error("No file selected.");

      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/cms/upload", {
        method: "POST",
        body,
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Image upload failed.");
      }

      return { default: data.url as string };
    });
  }

  abort() {}
}

function CmsUploadAdapterPlugin(editor: Editor) {
  editor.plugins.get("FileRepository").createUploadAdapter = (loader) =>
    new CmsUploadAdapter(loader);
}

export default function CmsCkEditor({
  value,
  onChange,
  onReady,
}: {
  value: string;
  onChange: (value: string) => void;
  onReady?: (editor: Editor) => void;
}) {
  const initialData = useRef(value);

  return (
    <div className="cms-ckeditor overflow-hidden rounded-md border bg-white text-foreground">
      <CKEditor
        editor={ClassicEditor}
        data={initialData.current}
        onReady={(editor) => onReady?.(editor)}
        onChange={(_event, editor) => onChange(editor.getData())}
        config={{
          licenseKey: "GPL",
          placeholder: "Write the blog post...",
          extraPlugins: [CmsUploadAdapterPlugin],
          plugins: [
            Essentials,
            Paragraph,
            Heading,
            Bold,
            Italic,
            Underline,
            Strikethrough,
            Subscript,
            Superscript,
            Code,
            Font,
            Alignment,
            List,
            ListProperties,
            TodoList,
            Indent,
            IndentBlock,
            Link,
            AutoLink,
            LinkImage,
            Image,
            ImageCaption,
            ImageStyle,
            ImageToolbar,
            ImageUpload,
            ImageResize,
            ImageInsert,
            AutoImage,
            PictureEditing,
            Table,
            TableToolbar,
            TableProperties,
            TableCellProperties,
            TableCaption,
            TableColumnResize,
            BlockQuote,
            CodeBlock,
            MediaEmbed,
            HorizontalLine,
            SpecialCharacters,
            SpecialCharactersEssentials,
            SourceEditing,
            RemoveFormat,
            FindAndReplace,
            Highlight,
            PageBreak,
            ShowBlocks,
            WordCount,
            Autoformat,
            TextTransformation,
            PasteFromOffice,
            GeneralHtmlSupport,
            HtmlEmbed,
            Bookmark,
            Emoji,
            SelectAll,
            Fullscreen,
          ],
          toolbar: {
            items: [
              "undo",
              "redo",
              "|",
              "sourceEditing",
              "showBlocks",
              "findAndReplace",
              "selectAll",
              "fullscreen",
              "|",
              "heading",
              "|",
              "fontFamily",
              "fontSize",
              "fontColor",
              "fontBackgroundColor",
              "|",
              "bold",
              "italic",
              "underline",
              "strikethrough",
              "subscript",
              "superscript",
              "code",
              "removeFormat",
              "|",
              "alignment",
              "|",
              "numberedList",
              "bulletedList",
              "todoList",
              "outdent",
              "indent",
              "|",
              "link",
              "bookmark",
              "insertImage",
              "mediaEmbed",
              "insertTable",
              "blockQuote",
              "codeBlock",
              "htmlEmbed",
              "emoji",
              "|",
              "specialCharacters",
              "horizontalLine",
              "pageBreak",
              "highlight",
            ],
            shouldNotGroupWhenFull: true,
          },
          heading: {
            options: [
              { model: "paragraph", title: "Paragraph", class: "ck-heading_paragraph" },
              { model: "heading1", view: "h1", title: "Heading 1", class: "ck-heading_heading1" },
              { model: "heading2", view: "h2", title: "Heading 2", class: "ck-heading_heading2" },
              { model: "heading3", view: "h3", title: "Heading 3", class: "ck-heading_heading3" },
              { model: "heading4", view: "h4", title: "Heading 4", class: "ck-heading_heading4" },
            ],
          },
          image: {
            toolbar: [
              "imageTextAlternative",
              "toggleImageCaption",
              "imageStyle:inline",
              "imageStyle:block",
              "imageStyle:side",
              "linkImage",
              "resizeImage",
            ],
          },
          table: {
            contentToolbar: [
              "tableColumn",
              "tableRow",
              "mergeTableCells",
              "tableProperties",
              "tableCellProperties",
              "toggleTableCaption",
            ],
          },
          htmlSupport: {
            allow: [{ name: /.*/, attributes: true, classes: true, styles: true }],
          },
          mediaEmbed: { previewsInData: true },
          link: { addTargetToExternalLinks: true },
        }}
      />
    </div>
  );
}
