import { Extension } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    pageBreak: {
      setPageBreak: () => ReturnType;
    };
  }
}

export const PageBreak = Extension.create({
  name: "pageBreak",

  addCommands() {
    return {
      setPageBreak:
        () =>
        ({ state, dispatch }) => {
          const pageType = state.schema.nodes.page;
          if (!pageType) return false;

          const { $from } = state.selection;
          let depth = $from.depth;
          while (depth > 0 && $from.node(depth).type !== pageType) {
            depth -= 1;
          }

          const pageNode = pageType.createAndFill();
          if (!pageNode) return false;

          const insertPos =
            depth > 0 ? $from.after(depth) : state.doc.content.size;

          let tr = state.tr.insert(insertPos, pageNode);
          tr = tr.setSelection(TextSelection.create(tr.doc, insertPos + 1));

          if (dispatch) dispatch(tr.scrollIntoView());
          return true;
        },
    };
  },
});
