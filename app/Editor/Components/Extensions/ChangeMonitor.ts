import { Extension } from "@tiptap/core";
import { ChangeTracker } from "../Services/ChangeTracker";

export const ChangeMonitor = Extension.create<{ tracker: ChangeTracker }>({
  name: 'changeMonitor',

  // Pass the tracker instance when initializing the editor
  addOptions() {
    return {
      tracker: null as any,
    };
  },

  onTransaction({ transaction }) {
    // 1. Ignore transactions that don't change the doc (e.g., selection changes)
    if (!transaction.docChanged) return;

    const tracker = this.options.tracker as ChangeTracker | null;
    if (!tracker) return;
    
    // 2. Iterate through "Steps" (Atomic changes)
    transaction.steps.forEach((step) => {
      // In ProseMirror, a "ReplaceStep" covers Insert, Delete, and Paste.
      // We rely on the JSON representation to easily parse it.
      const jsonStep = step.toJSON();
      
      if (jsonStep.stepType === "replace") {
        const { from, to, slice } = jsonStep;
        
        // slice.content is the fragment being inserted.
        // If it has content, we extract the text.
        // Note: This simple extractor handles plain text. 
        // For complex nodes (images), you might want to log "[Image Inserted]"
        let insertedText = "";
        if (slice && slice.content) {
          slice.content.forEach((node: any) => {
            if (node.text) insertedText += node.text;
            // Handle newlines for blocks
            else if (node.type === "paragraph") insertedText += "\n";
          });
        }

        const isInsert = from === to && insertedText.length > 0;
        const isDelete = from !== to && insertedText.length === 0;
        const isReplace = from !== to && insertedText.length > 0;

        if (isInsert) {
          tracker.addChange({
            action: "insert",
            position: from,
            content: insertedText,
          });
        } else if (isDelete) {
          tracker.addChange({
            action: "delete",
            position: from,
            deletedLength: to - from,
          });
        } else if (isReplace) {
          tracker.addChange({
            action: "replace",
            position: from,
            content: insertedText,
            deletedLength: to - from,
          });
        }
      }
    });
  },
});
