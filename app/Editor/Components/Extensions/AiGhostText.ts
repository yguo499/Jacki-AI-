import { Extension } from "@tiptap/core";

export type AiGhostTextOptions = {
  className: string;
};

export const AiGhostText = Extension.create<AiGhostTextOptions>({
  name: "aiGhostText",

  addOptions() {
    return {
      className: "ai-ghost-text",
    };
  },
});
