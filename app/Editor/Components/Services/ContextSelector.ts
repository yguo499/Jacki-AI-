import { Editor } from "@tiptap/core";
import { StandardContext } from "./aiPrompt"; 

export function selectStandardContext(editor: Editor): StandardContext {
  const { from, to } = editor.state.selection;
  const docSize = editor.state.doc.content.size;

  // 1. Before Cursor: 
  // We generally WANT the whitespace here (indentation, newlines) 
  // because it tells the AI where we are relative to the previous text.
  const beforeCursor = editor.state.doc.textBetween(0, from, "\n", "\n");

  // 2. After Cursor:
  // This is where the "empty space" problem lives. 
  let afterCursor = editor.state.doc.textBetween(to, docSize, "\n", "\n");

  // STRATEGY: 
  // If the text is just empty space (newlines/spaces), kill it entirely.
  // If there is actual text later, we just clean up the gap.
  
  if (!afterCursor.trim()) {
    // Case A: The rest of the document is empty. 
    // Send an empty string to save tokens.
    afterCursor = ""; 
  } else {
    // Case B: There is text later (e.g., a footer or next chapter).
    // We trim the START of this chunk (the part closest to the cursor) 
    // to avoid sending 50 blank lines between cursor and next text.
    // BUT we keep one newline if it exists, to separate blocks.
    
    // Simple version: just trim the whitespace from the start of the 'future' text
    afterCursor = afterCursor.trimStart(); 
    
    // Optional: Add back ONE newline if we want separation
    // afterCursor = "\n" + afterCursor; 
  }

  return {
    beforeCursor,
    afterCursor,
  };
}
export function selectCacheContext(editor: Editor, windowSize: number = 500): string {
  const { from, to } = editor.state.selection;
  const docSize = editor.state.doc.content.size;

  // 1. Before Cursor (Windowed)
  const startPos = Math.max(0, from - windowSize);
  const beforeCursor = editor.state.doc.textBetween(startPos, from, "\n", "\n");

  // 2. After Cursor (Windowed)
  const endPos = Math.min(docSize, to + windowSize);
  let afterCursor = editor.state.doc.textBetween(to, endPos, "\n", "\n");

  // Cleanup strategy
  if (!afterCursor.trim()) {
    afterCursor = ""; 
  } else {
    afterCursor = afterCursor.trimStart(); 
  }

  // Concatenate into a single context string
  return beforeCursor + afterCursor;
}