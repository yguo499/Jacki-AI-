"use client";

import { Extension } from "@tiptap/core";
import { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { canSplit } from "@tiptap/pm/transform";
import { EditorView } from "@tiptap/pm/view";

const pluginKey = new PluginKey("autoPageBreak");

function findFirstOverflowingPage(view: EditorView) {
  const { state } = view;
  const pageType = state.schema.nodes.page;
  if (!pageType) return null;

  let pos = 0;
  for (let i = 0; i < state.doc.childCount; i += 1) {
    const child = state.doc.child(i);
    if (child.type === pageType) {
      const pageEl = view.nodeDOM(pos) as HTMLElement | null;
      if (pageEl && pageEl.scrollHeight > pageEl.clientHeight + 1) {
        return { pagePos: pos, pageNode: child, pageEl, pageType };
      }
    }
    pos += child.nodeSize;
  }

  return null;
}

function resolveSplitPosInBlock(
  view: EditorView,
  pageEl: HTMLElement,
  blockStart: number,
  blockNode: ProseMirrorNode,
) {
  const style = window.getComputedStyle(pageEl);
  const paddingLeft = Number.parseFloat(style.paddingLeft) || 0;
  const paddingBottom = Number.parseFloat(style.paddingBottom) || 0;
  const rect = pageEl.getBoundingClientRect();
  const targetTop = rect.bottom - paddingBottom - 2;

  const blockMin = blockStart + 1;
  const blockMax = blockStart + blockNode.nodeSize - 1;
  if (blockMax - blockMin < 2) return null;

  const nearBottom = view.posAtCoords({
    left: rect.left + paddingLeft + 8,
    top: targetTop,
  });

  const preferred =
    nearBottom && nearBottom.pos > blockMin && nearBottom.pos < blockMax
      ? nearBottom.pos
      : Math.floor((blockMin + blockMax) / 2);

  const span = Math.max(preferred - blockMin, blockMax - preferred);
  for (let offset = 0; offset <= span; offset += 1) {
    const back = preferred - offset;
    if (back > blockMin && back < blockMax) {
      if (canSplit(view.state.doc, back, 1)) return back;
    }

    const forward = preferred + offset;
    if (forward > blockMin && forward < blockMax) {
      if (canSplit(view.state.doc, forward, 1)) return forward;
    }
  }

  return null;
}

function moveLastBlockToNextPage(
  view: EditorView,
  pagePos: number,
  pageNode: ProseMirrorNode,
  pageType: ProseMirrorNode["type"],
) {
  if (pageNode.childCount < 2) return false;

  const lastIndex = pageNode.childCount - 1;
  const lastBlock = pageNode.child(lastIndex);

  let lastPos = pagePos + 1;
  for (let i = 0; i < lastIndex; i += 1) {
    lastPos += pageNode.child(i).nodeSize;
  }

  let tr = view.state.tr.delete(lastPos, lastPos + lastBlock.nodeSize);
  const insertPos = tr.mapping.map(pagePos + pageNode.nodeSize);
  const nextPage = tr.doc.nodeAt(insertPos);

  if (nextPage && nextPage.type === pageType) {
    tr = tr.insert(insertPos + 1, lastBlock);
  } else {
    tr = tr.insert(insertPos, pageType.createAndFill({}, [lastBlock])!);
  }

  tr = tr.setMeta("addToHistory", false);
  view.dispatch(tr);
  return true;
}

export const AutoPageBreak = Extension.create({
  name: "autoPageBreak",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: pluginKey,
        view: (view) => {
          let isAdjusting = false;
          let rafId: number | null = null;

          const schedule = () => {
            if (rafId !== null) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => {
              rafId = null;
              paginateOneStep();
            });
          };

          const paginateOneStep = () => {
            if (isAdjusting) return;

            const found = findFirstOverflowingPage(view);
            if (!found) return;

            const { pagePos, pageNode, pageEl, pageType } = found;
            isAdjusting = true;

            try {
              // Fast path: move one full trailing block to next page.
              if (moveLastBlockToNextPage(view, pagePos, pageNode, pageType)) {
                schedule();
                return;
              }

              // Single giant block path: split inside block, then next pass will move.
              const blockStart = pagePos + 1;
              const blockNode = pageNode.child(0);
              const splitPos = resolveSplitPosInBlock(
                view,
                pageEl,
                blockStart,
                blockNode,
              );
              if (splitPos === null) return;

              let tr = view.state.tr.split(splitPos, 1);
              tr = tr.setMeta("addToHistory", false);
              view.dispatch(tr);
              schedule();
            } finally {
              isAdjusting = false;
            }
          };

          return {
            update: (updatedView, prevState) => {
              if (prevState.doc.eq(updatedView.state.doc)) return;
              schedule();
            },
            destroy: () => {
              if (rafId !== null) cancelAnimationFrame(rafId);
              isAdjusting = false;
            },
          };
        },
      }),
    ];
  },
});
