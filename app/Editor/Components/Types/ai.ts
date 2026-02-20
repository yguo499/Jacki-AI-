export type AiSuggestion = {
  id: string;
  text: string;
  createdAt: number;
};

export type AiRequestStatus = "idle" | "loading" | "error" | "done";
