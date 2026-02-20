import { Extension } from "@tiptap/core";
import { ChangeTracker } from "../Services/ChangeTracker";

export const ChangeMonitor = Extension.create<{ tracker: ChangeTracker }>({
  name: 'changeMonitor',

  addOptions() {
    return {
      tracker: null as any,
    };
  },

  onTransaction({ transaction }) {
    if (!transaction.docChanged) return;

    const tracker = this.options.tracker as ChangeTracker | null;
    if (!tracker) return;
    
    transaction.steps.forEach((step, index) => {
      const jsonStep = step.toJSON();
      
      if (jsonStep.stepType === "replace") {
        const { from, to, slice } = jsonStep;
        
        // 1. Calculate the PLAIN TEXT index instead of the ProseMirror position.
        // We use transaction.docs to look at the document state right before this specific step was applied.
        const docBeforeStep = transaction.docs[index]; 
        const plainTextPosition = docBeforeStep.textBetween(0, from, '\n').length;
        
        let insertedText = "";
        if (slice && slice.content) {
          slice.content.forEach((node: any) => {
            if (node.text) insertedText += node.text;
            else if (node.type === "paragraph") insertedText += "\n";
          });
        }

        const isInsert = from === to && insertedText.length > 0;
        const isDelete = from !== to && insertedText.length === 0;
        const isReplace = from !== to && insertedText.length > 0;

        // 2. Use the translated 'plainTextPosition' for the tracker
        if (isInsert) {
          tracker.addChange({
            action: "insert",
            position: plainTextPosition,
            content: insertedText,
          });
        } else if (isDelete) {
          // We also need to calculate how many plain-text characters are actually being deleted
          const deletedText = docBeforeStep.textBetween(from, to, '\n');
          tracker.addChange({
            action: "delete",
            position: plainTextPosition,
            deletedLength: deletedText.length, 
          });
        } else if (isReplace) {
          const deletedText = docBeforeStep.textBetween(from, to, '\n');
          tracker.addChange({
            action: "replace",
            position: plainTextPosition,
            content: insertedText,
            deletedLength: deletedText.length,
          });
        }
      }
    });
  },
});