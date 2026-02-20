"use client";
import { Extension } from "@tiptap/core";
import { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { canSplit } from "@tiptap/pm/transform";

const pluginKey = new PluginKey("autoPageBreak");

export const AutoPageBreak = Extension.create({
  name: "autoPageBreak",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: pluginKey,
        view: (view) => {
          let isAdjusting = false;
          let rafId: number | null = null;

          const getPageContentBottom = (el: HTMLElement) => {
            const style = window.getComputedStyle(el);
            const paddingBottom = Number.parseFloat(style.paddingBottom) || 0;
            return el.getBoundingClientRect().bottom - paddingBottom;
          };

          const isPageOverflowing = (el: HTMLElement) => {
            const lastBlockEl = el.lastElementChild as HTMLElement | null;
            if (!lastBlockEl) return false;
            return (
              lastBlockEl.getBoundingClientRect().bottom >
              getPageContentBottom(el) + 1
            );
          };

          const scheduleEnsure = () => {
            if (rafId !== null) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => {
              rafId = null;
              ensurePageForSelection();
            });
          };

          const ensurePageForSelection = () => {
            if (isAdjusting) return;

            const { state } = view;
            const pageType = state.schema.nodes.page;
            if (!pageType) return;

            let pagePos = -1;
            let pageNode: ProseMirrorNode | null = null;
            let pageEl: HTMLElement | null = null;

            // 1. Find the first overflowing page
            let scanPos = 0;
            for (let i = 0; i < state.doc.childCount; i += 1) {
              const child = state.doc.child(i);
              if (child.type === pageType) {
                const el = view.nodeDOM(scanPos) as HTMLElement | null;
                if (el && isPageOverflowing(el)) {
                  pagePos = scanPos;
                  pageNode = child;
                  pageEl = el;
                  break;
                }
              }
              scanPos += child.nodeSize;
            }

            if (pagePos < 0 || !pageNode || !pageEl) return;

            const targetBottom = getPageContentBottom(pageEl) - 2;
            const pageStart = pagePos + 1;
            const pageEnd = pagePos + pageNode.nodeSize - 1;

            // 2. Binary search across the entire page to find the exact overflow position
            let low = pageStart + 1;
            let high = pageEnd - 1;
            let splitPos: number | null = null;

            while (low <= high) {
              const mid = Math.floor((low + high) / 2);
              let midBottom = Infinity;
              try {
                midBottom = view.coordsAtPos(mid).bottom;
              } catch {
                midBottom = Infinity;
              }

              if (midBottom > targetBottom) {
                splitPos = mid;
                high = mid - 1; // It overflows, look earlier
              } else {
                low = mid + 1; // Fits on page, look later
              }
            }

            if (!splitPos) return;

            // 3. Find the nearest valid split point moving backward
            let validSplitPos = splitPos;
            let splitDistance = 0;

            while (validSplitPos > pageStart) {
              const $split = state.doc.resolve(validSplitPos);
              let pageDepth = $split.depth;

              while (
                pageDepth > 0 &&
                $split.node(pageDepth).type !== pageType
              ) {
                pageDepth -= 1;
              }

              if (pageDepth > 0) {
                splitDistance = $split.depth - pageDepth + 1;
                // If ProseMirror schema allows splitting here, we're done searching
                if (canSplit(state.doc, validSplitPos, splitDistance)) break;
              }

              validSplitPos -= 1;
              splitDistance = 0;
            }

            // 4. Execute the split
            if (splitDistance > 0 && validSplitPos > pageStart) {
              isAdjusting = true;
              let tr = state.tr.split(validSplitPos, splitDistance);

              // Maintain a logical cursor position if it mapped successfully
              const mappedPos = tr.mapping.map(validSplitPos);
              if (
                tr.doc.nodeAt(mappedPos) ||
                tr.doc.resolve(mappedPos).parent.isTextblock
              ) {
                tr = tr.setSelection(
                  TextSelection.near(tr.doc.resolve(mappedPos)),
                );
              }

              view.dispatch(tr.scrollIntoView());
              isAdjusting = false;
              scheduleEnsure();
            }
          };

          return {
            update: (view, prevState) => {
              if (prevState.doc.eq(view.state.doc)) return;
              scheduleEnsure();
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
