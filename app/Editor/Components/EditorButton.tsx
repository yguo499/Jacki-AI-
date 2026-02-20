"use client";
import React from "react";

interface EditorButtonProps {
  editor: any;
}
export const BoldButton = ({ editor }: { editor: any }) => (
  <button
    onClick={() => editor.chain().focus().toggleBold().run()}
    className={editor.isActive("bold") ? "is-active" : ""}
  >
    <strong>B</strong>
  </button>
);

export const BlackTextButton = ({ editor }: { editor: any }) => (
  <button
    onClick={() => editor.chain().focus().setColor("#000000").run()}
    className={
      editor.isActive("textStyle", { color: "#000000" }) ? "is-active" : ""
    }
  >
    <span className="black-text-icon">A</span>
  </button>
);
export const ItalicButton = ({ editor }: EditorButtonProps) => (
  <button
    onClick={() => editor.chain().focus().toggleItalic().run()}
    disabled={!editor.can().chain().focus().toggleItalic().run()}
    className={editor.isActive("italic") ? "is-active" : ""}
    title="Italic (Ctrl+I)"
  >
    <em>I</em>
  </button>
);

export const UnderlineButton = ({ editor }: EditorButtonProps) => (
  <button
    onClick={() => editor.chain().focus().toggleUnderline().run()}
    className={editor.isActive("underline") ? "is-active" : ""}
    title="Underline (Ctrl+U)"
  >
    <u>U</u>
  </button>
);

export const HeadingButton = ({ editor }: EditorButtonProps) => (
  <button
    onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
    className={editor.isActive("heading", { level: 1 }) ? "is-active" : ""}
    title="Heading 1"
  >
    H1
  </button>
);

export const BulletListButton = ({ editor }: EditorButtonProps) => (
  <button
    onClick={() => editor.chain().focus().toggleBulletList().run()}
    className={editor.isActive("bulletList") ? "is-active" : ""}
    title="Bullet List"
  >
    • List
  </button>
);

export const UndoButton = ({ editor }: EditorButtonProps) => (
  <button
    onClick={() => editor.chain().focus().undo().run()}
    disabled={!editor.can().undo()}
    title="Undo"
  >
    ↶
  </button>
);

export const RedoButton = ({ editor }: EditorButtonProps) => (
  <button
    onClick={() => editor.chain().focus().redo().run()}
    disabled={!editor.can().redo()}
    title="Redo"
  >
    ↷
  </button>
);

export default BlackTextButton;
