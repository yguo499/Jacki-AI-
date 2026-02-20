import { Extension } from "@tiptap/core";

export type AiAutocompleteOptions = {
  enabled: boolean;
};

export const AiAutocomplete = Extension.create<AiAutocompleteOptions>({
  name: "aiAutocomplete",

  addOptions() {
    return {
      enabled: false,
    };
  },
});
