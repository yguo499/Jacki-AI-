import { ChangeLogEntry } from "./ChangeTracker"; 

// ==========================================
// 1. Context Types
// ==========================================

export type CacheCreationContext = {
  documentTitle?: string;
  fullText: string;
};

export type CachedCompletionContext = {
  changeLog: ChangeLogEntry[]; // <--- Imports directly from your Tracker
  cursorIndex: number;
  surroundingContext: string;
};

export type StandardContext = {
  documentTitle?: string;
  beforeCursor: string;
  afterCursor?: string;
};

// ==========================================
// 2. The "Heavy" Prompt (Run Once)
// ==========================================

/**
 * Builds the content for the INITIAL cache creation.
 * This is the only time you upload the full document text.
 */
export function buildCacheCreationPrompt(context: CacheCreationContext): string {
  const { documentTitle, fullText } = context;
  const titleHeader = documentTitle ? `Title: ${documentTitle}\n` : "";

  return `
[ROLE]
You are an expert co-writer and autocomplete engine.

[SYSTEM CONTEXT]
The following is the BASE SNAPSHOT of the user's document.
Use this content as your long-term memory for future requests.

--- START OF BASE DOCUMENT ---
${titleHeader}${fullText}
--- END OF BASE DOCUMENT ---

[IMMEDIATE TASK]
Based on the document above, seamlessly continue the text from the exact point it leaves off at the end of the document.
Predict the most logical next 5-15 words.

[STRICT RULES]
1. Return ONLY the continuation text.
2. DO NOT include any conversational acknowledgment (e.g., "Okay, I got it", "Here is the continuation:").
3. DO NOT repeat the last few words of the base document.
4. If the document ends in the middle of a sentence, finish the sentence.

[COMPLETION START]
  `.trim();
}

// ==========================================
// 3. The "Zero-Bandwidth" Prompt (Run Often)
// ==========================================

/**
 * Builds the lightweight prompt for autocomplete.
 * DOES NOT include the full document. Relies on Gemini's "Explicit Cache".
 */
export function buildCachedCompletionPrompt(context: CachedCompletionContext): string {
  const { changeLog, cursorIndex, surroundingContext } = context;

  // Format the log using your ChangeTracker data
  const formattedLog = changeLog.length > 0 
    ? changeLog.map(entry => formatLogEntry(entry)).join('\n')
    : "No recent changes.";

  return `
[SYSTEM INSTRUCTION: CACHED MODE]
You are an autocomplete engine. Continue the user's text naturally.
Return only the continuation with no quotes or extra commentary.
Never return an empty response; provide at least a few words.

You are referencing a cached document snapshot.
Apply the following "Update Log" to your memory to reconstruct the current state:

--- UPDATE LOG START ---
${formattedLog}
--- UPDATE LOG END ---

--- CURRENT TASK ---
The user's cursor is currently at index: ${cursorIndex}.
To ensure accuracy, here is the immediate text around the cursor:
"...${surroundingContext}..."

TASK: Complete the text naturally starting from the cursor position.
Return ONLY the completion text.
[STRICT EXECUTION RULES]
1. SENTENCE COMPLETION (PRIMARY): If the final sentence in <text_before_cursor> is grammatically incomplete, your first priority is to finish it with high technical detail. 
2. SENTENCE COMPLETION (SECONDARY): Any new sentences you start MUST be fully completed. Do not end your output mid-sentence or mid-clause. 
3. ELABORATION: Once the initial thought is completed, generate a detailed expansion. Aim for 150-200 words of rigorous technical content that matches the depth of the document.
4. BRIDGING: If <text_after_cursor> exists, ensure the final sentence of your generation transitions smoothly into the beginning of the after-context.
5. NO REPETITION: Do not mirror or repeat text that already exists in the provided context.
6. FORMAT: Output strictly the raw text to be inserted. No labels, no quotes, no conversational filler.

[INSTRUCTION]
Analyze the tone and subject matter. Complete the current thought and expand upon it with academic precision. Ensure every sentence you generate is terminated with appropriate punctuation.
`.trim();
}

// Helper: Formats your specific ChangeLogEntry type into English instructions
function formatLogEntry(entry: ChangeLogEntry): string {
  switch (entry.action) {
    case 'insert':
      return `[EDIT ${entry.id}] INSERT at index ${entry.position}: "${entry.content}"`;
    case 'delete':
      return `[EDIT ${entry.id}] DELETE ${entry.deletedLength} chars starting at index ${entry.position}`;
    case 'replace':
      return `[EDIT ${entry.id}] REPLACE ${entry.deletedLength} chars at index ${entry.position} with "${entry.content}"`;
    default:
      return '';
  }
}

// ==========================================
// 4. The Fallback Prompt (Standard Mode)
// ==========================================

/**
 * Builds the fallback prompt for "Standard Mode" (Full Context).
 * Accepts raw strings instead of a context object.
 */
export function buildStandardPrompt(
  beforeCursor: string, 
  afterCursor?: string, 
  documentTitle?: string
): string {
  const titleContext = documentTitle ? `<document_title>${documentTitle}</document_title>\n` : "";
  const afterContext = afterCursor?.trim() 
    ? `\n<text_after_cursor>\n${afterCursor}\n</text_after_cursor>\n` 
    : "";

  return `
You are an expert technical co-author. Your task is to provide a seamless insertion at the current cursor position.

${titleContext}
<text_before_cursor>
${beforeCursor}
</text_before_cursor>
${afterContext}

[STRICT EXECUTION RULES]
1. SENTENCE COMPLETION (PRIMARY): If the final sentence in <text_before_cursor> is grammatically incomplete, your first priority is to finish it with high technical detail. 
2. SENTENCE COMPLETION (SECONDARY): Any new sentences you start MUST be fully completed. Do not end your output mid-sentence or mid-clause. 
3. ELABORATION: Once the initial thought is completed, generate a detailed expansion. Aim for 150-200 words of rigorous technical content that matches the depth of the document.
4. BRIDGING: If <text_after_cursor> exists, ensure the final sentence of your generation transitions smoothly into the beginning of the after-context.
5. NO REPETITION: Do not mirror or repeat text that already exists in the provided context.
6. FORMAT: Output strictly the raw text to be inserted. No labels, no quotes, no conversational filler.

[INSTRUCTION]
Analyze the tone and subject matter. Complete the current thought and expand upon it with academic precision. Ensure every sentence you generate is terminated with appropriate punctuation.
`.trim();
}