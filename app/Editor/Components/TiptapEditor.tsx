"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Document from "@tiptap/extension-document";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import {
  selectStandardContext,
  selectCacheContext,
} from "./Services/ContextSelector";
import { debounce } from "./Services/aiThrottle";
import { PageBreak } from "./PageBreak";
import { Page } from "./Page";
import { AutoPageBreak } from "./AutoPageBreak";
import { AiAutocomplete } from "./Extensions/AiAutocomplete";
import { AiGhostText } from "./Extensions/AiGhostText";
import AiAutocompleteBar from "./Ai/AiAutocompleteBar";
import AiReferenceSearchPanel from "./Reference/AiReferenceSearchPanel";
import AiOverlay from "./Ai/AiOverlay";
import AiSuggestion from "./Ai/AiSuggestion";
import { useAiCompletion } from "./Hooks/useAiAutocomplete";
import { ChangeMonitor } from "./Extensions/ChangeMonitor";
import { ChangeTracker } from "./Services/ChangeTracker";
//import { requestWithCache } from "./Hooks/useAiAutocomplete";
import "./TiptapEditor.css";
import "./Styles/AiAutocomplete.css";

import {
  BoldButton,
  ItalicButton,
  UnderlineButton,
  HeadingButton,
  BulletListButton,
  UndoButton,
  RedoButton,
  BlackTextButton,
} from "./EditorButton";

import {
  buildCacheCreationPrompt,
  buildCachedCompletionPrompt,
} from "./Services/aiPrompt";

const CACHE_TTL = 7 * 60 * 1000; // 7 minutes
const NON_SPACE_CACHE_THRESHOLD = 5000;

const MenuBar = ({ editor }: { editor: any }) => {
  if (!editor) return null;
  return (
    <div className="menu-bar">
      <div className="button-group">
        <UndoButton editor={editor} />
        <RedoButton editor={editor} />
      </div>
      <div className="divider" />
      <div className="button-group">
        <BoldButton editor={editor} />
        <ItalicButton editor={editor} />
        <UnderlineButton editor={editor} />
        <BlackTextButton editor={editor} />
      </div>
      <div className="divider" />
      <div className="button-group">
        <HeadingButton editor={editor} />
        <BulletListButton editor={editor} />
      </div>
      <div className="divider" />
      <button
        onClick={() => editor.chain().focus().setPageBreak().run()}
        className="page-break-button"
        title="Insert Page Break"
      >
        + New Page
      </button>
    </div>
  );
};

const CustomDocument = Document.extend({
  content: "page+",
});

