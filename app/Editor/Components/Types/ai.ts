export type AiSuggestion = {
  id: string;
  text: string;
  createdAt: number;
};

// Types/ai.ts
// Add "streaming" to the list of allowed strings
export type AiRequestStatus = "idle" | "loading" | "streaming" | "done" | "error";