const TiptapEditor = () => {
  const [aiState, aiActions] = useAiCompletion();
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [selectedText, setSelectedText] = useState("");

  // --- 1. MOVED CACHE STATE INSIDE COMPONENT ---
  const [currentCacheId, setCurrentCacheId] = useState<string | null>(null);
  const [lastCacheTimestamp, setLastCacheTimestamp] = useState<number>(0);
  const changeTracker = useMemo(() => new ChangeTracker("session-cache"), []);

  const editor = useEditor({
    extensions: [
      CustomDocument,
      Page,
      StarterKit.configure({ document: false }),
      Underline,
      TextStyle,
      Color,
      PageBreak,
      AutoPageBreak,
      ChangeMonitor.configure({ tracker: changeTracker }),
      AiAutocomplete.configure({ enabled: aiState.enabled }),
      AiGhostText,
      Placeholder.configure({
        placeholder: "Start typing your document...",
      }),
    ],
    content: `<div data-type="page"><h1>Untitled Document</h1><p>Start here...</p></div>`,
    immediatelyRender: false,
  });

  // --- 2. UPDATED CACHE LOGIC HANDLER ---
  const handleCacheEditor = useCallback(
    async (editorInstance: any) => {
      if (!editorInstance) return;

      const now = Date.now();
      const fullText = editorInstance.getText();
      const cursorIndex = editorInstance.state.selection.from;
      const docSize = editorInstance.state.doc.content.size;

      const isStale = now - lastCacheTimestamp > CACHE_TTL;
      const isFull = changeTracker.needsSquash();
      const needsInitial = !currentCacheId;

      if (needsInitial || isStale || isFull) {
        const heavyPrompt = buildCacheCreationPrompt({
          documentTitle: "Active Document",
          fullText: fullText,
        });
        console.log("🔄 Heavy Upload: Creating new Cache...");

        const newId = `cache-${now}`;
        changeTracker.reset(newId);
        setCurrentCacheId(newId);
        setLastCacheTimestamp(now);

        await aiActions.requestWithCache(heavyPrompt, true, newId);
      } else {
        const surroundingContext = selectCacheContext(editorInstance);
        const lightPrompt = buildCachedCompletionPrompt({
          changeLog: changeTracker.getPendingLogs(),
          cursorIndex: cursorIndex,
          surroundingContext: surroundingContext,
        });
        console.log("⚡ Delta: Sending update log...");
        await aiActions.requestWithCache(lightPrompt, false, currentCacheId);
      }
    },
    [currentCacheId, lastCacheTimestamp, changeTracker, aiActions],
  );
  const handleEditorUpdate = useCallback(
    async ({ editor, transaction }: any) => {
      if (!editor || !aiState.enabled || !transaction.docChanged) return;

      if (aiState.suggestion) aiActions.clear();

      const { beforeCursor } = selectStandardContext(editor);
      if (beforeCursor.trim().length < 3) return;

      await aiActions.requestWithContext(editor); // Reset 1s timer
    },
    [aiState.enabled, aiState.suggestion, aiActions],
  );

  // --- 3. STABLE REF & DEBOUNCE ---
  const countNonSpaceChars = useCallback((text: string) => {
    return text.replace(/\s/g, "").length;
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!editor || !aiState.suggestion) return;
      if (event.key === "Tab") {
        event.preventDefault();
        editor.chain().focus().insertContent(aiState.suggestion).run();
        aiActions.accept();
      }
      if (event.key === "Escape") aiActions.reject();
    },
    [aiActions, aiState.suggestion, editor],
  );

  const handleAiUpdate = useCallback(
    ({ editor, transaction }: any) => {
      if (!editor || !transaction.docChanged) return;

      const nonSpaceCount = countNonSpaceChars(editor.getText());

      // Path 1: Short documents (Standard Request)
      if (nonSpaceCount < NON_SPACE_CACHE_THRESHOLD) {
        handleEditorUpdate({ editor, transaction });
        return;
      }

      // Path 2: Long documents (Cached Request)
      if (!aiState.enabled) return;
      if (aiState.suggestion) aiActions.clear();

      const { beforeCursor } = selectStandardContext(editor);
      if (beforeCursor.trim().length < 3) return;

      // ✅ Call the handler directly.
      // The actual API call inside it (aiActions.requestWithCache) is throttled by your hook!
      handleCacheEditor(editor);
    },
    [
      aiState.enabled,
      aiState.suggestion,
      aiActions,
      countNonSpaceChars,
      handleEditorUpdate,
      handleCacheEditor, // Updated dependency array
    ],
  );

  useEffect(() => {
    if (!editor) return;
    editor.on("update", handleAiUpdate);
    const handleSelectionUpdate = () => {
      const { from, to } = editor.state.selection;
      if (from === to) {
        setSelectedText("");
        setReferenceOpen(false);
      } else {
        setSelectedText(editor.state.doc.textBetween(from, to, "\n", "\n"));
      }
    };
    editor.on("selectionUpdate", handleSelectionUpdate);
    return () => {
      editor.off("update", handleAiUpdate);
      editor.off("selectionUpdate", handleSelectionUpdate);
    };
  }, [editor, handleAiUpdate]);

  return (
    <div className="editor-container">
      <MenuBar editor={editor} />
      <AiAutocompleteBar
        enabled={aiState.enabled}
        loading={aiState.loading}
        onToggle={(next) => {
          aiActions.setEnabled(next);
          if (!next) aiActions.clear();
        }}
        onFindReferences={() => setReferenceOpen((prev) => !prev)}
        findDisabled={!selectedText.trim()}
      />
      <div className="page-viewport">
        <div className="ai-floating">
          <AiOverlay
            visible={
              aiState.enabled && (aiState.loading || !!aiState.suggestion)
            }
            message={aiState.loading ? "Thinking..." : "Tab to accept"}
          />
          <AiSuggestion
            visible={!!aiState.suggestion}
            text={aiState.suggestion}
            onAccept={aiActions.accept}
            onReject={aiActions.reject}
          />
          <AiReferenceSearchPanel
            selectedText={selectedText}
            visible={referenceOpen}
            onClose={() => setReferenceOpen(false)}
          />
        </div>
        <EditorContent editor={editor} onKeyDown={handleKeyDown} />
      </div>
    </div>
  );
};

export default TiptapEditor;
